#!/usr/bin/env python3
"""Exercise the passing saved state and independently plant the failures a reader needs to catch."""

import contextlib
import copy
import io
import json
import os
import sys
import tempfile
import unittest

from email.message import Message
from pathlib import Path
from unittest.mock import patch

from checks import (
    ARCHIVE_ATTESTATION, ARCHIVE_ENV, RELAY_LIMIT, RELAY_PATH, REPO, SPLIT_ATTESTATION, SPLIT_ENV,
    from_relay, main, relay_capture, run_checks, save_capture,
)
from corrected_checks import VERSIONS, expected_steps, grade, split_digest

RUN = REPO / 'runs/evo2-finetuning/2026-12-29-explore-2'
GOOD = json.loads((RUN / 'state.json').read_text())
SPLITS = json.loads((RUN / 'split-counts.json').read_text())


def job(state, tool):
    return next(item for item in state['jobs'].values() if item['tool'] == tool)


def item(state, tool, port):
    dataset_id = job(state, tool)['outputs'][port]['id']
    return next(item for h in state['histories'] for item in h['datasets'] if item['id'] == dataset_id)


def failures(state, splits=SPLITS):
    return {check['check'] for check in run_checks(state, splits, technical_only=True).failed}


def corrected_fixture():
    state = copy.deepcopy(GOOD)
    invocation_id, inv = next(iter(state['invocations'].items()))
    state['workflows'][inv['workflow']]['steps'] = expected_steps()
    by_tool = {value['tool']: (job_id, value) for job_id, value in state['jobs'].items()
               if value['tool'] in VERSIONS}
    for tool, (_, linked_job) in by_tool.items():
        linked_job['tool_version'] = VERSIONS[tool]
    history = state['histories'][0]
    digest = 'a' * 64
    probe_id, probe = by_tool['evo2_probe']
    restore = {'checkpoint_directory': 'checkpoint', 'checkpoint_sha256': digest,
               'model_state_restored': True, 'optimizer_state_restored': False, 'training_steps': 1}
    link = {'src': 'hda', 'id': 'f' * 16}
    rendered = json.dumps(restore) + '\n'
    history['datasets'].append({'id': link['id'], 'name': 'Evo2 model-state restore evidence on dataset 4 and 6',
                                'number': 11, 'ext': 'json', 'state': 'ok', 'job': probe_id,
                                'bytes': len(rendered), 'deleted': False, 'visible': True, 'text': rendered})
    probe['outputs']['restore_evidence'] = link
    inv['outputs']['Checkpoint restore evidence'] = link
    next(step for step in inv['steps'] if probe_id in step['jobs'])['outputs']['restore_evidence'] = link
    item(state, 'evo2_probe', 'resolved_command')['text'] = (
        f'python evo2_restore.py restore-evidence.json {digest} --max-steps 1 --micro-batch-size 1 '
        '--grad-acc-batches 1 --save-top-k 0 --limit-val-batches 1 --no-save-last-checkpoint'
    )
    trained = item(state, 'evo2_train', 'trained_checkpoint')
    indexed = item(state, 'evo2_prepare', 'indexed_data')
    common = {'invocation': invocation_id, 'history': history['id']}
    return {'state': state, 'splits': SPLITS}, {
        **common, 'probe_job': probe_id, 'train_job': by_tool['evo2_train'][0],
        'trained_hda': trained['id'], 'trained_bytes': trained['bytes'], 'sha256': digest,
    }, {
        **common, 'prepare_job': by_tool['evo2_prepare'][0], 'indexed_hda': indexed['id'],
        'indexed_bytes': indexed['bytes'], 'splits_sha256': split_digest(SPLITS),
    }


