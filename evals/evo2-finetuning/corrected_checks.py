"""Grade the corrected relay format offline with independent archive and split receipts."""

import argparse
import csv
import hashlib
import io
import json
import math
import re
import shlex
import sys
from pathlib import Path

from checks import BASE_REVISION, BASE_SHA256, REPO, TOOLS, Checks, command_has, valid_splits

VERSIONS = {**TOOLS, 'evo2_probe': '2.7.1+galaxy2'}
PORTS = {
    'evo2_convert': {'checkpoint': ('Starting checkpoint', 'tar'), 'manifest': ('Checkpoint source manifest', 'json')},
    'evo2_prepare': {'indexed_data': ('Indexed training data', 'tar'), 'manifest': ('Preprocessing manifest', 'json')},
    'evo2_train': {'trained_checkpoint': ('Fine-tuned checkpoint', 'tar'), 'metrics': ('Training metrics', 'tabular'),
                   'resolved_command': ('Training command', 'txt')},
    'evo2_probe': {'metrics': ('Checkpoint reuse metrics', 'tabular'),
                   'resolved_command': ('Checkpoint reuse command', 'txt'),
                   'restore_evidence': ('Checkpoint restore evidence', 'json')},
}
CAPS = {'Training steps': '2', 'Micro batch size': '1'}
SHA256 = re.compile(r'[a-f0-9]{64}')


def split_digest(splits):
    return hashlib.sha256(json.dumps(splits, ensure_ascii=True, sort_keys=True, separators=(',', ':')).encode('ascii')).hexdigest()


def expected_steps():
    path = REPO / 'runs/evo2-finetuning/2026-12-29-explore-2/state.json'
    steps = json.loads(path.read_text())['saved_workflows'][0]['steps']
    probe = next(step for step in steps if step['tool'] == 'evo2_probe')
    probe['version'] = VERSIONS['evo2_probe']
    probe['outputs'].append({'label': 'Checkpoint restore evidence', 'name': 'restore_evidence'})
    return steps


def finite_validation(text):
    try:
        rows = list(csv.DictReader(io.StringIO(text), delimiter='\t'))
        values = [(int(row['step']), float(row['value'])) for row in rows if row.get('metric') == 'val_loss']
        return bool(values) and all(step >= 0 and math.isfinite(value) for step, value in values)
    except (KeyError, TypeError, ValueError):
        return False


