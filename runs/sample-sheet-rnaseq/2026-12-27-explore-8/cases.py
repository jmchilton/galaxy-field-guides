"""Altered copies of the four count tables (../zenodo) and made-up tables, one folder for each case.

Each folder gets a run.sh that calls deseq2.R as the workflow does. They ran one by one in the tool's container,
with this folder as /w and the tool's folder as /t. results.py then collects the output.
"""
import base64, json, math, os, random
Z='../zenodo/'; IDS=['SRR5085167','SRR5085168','SRR5085169','SRR5085170']
T=[[l.rstrip('\n').split('\t') for l in open(f'{Z}{i}.tabular')] for i in IDS]
for t in T: assert [r[0] for r in t]==[r[0] for r in T[0]]
C=['wt','wt','mut','mut']
def case(name,tables,names=IDS,conds=C,ref='wt',header=True,reps=None,formula='~ Condition'):
    d='cases/'+name; os.makedirs(d,exist_ok=True); m={}
    for k,(t,n) in enumerate(zip(tables,names)):
        open(f'{d}/c{k}.dat','w').write('\n'.join('\t'.join(r) for r in t)+'\n'); m[f'c{k}.dat']=n
    reps=reps or [str(i+1) for i in range(len(names))]
    open(f'{d}/sheet.tsv','w').write('sample\tCondition\tReplicate\n'+''.join(f'{n}\t{c}\t{r}\n' for n,c,r in zip(names,conds,reps)))
    l=base64.b64encode(json.dumps(m).encode()).decode()
    fs=','.join(f'/w/{d}/c{k}.dat' for k in range(len(tables)))
    open(f'{d}/run.sh','w').write(f'''cd /w/{d}; Rscript /t/deseq2.R --cores 1 -o out.tsv -p plots.pdf -A 0.1 -n norm.tsv --sample_sheet_mode --sample_sheet sheet.tsv --collection_files '{fs}' --custom_design_formula --design_formula '{formula}' --reference_level "{ref}" {'-H' if header else ''} -l '{l}' -t 1 --lfc_shrinkage_type none >log 2>&1; echo $? > exit\n''')