class PassedAndPlanted(unittest.TestCase):
    def test_corrected_restore_receipt_rejects_the_wrong_producing_job(self):
        body, archive, indexed = corrected_fixture()
        receipt = item(body['state'], 'evo2_probe', 'restore_evidence')
        receipt['job'] = archive['train_job']
        with self.assertRaisesRegex(ValueError, 'unexpected producing job'):
            grade(body, archive, indexed)

    def test_passing_technical_staging_state(self):
        self.assertEqual(failures(GOOD), set())

    def test_archived_technical_pass_cannot_certify_restoration(self):
        result = run_checks(GOOD, SPLITS)
        self.assertEqual(len(result.results), 16)
        self.assertEqual([item['check'] for item in result.failed], ['trained model state restoration verified'])
        unqualified = copy.deepcopy(GOOD)
        unqualified['model_state_restored'] = True
        self.assertEqual([item['check'] for item in run_checks(unqualified, SPLITS).failed],
                         ['trained model state restoration verified'])

    def test_probe_given_starting_archive(self):
        state = copy.deepcopy(GOOD)
        job(state, 'evo2_probe')['inputs']['checkpoint'] = job(state, 'evo2_convert')['outputs']['checkpoint']
        self.assertEqual(failures(state), {'legacy probe receives the trained archive'})

    def test_training_given_wrong_checkpoint(self):
        state = copy.deepcopy(GOOD)
        job(state, 'evo2_train')['inputs']['checkpoint'] = job(state, 'evo2_train')['outputs']['trained_checkpoint']
        self.assertEqual(failures(state), {'training is linked to the converted checkpoint'})

    def test_wrong_workflow_caps(self):
        for key, value in (('Training steps', '100'), ('Micro batch size', '2')):
            with self.subTest(parameter=key):
                state = copy.deepcopy(GOOD)
                next(iter(state['invocations'].values()))['parameters'][key] = value
                self.assertEqual(failures(state), {'workflow caps'})

    def test_command_disagrees_with_workflow_caps(self):
        state = copy.deepcopy(GOOD)
        command = item(state, 'evo2_train', 'resolved_command')
        observed = command['text']
        for altered in (observed.replace('--max-steps 2', '--max-steps 100'), observed + ' --max-steps 100'):
            with self.subTest(command=altered):
                command['text'] = altered
                self.assertEqual(failures(state), {'training command enforces the approved caps'})

    def test_missing_and_empty_split(self):
        for change in ('missing', 'empty'):
            with self.subTest(change=change):
                data = copy.deepcopy(SPLITS)
                if change == 'missing':
                    del data['val']
                else:
                    data['val'] = dict(sequences=0, tokens=0, binary_bytes=0, sequence_lengths=[])
                self.assertEqual(failures(GOOD, data), {'all indexed splits are present and nonempty'})

    def test_missing_metrics_in_either_job(self):
        for tool, label in (('evo2_train', 'training'), ('evo2_probe', 'probe')):
            with self.subTest(job=tool):
                state = copy.deepcopy(GOOD)
                item(state, tool, 'metrics')['text'] = 'metric\tstep\tvalue\n'
                self.assertEqual(failures(state), {f'{label} has its validation snapshot'})


class Reply(io.BytesIO):
    """A response fixture with a bounded read. No socket is opened."""

    def __init__(self, data=b'', status=200, length=None):
        super().__init__(data)
        self.status = status
        self.headers = Message()
        self.headers['Content-Type'] = 'application/json'
        if length is not None:
            self.headers['Content-Length'] = str(length)

    def getheader(self, name):
        return self.headers.get(name)