def grade(body, archive, indexed):
    if set(body) != {'state', 'splits'}:
        raise ValueError('Expected exactly {state,splits}')
    state, splits = body['state'], body['splits']
    if state['format'] != 1 or state['galaxy_version'] != '26.2.rc1':
        raise ValueError('Expected the pinned Galaxy capture format')
    history, = state['histories']
    (inv_id, inv), = state['invocations'].items()
    workflow = state['workflows'][inv['workflow']]
    if inv['history'] != history['id'] or inv['state'] not in {'completed', 'scheduled'} or history['collections']:
        raise ValueError('Expected one completed invocation in the owned history')
    checks = Checks()
    checks.true('corrected normalized workflow', workflow['name'] in {
        'Prepare FASTA and fine-tune Evo2 1B', 'Prepare FASTA and fine-tune Evo2 1B (imported from uploaded file)'
    } and type(workflow['version']) is int and workflow['version'] == 0 and workflow['steps'] == expected_steps())
    checks.equal('workflow caps', {k: str(v) for k, v in inv['parameters'].items()}, CAPS)

    ids = [job_id for step in inv['steps'] for job_id in step['jobs']]
    if len(ids) != 4 or len(set(ids)) != 4:
        raise ValueError('Expected four distinct job links')
    jobs = {state['jobs'][job_id]['tool']: (job_id, state['jobs'][job_id]) for job_id in ids}
    if set(jobs) != set(VERSIONS):
        raise ValueError('Expected one job per pinned tool')
    extras = [job for job_id, job in state['jobs'].items() if job_id not in ids]
    if len(extras) > 1 or any(job['tool'] not in {'__DATA_FETCH__', '__DATA_FETCH__upload1'}
                              or job['history'] != history['id'] or job['state'] != 'ok' for job in extras):
        raise ValueError('Unexpected extra job')
    checks.equal('executed tool versions', {tool: job['tool_version'] for tool, (_, job) in jobs.items()}, VERSIONS)
    checks.true('four jobs finished successfully', all(
        job['history'] == history['id'] and job['state'] == 'ok' and type(job['exit_code']) is int and job['exit_code'] == 0
        and not job.get('output_collections') for _, job in jobs.values()
    ))

    datasets = {item['id']: item for item in history['datasets'] if not item['deleted']}

    def output(tool, port):
        return jobs[tool][1]['outputs'][port]

    def input_link(tool, port):
        return jobs[tool][1]['inputs'][port]

    def item(link, ext, producer=None):
        if (not isinstance(link, dict) or link.get('src') != 'hda'
                or not isinstance(link.get('id'), str) or link['id'] not in datasets):
            raise ValueError('Expected a linked history dataset')
        found = datasets[link['id']]
        size = found.get('bytes')
        if found.get('state') != 'ok' or found.get('ext') != ext or type(size) is not int or size <= 0:
            raise ValueError('Expected a ready dataset with the required datatype and size')
        if producer is not None and found.get('job') != producer:
            raise ValueError('Dataset has an unexpected producing job')
        return found

    public_outputs = {}
    for tool, ports in PORTS.items():
        job_id, job = jobs[tool]
        if set(job['outputs']) != set(ports):
            raise ValueError('Unexpected tool output ports')
        for port, (label, ext) in ports.items():
            link = output(tool, port)
            item(link, ext, job_id)
            public_outputs[label] = link
    checks.equal('invocation outputs bind to their producing jobs', inv['outputs'], public_outputs)
    fasta = input_link('evo2_prepare', 'fasta')
    reference = item(fasta, 'fasta')
    checks.true('single pinned reference input', inv['inputs'] == [{'label': 'Genome FASTA', **fasta}]
                and reference['name'] == 'GCF_000146045.2_R64_genomic.fna' and reference['bytes'] == 12_310_392)
    starting = output('evo2_convert', 'checkpoint')
    trained = output('evo2_train', 'trained_checkpoint')
    train_id, probe_id = jobs['evo2_train'][0], jobs['evo2_probe'][0]
    indexed_link = output('evo2_prepare', 'indexed_data')
    checks.true('converted and trained archive lineage', starting != trained
                and input_link('evo2_train', 'checkpoint') == starting and input_link('evo2_probe', 'checkpoint') == trained)
    checks.true('training and probe share the same indexed HDA',
                input_link('evo2_train', 'indexed_data') == input_link('evo2_probe', 'indexed_data') == indexed_link)
    common = {'invocation': inv_id, 'history': history['id']}
    split_item = item(indexed_link, 'tar')
    checks.true('independent indexed split receipt matches the exact HDA', valid_splits(splits) and indexed == {
        **common, 'prepare_job': jobs['evo2_prepare'][0], 'indexed_hda': indexed_link['id'],
        'indexed_bytes': split_item['bytes'], 'splits_sha256': split_digest(splits),
    })
    source = json.loads(item(output('evo2_convert', 'manifest'), 'json')['text'])
    checks.true('pinned base checkpoint source', source['revision'] == BASE_REVISION and source['file_sha256'] == BASE_SHA256)

    digest = archive['sha256']
    checks.true('independent trained-archive receipt matches invocation and jobs',
                isinstance(digest, str) and SHA256.fullmatch(digest) and archive == {
        **common, 'train_job': train_id, 'probe_job': probe_id, 'trained_hda': trained['id'],
        'trained_bytes': item(trained, 'tar')['bytes'], 'sha256': digest,
    })
    train_command = item(output('evo2_train', 'resolved_command'), 'txt')['text']
    checks.true('training command enforces the approved caps', command_has(
        train_command, {'--max-steps': '2', '--micro-batch-size': '1', '--grad-acc-batches': '4'}
    ) and '--disable-checkpointing' not in shlex.split(train_command))
    probe_command = item(output('evo2_probe', 'resolved_command'), 'txt')['text']
    words = shlex.split(probe_command)
    checks.true('corrected probe command caps and disables saves', len(words) > 4 and words[1] == 'evo2_restore.py'
                and words[3] == digest and '--disable-checkpointing' not in words and command_has(
        probe_command, {'--max-steps': '1', '--micro-batch-size': '1', '--grad-acc-batches': '1',
                        '--save-top-k': '0', '--limit-val-batches': '1'}, ('--no-save-last-checkpoint',)
    ))
    restore_item = item(output('evo2_probe', 'restore_evidence'), 'json', probe_id)
    restore = json.loads(restore_item['text'])
    checks.true('probe restored model state from the independently hashed trained archive',
                restore_item['bytes'] <= 4096 and type(restore['training_steps']) is int
                and restore['model_state_restored'] is True and restore['optimizer_state_restored'] is False
                and restore == {'checkpoint_directory': 'checkpoint', 'checkpoint_sha256': digest,
                                'training_steps': 1, 'model_state_restored': True, 'optimizer_state_restored': False})
    for role in ('train', 'probe'):
        checks.true(f'{role} has a finite validation snapshot', finite_validation(
            item(output(f'evo2_{role}', 'metrics'), 'tabular')['text']
        ))
    return checks


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--relay-fixture', type=Path, required=True, help='exact local {state,splits} JSON')
    parser.add_argument('--archive-attestation', type=Path, required=True)
    parser.add_argument('--split-attestation', type=Path, required=True)
    args = parser.parse_args()
    try:
        body, archive, indexed = [json.loads(path.read_text()) for path in
                                  (args.relay_fixture, args.archive_attestation, args.split_attestation)]
        result = grade(body, archive, indexed)
    except (AssertionError, KeyError, OSError, TypeError, ValueError):
        print('error: incomplete or invalid corrected Evo2 receipt', file=sys.stderr)
        return 1
    result.report()
    return int(bool(result.failed))


if __name__ == '__main__':
    sys.exit(main())