bare=[t[1:] for t in T]
srt=lambda t:[t[0]]+sorted(t[1:])
case('base',T); case('base_nohdr',bare,header=False)
case('order_mut',[T[0],T[1],srt(T[2]),srt(T[3])])
case('order_one',[T[0],T[1],T[2],srt(T[3])])
case('order_groups_swapped_check',[srt(T[0]),srt(T[1]),T[2],T[3]])
case('order_mut_nohdr',[bare[0],bare[1],srt(T[2])[1:],srt(T[3])[1:]],header=False)
case('order_all_sorted',[srt(t) for t in T])
# other annotation: 100 genes missing in one table / same number of lines but one gene replaced
case('fewer_genes',[T[0],T[1],T[2],T[3][:-100]])
case('fewer_genes_nohdr',[bare[0],bare[1],bare[2],bare[3][:-100]],header=False)
star=lambda t:[['N_unmapped','90000','90000','90000'],['N_multimapping','50000','50000','50000'],['N_noFeature','3000','200000','4000'],['N_ambiguous','2000','10','1500']]+[[r[0],r[1],str(int(r[1])//50),str(int(r[1])//50)] for r in t[1:]]
rev=lambda t:star(t)[:4]+[[r[0],r[1],str(int(r[1])//50),r[1]] for r in t[1:]]
S=[star(t) for t in T]
case('star_unstranded',S,header=False)              # last column = antisense
case('star_reverse',[rev(t) for t in T],header=False)
case('star_header_on',S,header=True)
case('star_cut_only',[[r[:2] for r in s] for s in S],header=False)
case('star_cut_trim',[[r[:2] for r in s[4:]] for s in S],header=False)
case('nohdr_said_yes',bare,header=True)
case('hdr_said_no',T,header=False)
case('three_columns_header',[[['Geneid','Length',t[0][1]]]+[[r[0],'1000',r[1]] for r in t[1:]] for t in T])
case('names_zero',T,names=['01','02','03','04'])
case('names_hash',T,names=['wt_1','wt_2','mut_3','mut#4'])
case('names_digit',T,names=['1-wt','2-wt','3 mut','4+mut'])
case('cond_apos',T,conds=['day 0','day 0',"5' end","5' end"],ref='day 0')
case('cond_words',T,conds=['wild type']*2+['drug-A 10 uM']*2,ref='wild type')
random.seed(20261227)
def split(t):
    a=[t[0]];b=[t[0]]
    for g,n in t[1:]:
        k=sum(random.random()<.5 for _ in range(int(n)));a.append([g,str(k)]);b.append([g,str(int(n)-k)])
    return a,b
w1,w2=split(T[0]);m1,m2=split(T[2])
case('two_runs_of_one',[w1,w2,m1,m2],names=['wt_run1','wt_run2','mut_run1','mut_run2'])
case('pairs_formula',T,reps=['1','2','1','2'],formula='~ Replicate + Condition')
case('pairs_confounded',T,reps=['1','1','2','2'],formula='~ Replicate + Condition')
# simulated experiment, six in each group, 4000 genes, 300 changed four times
def pois(l):
    if l>50: return max(0,round(random.gauss(l,math.sqrt(l))))
    L=math.exp(-l);k=0;p=1
    while True:
        p*=random.random()
        if p<L: return k
        k+=1
G=4000;mu=[math.exp(random.gauss(5,1.5)) for _ in range(G)]
def samp(treated,donor=None):
    r=[['Geneid','x']]
    for g in range(G):
        m=mu[g]*((4 if g%2 else .25) if treated and g<300 else 1)*(donor[g] if donor else 1)
        r.append([f'g{g}',str(pois(random.gammavariate(20,m/20)))])
    return r
A=[samp(0) for _ in range(6)]+[samp(1) for _ in range(6)]; n=[f's{i:02}x' for i in range(12)]
case('sim_right',A,names=n,conds=['wt']*6+['mut']*6)
case('sim_one_pair_swapped',A,names=n,conds=['wt']*5+['mut']+['wt']+['mut']*5)
B=[[list(r) for r in t] for t in A[:3]+A[6:9]]
for g in (401,403,405): B[1][g+1][1]=str(int(B[1][g+1][1])*300+5000)
case('sim_outlier',B,names=n[:6],conds=['wt']*3+['mut']*3)
D=[[math.exp(random.gauss(0,1)) for _ in range(G)] for _ in range(6)]
P=[samp(0,d) for d in D]+[samp(1,d) for d in D]; r=[str(i+1) for i in range(6)]*2
case('sim_donors_ignored',P,names=n,conds=['wt']*6+['mut']*6)
case('sim_donors_in_formula',P,names=n,conds=['wt']*6+['mut']*6,reps=r,formula='~ Replicate + Condition')
# two untreated cultures, each split into two runs, compared with each other: nothing real can differ by treatment
v1,v2=split(T[1])
case('two_runs_same_treatment',[w1,w2,v1,v2],names=['a_run1','a_run2','b_run1','b_run2'],conds=['a','a','b','b'],ref='a')
# simulation without any real change: two samples each, then one sample each in two runs
Q=[samp(0) for _ in range(4)]
case('sim_null_two_samples',Q,names=['a1','a2','b1','b2'],conds=['wt','wt','mut','mut'])
q1,q2=split(Q[0]);q3,q4=split(Q[2])
case('sim_null_two_runs',[q1,q2,q3,q4],names=['a1','a2','b1','b2'],conds=['wt','wt','mut','mut'])
# the command of Galaxy's tool Sort (sort1 1.2.0): alphabetical, in ascending order
import subprocess
def galaxy_sort(t):
    p=subprocess.run(['sort','-f','-t','\t','-k','1,1'],input='\n'.join('\t'.join(r) for r in t)+'\n',capture_output=True,text=True,env={'LC_ALL':'C'}); return [l.split('\t') for l in p.stdout.strip('\n').split('\n')]
case('order_mut_nohdr_then_sorted',[galaxy_sort(x) for x in (bare[0],bare[1],srt(T[2])[1:],srt(T[3])[1:])],header=False)
# is a donor's number read as a group? Labels for the same six donors, the two names of the formula changed over, and one empty cell
six=dict(names=n,conds=['wt']*6+['mut']*6)
case('sim_donors_labels',P,reps=['p'+x for x in r],formula='~ Replicate + Condition',**six)
case('sim_donors_odd_numbers',P,reps=['10','2','33','4','105','60']*2,formula='~ Replicate + Condition',**six)
case('sim_donors_formula_turned',P,reps=r,formula='~ Condition + Replicate',**six)
case('sim_donors_one_empty',P,reps=r[:11]+[''],formula='~ Replicate + Condition',**six)
case('sim_donors_unpaired_numbers',A,reps=r,formula='~ Replicate + Condition',**six)
# tables as R's write.table makes them, without a name for the column of genes, and with quotation marks; numbers with decimals
case('r_short_header',[[[t[0][1]]]+t[1:] for t in T])
case('r_short_header_quotes',[[['"'+t[0][1]+'"']]+[['"'+g+'"',x] for g,x in t[1:]] for t in T])
dec=lambda t:[t[0]]+[[g,str(round(int(x)*1.03,2))] for g,x in t[1:]]
case('decimals',[dec(t) for t in T]); case('decimals_nohdr',[dec(t)[1:] for t in T],header=False)
# corrected numbers that were rounded: TPM of the four samples (exon lengths from the annotation), and counts in millionths of the sample
import re
span={}
for l in open(Z+'Saccharomyces_cerevisiae.R64-1-1.113.gtf'):
    f=l.split('\t')
    if len(f)>8 and f[2]=='exon': span.setdefault(re.search('gene_id "([^"]+)"',f[8])[1],set()).update(range(int(f[3]),int(f[4])+1))
def share(t,by):
    v=[int(x)/(len(span[g]) if by=='tpm' else 1) for g,x in t[1:]]; k=1e6/sum(v)
    return [t[0]]+[[g,str(round(x*k))] for (g,_),x in zip(t[1:],v)]
for by in ('tpm','cpm'): case('rounded_'+by,[share(t,by) for t in T])
# estimated counts that were rounded: ours with up to 0.9 of a read more or less, which is more than rounding does
random.seed(5)
near=lambda t:[t[0]]+[[g,str(max(0,round(int(x)+random.uniform(-.9,.9))) if int(x) else 0)] for g,x in t[1:]]
case('rounded_estimates',[near(t) for t in T])
# made-up data without any change and with few reads, three samples in each group, as counts and as rounded millionths
def deep(k): return [['Geneid','x']]+[[f'g{g}',str(pois(random.gammavariate(20,mu[g]*k/200)))] for g in range(G)]
N0=[deep(k) for k in (1,1,1,1,1,1)]; six3=dict(names=n[:6],conds=['wt']*3+['mut']*3)
case('null_shallow_counts',N0,**six3)
def mill(t):
    k=1e6/sum(int(x) for _,x in t[1:]); return [t[0]]+[[g,str(round(int(x)*k))] for g,x in t[1:]]
case('null_shallow_rounded_cpm',[mill(t) for t in N0],**six3)
