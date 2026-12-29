#!/usr/bin/env python3
"""Exercise the passing saved state and independently plant the failures a reader needs to catch."""

import copy
import json
import unittest

from checks import REPO, run_checks

RUN = REPO / 'runs/evo2-finetuning/2026-12-29-explore-2'
GOOD = json.loads((RUN / 'state.json').read_text())
SPLITS = json.loads((RUN / 'split-counts.json').read_text())


def job(state, tool):
    return next(item for item in state['jobs'].values() if item['tool'] == tool)


def item(state, tool, port):
    dataset_id = job(state, tool)['outputs'][port]['id']
    return next(item for h in state['histories'] for item in h['datasets'] if item['id'] == dataset_id)


def failures(state, splits=SPLITS):
    return {check['check'] for check in run_checks(state, splits).failed}


class PassedAndPlanted(unittest.TestCase):
    def test_passing_reader_state(self):
        self.assertEqual(failures(GOOD), set())

    def test_probe_given_starting_archive(self):
        state = copy.deepcopy(GOOD)
        job(state, 'evo2_probe')['inputs']['checkpoint'] = job(state, 'evo2_convert')['outputs']['checkpoint']
        self.assertEqual(failures(state), {'probe reopens the trained checkpoint'})

    def test_training_given_wrong_checkpoint(self):
        state = copy.deepcopy(GOOD)
        job(state, 'evo2_train')['inputs']['checkpoint'] = job(state, 'evo2_train')['outputs']['trained_checkpoint']
        self.assertEqual(failures(state), {'training reads the converted checkpoint'})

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


if __name__ == '__main__':
    unittest.main()
