#!/usr/bin/env python3
"""Check Evo2 staging and training evidence and withhold unverified restoration grades."""

import argparse
import csv
import http.client
import io
import json
import math
import os
import re
import shlex
import sys
import tempfile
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


def technical_checks(state, splits):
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
    checks.true('training and legacy probe receive the same indexed data', ready(resolve(indexed), 'tar')
                and input_link('evo2_train', 'indexed_data') == indexed and input_link('evo2_probe', 'indexed_data') == indexed,
                'expected both indexed_data inputs to point to the prepare job output')
    starting = output('evo2_convert', 'checkpoint')
    trained = output('evo2_train', 'trained_checkpoint')
    checks.true('training is linked to the converted checkpoint', ready(resolve(starting), 'tar')
                and input_link('evo2_train', 'checkpoint') == starting, 'expected the conversion job archive')
    checks.true('legacy probe receives the trained archive', ready(resolve(trained), 'tar') and trained != starting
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
    checks.true('legacy probe requests one step with checkpointing disabled', ready(command, 'txt') and command_has(command.get('text', ''),
                {'--max-steps': '1'}, ('--disable-checkpointing',))
                and set(by_tool.get('evo2_probe', {}).get('outputs', {})) == {'metrics', 'resolved_command'},
                'expected only probe metrics and command with checkpointing disabled')
    for tool, step, label in (('evo2_train', 1, 'training'), ('evo2_probe', 0, 'probe')):
        metrics = resolve(output(tool, 'metrics'))
        checks.true(f'{label} has its validation snapshot', ready(metrics, 'tabular') and validation_at(metrics.get('text', ''), step),
                    f'need one finite val_loss at logged step {step} in the {label} table')
    return checks


def run_checks(state, splits, *, technical_only=False):
    checks = technical_checks(state, splits)
    if not technical_only:
        # Galaxy's HDA edge and running the legacy command do not prove a model-state load.
        # A corrected, versioned probe and its job-bound restore receipt have not been qualified.
        checks.true('trained model state restoration verified', False,
                    'restoration has not been verified by a corrected probe')
    return checks


RELAY_PATH = '/api/field-guides/evo2/state'
RELAY_LIMIT = 128 * 1024
ATTESTATION_LIMIT = 16 * 1024
ARCHIVE_ATTESTATION = 'archive-attestation.json'
SPLIT_ATTESTATION = 'split-attestation.json'
SPLIT_COUNTS = 'split-counts.json'
ARCHIVE_ENV = 'EVO2_RESTORE_ARCHIVE_ATTESTATION'
SPLIT_ENV = 'EVO2_RESTORE_SPLIT_ATTESTATION'


def relay_capture(body):
    """Qualify the trusted relay's capture for this single run before saving it."""
    try:
        state, splits = body['state'], body['splits']
        if set(body) != {'state', 'splits'} or state['format'] != 1 or not isinstance(splits, dict):
            raise ValueError
        history, = state['histories']
        invocation, = state['invocations'].values()
        workflow = state['workflows'][invocation['workflow']]
        if invocation['history'] != history['id']:
            raise ValueError
        if invocation['state'] not in {'completed', 'scheduled'} or not workflow['name'].startswith(
            'Prepare FASTA and fine-tune Evo2 1B'
        ):
            raise ValueError
        linked = [job_id for step in invocation['steps'] for job_id in step['jobs']]
        jobs = state['jobs']
        if len(linked) != 4 or len(set(linked)) != 4 or {jobs[job_id]['tool'] for job_id in linked} != set(TOOLS):
            raise ValueError
        for job_id, job in jobs.items():
            if job['history'] != history['id'] or job['state'] != 'ok':
                raise ValueError
            if job_id in linked and job['exit_code'] != 0:
                raise ValueError
            if job_id not in linked and job['tool'] not in {'__DATA_FETCH__', '__DATA_FETCH__upload1'}:
                raise ValueError
    except (AttributeError, KeyError, TypeError, ValueError) as problem:
        raise ValueError('Relay evidence must describe one completed Evo2 run with four successful jobs') from problem
    return state, splits


def from_relay(account_path):
    """Read only the scoped loopback relay, with no proxy, retry or redirect."""
    try:
        account = json.loads(account_path.read_text())
        url, key = account['url'], account['api_key']
        origin = re.fullmatch(r'http://127\.0\.0\.1:([0-9]{1,5})/?', url)
        if not origin or not 0 < int(origin[1]) <= 65535 or not re.fullmatch(r'[!-~]{1,1024}', key):
            raise ValueError
    except (KeyError, OSError, TypeError, ValueError) as problem:
        raise ValueError('Expected a private relay account with an HTTP 127.0.0.1 port and scoped API key') from problem

    client = http.client.HTTPConnection('127.0.0.1', int(origin[1]), timeout=10)
    try:
        client.request('GET', RELAY_PATH, headers={'x-api-key': key, 'Accept': 'application/json'})
        with client.getresponse() as response:
            if response.status != 200:
                raise ValueError(f'Evo2 state relay returned HTTP {response.status}')
            if response.headers.get_content_type() != 'application/json':
                raise ValueError('Expected a JSON response from the Evo2 state relay')
            length = response.getheader('Content-Length')
            if length is not None and (not length.isdecimal() or len(length) > 6 or int(length) > RELAY_LIMIT):
                raise ValueError('Evo2 state relay response exceeded the 128 KiB limit')
            body = response.read(RELAY_LIMIT + 1)
    except (OSError, http.client.HTTPException) as problem:
        raise ValueError('Could not read the local Evo2 state relay') from problem
    finally:
        client.close()
    if len(body) > RELAY_LIMIT:
        raise ValueError('Evo2 state relay response exceeded the 128 KiB limit')
    try:
        parsed = json.loads(body)
    except (UnicodeError, ValueError, RecursionError) as problem:
        raise ValueError('Evo2 state relay returned malformed JSON') from problem
    return relay_capture(parsed)


def read_attestation(path):
    try:
        with path.open('rb') as handle:
            data = handle.read(ATTESTATION_LIMIT + 1)
        if len(data) > ATTESTATION_LIMIT:
            raise ValueError
        attestation = json.loads(data)
        if not isinstance(attestation, dict):
            raise ValueError
        return attestation
    except (OSError, ValueError, RecursionError) as problem:
        raise ValueError('Missing or invalid Evo2 attestation') from problem


def corrected_evidence(state, state_path):
    from corrected_checks import VERSIONS

    return any(state_path.with_name(name).exists() for name in (ARCHIVE_ATTESTATION, SPLIT_ATTESTATION)) or any(
        step.get('tool') == 'evo2_probe' and step.get('version') == VERSIONS['evo2_probe']
        for workflow in state.get('workflows', {}).values() for step in workflow.get('steps', ())
    )


def qualify_corrected(state, splits, archive, indexed):
    from corrected_checks import grade

    try:
        result = grade({'state': state, 'splits': splits}, archive, indexed)
    except (AssertionError, AttributeError, KeyError, TypeError, ValueError, RecursionError) as problem:
        raise ValueError('Incomplete or invalid corrected Evo2 evidence') from problem
    for check in result.failed:
        check['detail'] = 'Corrected Evo2 evidence did not satisfy this check'
    return result


def save_capture(path, state, splits, archive, indexed):
    """Publish independently qualified sidecars first and the sanitized state last."""
    sidecars = {SPLIT_COUNTS: splits, ARCHIVE_ATTESTATION: archive, SPLIT_ATTESTATION: indexed}
    if path.name in sidecars:
        raise ValueError('Save state to a path distinct from the evidence sidecars')
    try:
        with tempfile.TemporaryDirectory(prefix='.evo2-grade-', dir=path.parent) as directory:
            staged = Path(directory)
            documents = {**sidecars, path.name: state}
            for name, data in documents.items():
                (staged / name).write_text(json.dumps(data, indent=2) + '\n')
            published = []
            try:
                for name in documents:
                    target = path.with_name(name)
                    os.link(staged / name, target)
                    published.append(target)
            except OSError:
                for target in reversed(published):
                    target.unlink()
                raise
    except OSError as problem:
        raise ValueError('Could not save new adjacent Evo2 evidence files') from problem


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument('--state', type=Path, help='saved Galaxy state')
    source.add_argument('--account', type=Path, help='private account for the read-only loopback relay')
    parser.add_argument('--splits', type=Path, help='independent split counts, defaults to split-counts.json next to the state')
    parser.add_argument('--save', type=Path, help='save qualified relay state and three evidence sidecars')
    parser.add_argument('--technical-only', action='store_true',
                        help='grade archived staging and training evidence without certification of restoration')
    args = parser.parse_args()
    if args.account and (not args.save or args.splits or args.technical_only):
        parser.error('--account requires --save and uses the relay split counts and coordinator attestations')
    if args.state and args.save:
        parser.error('--save is only used with --account')
    try:
        if args.account:
            archive_path, split_path = os.environ.get(ARCHIVE_ENV), os.environ.get(SPLIT_ENV)
            if not archive_path or not split_path:
                raise ValueError('Both coordinator Evo2 attestations are required')
            archive, indexed = read_attestation(Path(archive_path)), read_attestation(Path(split_path))
            state, splits = from_relay(args.account)
            results = qualify_corrected(state, splits, archive, indexed)
            if not results.failed:
                save_capture(args.save, state, splits, archive, indexed)
        else:
            split_file = args.splits or args.state.with_name(SPLIT_COUNTS)
            try:
                state = json.loads(args.state.read_text())
                splits = json.loads(split_file.read_text()) if split_file.is_file() else {}
                corrected = corrected_evidence(state, args.state)
            except (AttributeError, OSError, TypeError, ValueError, RecursionError) as problem:
                raise ValueError('Invalid saved Evo2 state or split counts') from problem
            if corrected:
                if args.technical_only:
                    raise ValueError('Technical-only grading is for legacy Evo2 evidence')
                archive = read_attestation(args.state.with_name(ARCHIVE_ATTESTATION))
                indexed = read_attestation(args.state.with_name(SPLIT_ATTESTATION))
                results = qualify_corrected(state, splits, archive, indexed)
            else:
                if args.technical_only:
                    print('Technical staging and training evidence only. Restoration is unverified.')
                results = run_checks(state, splits, technical_only=args.technical_only)
    except ValueError as problem:
        print(f'error: {problem}', file=sys.stderr)
        return 1
    results.report()
    return 1 if results.failed else 0


if __name__ == '__main__':
    sys.exit(main())
