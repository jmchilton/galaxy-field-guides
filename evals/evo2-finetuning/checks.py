#!/usr/bin/env python3
"""Grade the bounded S288C Evo2 run and its independently saved split counts."""

import argparse
import csv
import io
import json
import math
import shlex
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / 'scripts/galaxy'))
from state import Checks  # noqa: E402

TOOLS = {
    'evo2_convert': '2.7.1+galaxy0',
    'evo2_prepare': '2.7.1+galaxy0',
    'evo2_train': '2.7.1+galaxy1',
    'evo2_probe': '2.7.1+galaxy1',
}
BASE_REVISION = '7217626d9f843e1830a5de1f5209c046570b6856'
BASE_SHA256 = '7bb731473c99db72aba34e7b0df443f2f422e12b0669bea6d78415dc87057a08'


def command_has(text, required, flags=()):
    try:
        words = shlex.split(text)
    except ValueError:
        return False
    arguments = list(zip(words, words[1:]))
    return (all([value for key, value in arguments if key == flag] == [expected]
                for flag, expected in required.items())
            and all(words.count(flag) == 1 for flag in flags))


def validation_at(text, step):
    rows = csv.DictReader(io.StringIO(text), delimiter='\t')
    matches = [row for row in rows if row.get('metric') == 'val_loss']
    if len(matches) != 1 or matches[0].get('step') != str(step):
        return False
    try:
        return math.isfinite(float(matches[0]['value']))
    except (ValueError, TypeError, KeyError):
        return False


def valid_splits(splits):
    if set(splits) != {'train', 'val', 'test'}:
        return False
    for split in splits.values():
        lengths = split.get('sequence_lengths', [])
        if (not lengths or not all(type(value) is int and value > 0 for value in lengths)
                or split.get('sequences') != len(lengths)
                or split.get('tokens') != sum(lengths)
                or split.get('binary_bytes') != sum(lengths)):
            return False
    return sum(split['sequences'] for split in splits.values()) == 34


def run_checks(state, splits):
    checks = Checks()
    checks.true('all indexed splits are present and nonempty', valid_splits(splits),
                'need positive indexed lengths for training, validation, and test, with matching token and binary counts')
    invocations = [inv for inv in state['invocations'].values()
                   if state['workflows'].get(inv['workflow'], {}).get('name', '').startswith('Prepare FASTA and fine-tune Evo2 1B')]
    checks.equal('one pinned workflow invocation', len(invocations), 1)
    if len(invocations) != 1:
        return checks
    inv = invocations[0]
    workflow = state['workflows'][inv['workflow']]
    checks.equal('workflow tool versions', {step['tool']: step['version'] for step in workflow['steps'] if step.get('tool')}, TOOLS)
    caps = {key: str(value) for key, value in inv['parameters'].items()}
    checks.equal('workflow caps', caps, {'Training steps': '2', 'Micro batch size': '1'})

    jobs = [state['jobs'].get(link, {}) for step in inv['steps'] for link in step['jobs']]
    checks.equal('one job per workflow tool', sorted(job.get('tool', '') for job in jobs), sorted(TOOLS))
    by_tool = {job.get('tool'): job for job in jobs}
    checks.true('four jobs succeeded', len(jobs) == 4 and all(job.get('state') == 'ok' and job.get('exit_code') == 0 for job in jobs),
                'every tool must finish with Galaxy state ok and exit code 0')

    names = {item['id']: item for history in state['histories'] if history['id'] == inv['history']
             for item in history['datasets'] if not item['deleted']}

    def resolve(link):
        return names.get(link.get('id'), {}) if link.get('src') == 'hda' else {}

    def output(tool, port):
        return by_tool.get(tool, {}).get('outputs', {}).get(port, {})

    def input_link(tool, port):
        return by_tool.get(tool, {}).get('inputs', {}).get(port, {})

    def ready(item, ext):
        return item.get('state') == 'ok' and item.get('ext') == ext and item.get('bytes', 0) > 0

    fasta_link = input_link('evo2_prepare', 'fasta')
    fasta = resolve(fasta_link)
    checks.true('preparation uses the submitted S288C FASTA',
                any(inp.get('label') == 'Genome FASTA' and inp.get('id') == fasta_link.get('id') for inp in inv['inputs'])
                and ready(fasta, 'fasta') and fasta.get('name') == 'GCF_000146045.2_R64_genomic.fna'
                and fasta.get('bytes') == 12310392, 'input must match the reference FASTA history item')
    indexed = output('evo2_prepare', 'indexed_data')
    checks.true('training and probe use the same prepared data', ready(resolve(indexed), 'tar')
                and input_link('evo2_train', 'indexed_data') == indexed and input_link('evo2_probe', 'indexed_data') == indexed,
                'expected both indexed_data inputs to point to the prepare job output')
    starting = output('evo2_convert', 'checkpoint')
    trained = output('evo2_train', 'trained_checkpoint')
    checks.true('training reads the converted checkpoint', ready(resolve(starting), 'tar')
                and input_link('evo2_train', 'checkpoint') == starting, 'expected the conversion job archive')
    checks.true('probe reopens the trained checkpoint', ready(resolve(trained), 'tar') and trained != starting
                and input_link('evo2_probe', 'checkpoint') == trained, 'expected the trained archive as the probe input')
    manifest = resolve(output('evo2_convert', 'manifest'))
    try:
        source = json.loads(manifest.get('text', '{}'))
    except ValueError:
        source = {}
    checks.true('starting checkpoint source pin', ready(manifest, 'json') and isinstance(source, dict)
                and source.get('revision') == BASE_REVISION and source.get('file_sha256') == BASE_SHA256,
                'expected the exact model revision and source digest')
    command = resolve(output('evo2_train', 'resolved_command'))
    checks.true('training command enforces the approved caps', ready(command, 'txt') and command_has(command.get('text', ''),
                {'--max-steps': '2', '--micro-batch-size': '1'}), 'expected two steps and a micro-batch of one')
    command = resolve(output('evo2_probe', 'resolved_command'))
    checks.true('probe runs one step and saves no archive', ready(command, 'txt') and command_has(command.get('text', ''),
                {'--max-steps': '1'}, ('--disable-checkpointing',))
                and set(by_tool.get('evo2_probe', {}).get('outputs', {})) == {'metrics', 'resolved_command'},
                'expected probe metrics and command with checkpointing disabled')
    for tool, step, label in (('evo2_train', 1, 'training'), ('evo2_probe', 0, 'probe')):
        metrics = resolve(output(tool, 'metrics'))
        checks.true(f'{label} has its validation snapshot', ready(metrics, 'tabular') and validation_at(metrics.get('text', ''), step),
                    f'need one finite val_loss at logged step {step} in the {label} table')
    return checks


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--state', type=Path, required=True)
    parser.add_argument('--splits', type=Path, help='independent split counts, defaults to split-counts.json next to the state')
    args = parser.parse_args()
    split_file = args.splits or args.state.with_name('split-counts.json')
    splits = json.loads(split_file.read_text()) if split_file.is_file() else {}
    results = run_checks(json.loads(args.state.read_text()), splits)
    results.report()
    return 1 if results.failed else 0


if __name__ == '__main__':
    sys.exit(main())
