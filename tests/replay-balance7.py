# -*- coding: utf-8 -*-
"""Produce a complete, isolated 7.0 balance record with a matched uplink arm.
Use a *new* directory outside the package. This never updates game content.
Keep each controller's seed order deterministic. Never run these CPU
workloads concurrently with the live WebGL benchmarks.
"""
import json, os, sys, subprocess, time
from pathlib import Path
assert len(sys.argv)==2, 'supply a NEW working directory for the raw and aggregate records'
work=Path(sys.argv[1]).resolve()
base=Path(__file__).resolve().parents[1]
assert base!=work and base not in work.parents
os.chdir(base)
work.mkdir(parents=True,exist_ok=False)
dest=work/'results'
start=time.monotonic()
env={k:v for k,v in os.environ.items()if k not in ('ROLE','PROBE','NO_UPLINK','TRAINED','ORIGINAL')}
def task(name,script,n,*args,**params):
 print('BEGIN',name,round(time.monotonic()-start,1),flush=True)
 f=work/(name+'.jsonl')
 with f.open('xb') as out:
  subprocess.run(['node','tests/'+script+'.mjs',*map(str,args)],env={**env,**params},stdout=out,check=True)
 with f.open() as stream:assert sum(bool(json.loads(line)) for line in stream)==n
def summarize(program,*args):
 subprocess.run([sys.executable,'-B','tests/'+program+'.py',*map(str,args)],check=True)
task('dF01','cohort7',640,0,2,PROBE='1',NO_UPLINK='1')
task('dF23','cohort7',640,2,2,PROBE='1',NO_UPLINK='1')
task('dRush','cohort7',320,0,4,'0,3,6,10','rush',PROBE='1')
task('dFreshP','cohort7',72,0,12,0,'apprentice',ROLE='vanguard,sniper,cryo')
task('dMod1','bench7',2871)
task('dAcademy','academy6',14)
task('career7','career7',4)
task('mixedCareers','learning7',9)
summarize('cohort7',work/'dFreshP.jsonl',work/'dNovice.json')
summarize('bench7',work/'dMod1.jsonl',work/'dMod1.json')
summarize('compare-seven',work,dest)
print('COMPLETE',round(time.monotonic()-start,1),dest,flush=True)