class RelayGrade(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.output = Path(temporary.name) / 'state.json'
        self.account = self.output.with_name('test-account.json')
        self.account.write_text(json.dumps({'url': 'http://127.0.0.1:18264', 'api_key': 'fixture-only'}))

    def coordinator_environment(self, archive, indexed):
        archive_path = self.output.with_name('operator-archive.json')
        split_path = self.output.with_name('operator-split.json')
        archive_path.write_text(json.dumps(archive))
        split_path.write_text(json.dumps(indexed))
        return {ARCHIVE_ENV: str(archive_path), SPLIT_ENV: str(split_path)}

    def test_corrected_relay_and_offline_grade_use_same_bound_artifacts(self):
        body, archive, indexed = corrected_fixture()
        wire = json.dumps(body).encode()
        env = self.coordinator_environment(archive, indexed)
        with patch.dict(os.environ, env), patch('checks.http.client.HTTPConnection') as connect, contextlib.redirect_stdout(io.StringIO()) as output:
            connection = connect.return_value
            connection.getresponse.return_value = Reply(wire, length=len(wire))
            with patch.object(sys, 'argv', ['checks.py', '--account', str(self.account), '--save', str(self.output)]):
                self.assertEqual(main(), 0)
            connect.assert_called_once_with('127.0.0.1', 18264, timeout=10)
            connection.request.assert_called_once_with(
                'GET', RELAY_PATH, headers={'x-api-key': 'fixture-only', 'Accept': 'application/json'}
            )
            with patch.object(sys, 'argv', ['checks.py', '--state', str(self.output)]):
                self.assertEqual(main(), 0)
            self.assertEqual(output.getvalue().count('16 of 16 checks passed'), 2)
        self.assertEqual(json.loads(self.output.read_text()), body['state'])
        self.assertEqual(json.loads(self.output.with_name('split-counts.json').read_text()), body['splits'])
        self.assertEqual(json.loads(self.output.with_name(ARCHIVE_ATTESTATION).read_text()), archive)
        self.assertEqual(json.loads(self.output.with_name(SPLIT_ATTESTATION).read_text()), indexed)

    def test_live_missing_operator_paths_blocks_before_network(self):
        with patch.dict(os.environ, {ARCHIVE_ENV: '', SPLIT_ENV: ''}), patch('checks.http.client.HTTPConnection') as connect:
            with patch.object(sys, 'argv', ['checks.py', '--account', str(self.account), '--save', str(self.output)]):
                with contextlib.redirect_stderr(io.StringIO()) as errors:
                    self.assertEqual(main(), 1)
            self.assertIn('Both coordinator Evo2 attestations are required', errors.getvalue())
            connect.assert_not_called()
            self.assertFalse(self.output.exists())

    def test_relay_claim_cannot_replace_mismatched_attestation(self):
        body, archive, indexed = corrected_fixture()
        env = self.coordinator_environment({**archive, 'sha256': 'b' * 64}, indexed)
        with patch.dict(os.environ, env), patch('checks.http.client.HTTPConnection') as connect, contextlib.redirect_stdout(io.StringIO()) as out:
            connect.return_value.getresponse.return_value = Reply(json.dumps(body).encode())
            with patch.object(sys, 'argv', ['checks.py', '--account', str(self.account), '--save', str(self.output)]):
                self.assertEqual(main(), 1)
        self.assertNotIn('b' * 64, out.getvalue())
        self.assertFalse(self.output.exists())
        self.assertFalse(self.output.with_name(ARCHIVE_ATTESTATION).exists())

    def test_corrected_saved_state_rejects_missing_attestation_and_technical_bypass(self):
        body, _, _ = corrected_fixture()
        self.output.write_text(json.dumps(body['state']))
        self.output.with_name('split-counts.json').write_text(json.dumps(SPLITS))
        for args in ([], ['--technical-only']):
            with self.subTest(args=args), contextlib.redirect_stderr(io.StringIO()):
                with patch.object(sys, 'argv', ['checks.py', '--state', str(self.output), *args]):
                    self.assertEqual(main(), 1)

    def test_legacy_saved_state_has_an_explicit_technical_grade(self):
        self.output.write_text(json.dumps(GOOD))
        self.output.with_name('split-counts.json').write_text(json.dumps(SPLITS))
        with contextlib.redirect_stdout(io.StringIO()) as out:
            with patch.object(sys, 'argv', ['checks.py', '--state', str(self.output)]):
                self.assertEqual(main(), 1)
            with patch.object(sys, 'argv', ['checks.py', '--state', str(self.output), '--technical-only']):
                self.assertEqual(main(), 0)
        self.assertIn('15 of 16 checks passed', out.getvalue())
        self.assertIn('15 of 15 checks passed', out.getvalue())

    def test_rejects_non_literal_loopback_and_url_suffixes_before_network(self):
        for url in ('http://localhost:18264', 'https://127.0.0.1:18264', 'http://127.0.0.2:18264',
                    'http://127.0.0.1:18264/path', 'http://127.0.0.1:18264?x=y', 'http://127.0.0.1:0',
                    'http://127.0.0.1:18264@192.0.2.3'):
            with self.subTest(url=url), patch('checks.http.client.HTTPConnection') as connect:
                self.account.write_text(json.dumps({'url': url, 'api_key': 'fixture-only'}))
                with self.assertRaisesRegex(ValueError, 'private relay account'):
                    from_relay(self.account)
                connect.assert_not_called()

    def test_rejects_redirect_and_unavailable_route_without_following(self):
        for status in (302, 403, 404):
            with self.subTest(status=status), patch('checks.http.client.HTTPConnection') as connect:
                connection = connect.return_value
                response = Reply(status=status)
                response.headers['Location'] = 'http://192.0.2.3/'
                connection.getresponse.return_value = response
                with self.assertRaisesRegex(ValueError, f'HTTP {status}'):
                    from_relay(self.account)
                self.assertEqual(connection.request.call_count, 1)
                connection.close.assert_called_once()

    def test_size_limit_for_declared_and_streamed_responses(self):
        fixtures = (Reply(length=RELAY_LIMIT + 1), Reply(b'x' * (RELAY_LIMIT + 1)))
        for response in fixtures:
            with patch('checks.http.client.HTTPConnection') as connect:
                connect.return_value.getresponse.return_value = response
                with self.assertRaisesRegex(ValueError, '128 KiB'):
                    from_relay(self.account)

    def test_rejects_unrelated_or_incomplete_runs(self):
        for change in ('history', 'invocation', 'job', 'state'):
            with self.subTest(change=change):
                state = copy.deepcopy(GOOD)
                invocation = next(iter(state['invocations'].values()))
                if change == 'history':
                    state['histories'].append(copy.deepcopy(state['histories'][0]))
                elif change == 'invocation':
                    state['invocations']['another'] = invocation
                elif change == 'job':
                    job(state, 'evo2_probe')['state'] = 'error'
                else:
                    invocation['state'] = 'new'
                with self.assertRaisesRegex(ValueError, 'one completed Evo2 run'):
                    relay_capture({'state': state, 'splits': SPLITS})
        state = copy.deepcopy(GOOD)
        next(iter(state['invocations'].values()))['state'] = 'scheduled'
        self.assertEqual(relay_capture({'state': state, 'splits': SPLITS}), (state, SPLITS))

    def test_preserves_existing_state_and_rolls_back_new_sidecar(self):
        self.output.write_text('existing evidence')
        with self.assertRaisesRegex(ValueError, 'new adjacent Evo2 evidence files'):
            save_capture(self.output, GOOD, SPLITS, {}, {})
        self.assertEqual(self.output.read_text(), 'existing evidence')
        self.assertFalse(self.output.with_name('split-counts.json').exists())
        self.assertFalse(self.output.with_name(ARCHIVE_ATTESTATION).exists())
        self.assertFalse(self.output.with_name(SPLIT_ATTESTATION).exists())


if __name__ == '__main__':
    unittest.main()
