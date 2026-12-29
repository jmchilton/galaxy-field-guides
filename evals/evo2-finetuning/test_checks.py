#!/usr/bin/env python3
"""Exercise the passing saved state and independently plant the failures a reader needs to catch."""

import contextlib
import copy
import io
import json
import sys
import tempfile
import unittest

from email.message import Message
from pathlib import Path
from unittest.mock import patch

from checks import RELAY_LIMIT, RELAY_PATH, REPO, from_relay, main, relay_capture, run_checks, save_capture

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


class PassedAndPlanted(unittest.TestCase):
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

    def test_relay_and_saved_state_hold_restoration_grade(self):
        body = json.dumps({'state': GOOD, 'splits': SPLITS}).encode()
        with patch('checks.http.client.HTTPConnection') as connect, contextlib.redirect_stdout(io.StringIO()) as output:
            connection = connect.return_value
            connection.getresponse.return_value = Reply(body, length=len(body))
            with patch.object(sys, 'argv', ['checks.py', '--account', str(self.account), '--save', str(self.output)]):
                self.assertEqual(main(), 1)
            connect.assert_called_once_with('127.0.0.1', 18264, timeout=10)
            connection.request.assert_called_once_with(
                'GET', RELAY_PATH, headers={'x-api-key': 'fixture-only', 'Accept': 'application/json'}
            )
            with patch.object(sys, 'argv', ['checks.py', '--state', str(self.output)]):
                self.assertEqual(main(), 1)
            with patch.object(sys, 'argv', ['checks.py', '--state', str(self.output), '--technical-only']):
                self.assertEqual(main(), 0)
            log = output.getvalue()
            self.assertEqual(log.count('15 of 16 checks passed'), 2)
            self.assertEqual(log.count('15 of 15 checks passed'), 1)
            self.assertIn('Technical staging and training evidence only.', log)
        self.assertEqual(json.loads(self.output.read_text()), GOOD)
        self.assertEqual(json.loads(self.output.with_name('split-counts.json').read_text()), SPLITS)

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
        with self.assertRaisesRegex(ValueError, 'two new adjacent files'):
            save_capture(self.output, GOOD, SPLITS)
        self.assertEqual(self.output.read_text(), 'existing evidence')
        self.assertFalse(self.output.with_name('split-counts.json').exists())


if __name__ == '__main__':
    unittest.main()
