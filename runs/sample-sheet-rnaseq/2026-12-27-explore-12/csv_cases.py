"""One CSV file with all samples, changed to tabular by Galaxy's own script and cut by Galaxy's own script.

Usage: csv_cases.py <folder of Galaxy>, in the folder of cases.py of exploration 8, whose case() writes what the container runs.
The files have the form that R gives them: quotation marks around text, and an empty name above the genes.
"""
import csv, subprocess, sys
sys.argv, G = sys.argv[:1], sys.argv[1]
from prep import C, IDS, T, case

genes = [r[0] for r in T[0][1:]]
counts = [[t[k + 1][1] for t in T] for k in range(len(genes))]
q = lambda x: '"' + x.replace('"', '""') + '"'
description = lambda k: 'actin, beta' if k % 10 == 0 else 'a "short" name' if k % 10 == 1 else 'actin'
left = {'plain': [], 'described': [('description', description)], 'described_length': [('description', description), ('length', lambda k: str(500 + k))]}


def write(name, columns, sep=','):
    f = f'csv/{name}.csv'
    with open(f, 'w') as o:
        o.write(sep.join([q('')] + [q(n) for n, _ in columns] + [q(i) for i in IDS]) + '\n')
        for k, g in enumerate(genes):
            o.write(sep.join([q(g)] + [v(k) if n == 'length' else q(v(k)) for n, v in columns] + counts[k]) + '\n')
    return f


def cut(f, n, delimiter):
    out = []
    for k in range(4):
        subprocess.run(['perl', G + '/tools/filters/cutWrapper.pl', f, f'c1,c{n + 2 + k}', delimiter, 'csv/cut'], check=True)
        out.append([l.split('\t') for l in open('csv/cut').read().split('\n')[:-1]])
    return out


for name, columns in left.items():
    f = write(name, columns)
    case(f'csv_{name}_comma', cut(f, len(columns), 'C'))
    subprocess.run([sys.executable, G + '/lib/galaxy/datatypes/converters/tabular_csv.py', '-i', f, '-o', f + '.tabular'], check=True)
    lines = [l.split('\t') for l in open(f + '.tabular').read().split('\n')[:-1]]
    assert len(lines) == 7128 and {len(l) for l in lines} == {5 + len(columns)}
    assert [l[-4:] for l in lines[1:]] == counts and [l[0] for l in lines] == [''] + genes
    case(f'csv_{name}_converted', cut(f + '.tabular', len(columns), 'T'))
# semicolons, one table for each sample, as they are
case('csv_semicolon', [[[q('') + ';' + q(t[0][1])]] + [[q(g) + ';' + x] for g, x in t[1:]] for t in T])
write('semicolon', [], ';')
# estimated counts with a comma as the decimal sign
comma = [[t[0]] + [[g, x + ',5'] for g, x in t[1:]] for t in T]
case('decimal_commas', comma)
case('decimal_commas_nohdr', [t[1:] for t in comma], header=False)
