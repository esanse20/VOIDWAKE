"""Silent local simulations. No downloads, browser, profile or sound device."""
import argparse
import hashlib
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import re
import subprocess
import sys
import time
sys.dont_write_bytecode=True
from summarize import summarize,read

HERE=Path(__file__).resolve().parent
COMMON={
    'sample':('campaign',('sample',1,1),24),
    'grid':('campaign',('grid',16,1),576),
    'economy':('campaign',('economy',8,1),576),
    'levels':('campaign',('levels',3,1),144),
    'weapons':('campaign',('weapons',3,1),198),
    'boss':('boss',(12,1),576),
    'reject':('rejections',(1200,),0),
}
MODERN={
    'outfit':('campaign',('outfit',16,1),576),
    'outfitSample':('campaign',('outfitSample',1,1),24),
    'builds':('campaign',('builds',3,1),252),
    'protocols':('campaign',('protocols',2,1),192),
    'duties':('campaign',('duties',3,1),108),
    'reuse':('campaign',('reuse',3,1),108),
    'annex':('branches/mission',(2,1),48),
    'armory':('branches/armory',(3,1),198),
}
LEGACY={
    'tour':('factorial',('tour',12,1),1536),
    'duel':('factorial',('duel',12,1),768),
    'probe':('factorial',('probe',24,1),528),
    'stress':('factorial',('stress',16,1),176),
    'census':('foundry',('census',3000),0),
    'foundry':('foundry',('pairs',3000),144),
}

def tag(root):
    version=re.search(r'name="application-version" content="([^"]+)"',(root/'index.html').read_text())
    assert version and version[1] in ('4.0','5.0')
    return 'base' if version[1]=='4.0' else 'five'

def selected(build):
    return {**(LEGACY if build=='base' else MODERN),**COMMON}

def key(build,job):
    return job if job in ('tour','duel','probe','stress') else build+'-'+job

def inputs(root):
    # Only the modules actually used for simulation and controls. UI edits
    # outside this dependency graph cannot change the measured trajectories.
    names=['src/'+item+'.js' for item in ('run','sim','room','discovery','salvage','workshop',
           'save','contour','provisions','systems')]
    names+=['data/'+item+'.js'for item in ('gear','events','circuits','world','styles','expedition',
            'signals','transmissions')]
    names+=['tests/pilot.js','tests/fieldwork.js']
    result={}
    while names:
        f=names.pop()
        if f in result:continue
        p=root/f
        raw=p.read_bytes()
        result[f]=hashlib.sha256(raw).hexdigest()
        refs=re.findall(r"""(?:from\s*|import\s*\(\s*|import\s+)['"](\.[^'"]+\.js)['"]""",raw.decode())
        for ref in refs:
            names.append((p.parent/ref).resolve().relative_to(root.resolve()).as_posix())
    return dict(sorted(result.items()))

def freeze(root,dest):
    import shutil
    assert tag(root)=='five'
    assert root!=dest and root not in dest.parents
    if dest.exists():
        if inputs(root)!=inputs(dest):
            raise RuntimeError('Снимок не соответствует текущей логике. Используйте новый каталог.')
        return dest
    expected=inputs(root)
    dest.mkdir(parents=True)
    for name in ['index.html','package.json',*expected]:
        target=dest/name
        target.parent.mkdir(exist_ok=True,parents=True)
        shutil.copyfile(root/name,target)
    assert inputs(dest)==expected
    return dest

def identity(root):
    if tag(root)=='five':
        return hashlib.sha256(json.dumps(inputs(root),sort_keys=True).encode()).hexdigest()
    digest=hashlib.sha256()
    for folder in ('src','data','tests'):
        selected=sorted((root/folder).rglob('*.js')) if folder!='tests' else [root/'tests'/f for f in ('choices.js','pilot.js')]
        for f in selected:
            digest.update(f.relative_to(root).as_posix().encode())
            digest.update(b'\0'+f.read_bytes()+b'\0')
    return digest.hexdigest()

def write(path,data):
    temp=path.with_suffix(path.suffix+'.tmp')
    temp.write_text(json.dumps(data,ensure_ascii=False,allow_nan=False,sort_keys=True,separators=(',',':'))+'\n')
    temp.replace(path)

def recover_tail(path,log_dir):
    """Preserve interrupted bytes and resume only at a JSONL row boundary."""
    if not path.is_file() or path.stat().st_size==0:return
    with path.open('rb') as f:
        f.seek(-1,2)
        if f.read(1)==b'\n':return
    data=path.read_bytes()
    prefix,delimiter,tail=data.rpartition(b'\n')
    try:
        json.loads(tail)
    except (UnicodeDecodeError,json.JSONDecodeError):
        suffix=hashlib.sha256(tail).hexdigest()[:16]
        backup=log_dir/(path.stem+'.partial-'+suffix)
        if backup.exists():assert backup.read_bytes()==tail
        else:backup.write_bytes(tail)
        repaired=path.with_suffix('.partial.tmp')
        repaired.write_bytes(prefix+delimiter)
        repaired.replace(path)
        print('Сохранён неполный хвост',backup.name,flush=True)
    else:
        with path.open('ab') as out:out.write(b'\n')

def run_game(root,dest,jobs,threads):
    build=tag(root)
    available=selected(build)
    if not jobs: jobs=list(selected(build))
    assert set(jobs)<=set(available),sorted(available)
    assert len(jobs)==len(set(jobs))
    assert dest!=root and root not in dest.parents,'Keep results outside the game'
    for folder in ('measurements','analysis','logs'):
        (dest/folder).mkdir(exist_ok=True,parents=True)
    identity_before=identity(root)
    runtime=subprocess.check_output(['node','--version'],text=True).strip()
    code=hashlib.sha256(b''.join(p.read_bytes() for p in sorted(HERE.glob('*.mjs')))).hexdigest()
    pin=dict(game=identity_before,node=runtime,controls=code,version=build)
    stamp=dest/(build+'-simulation.json')
    if stamp.exists():
        if json.loads(stamp.read_text())!=pin:
            raise RuntimeError('Изменились версия Node, игра или управление. Начните новый каталог измерений.')
    else:
        write(stamp,pin)
    def one(name):
        stem=key(build,name)
        module,args,size=available[name]
        if name in ('annex','armory'):
            receipt=dest/('five-'+name+'-control.json')
            detector={'sha256':hashlib.sha256((HERE/(module+'.mjs')).read_bytes()).hexdigest()}
            if receipt.exists():assert detector==json.loads(receipt.read_text())
            else:write(receipt,detector)
        command=['node',str(HERE/(module+'.mjs')),str(root)]+list(map(str,args))
        log=dest/'logs'/(stem+'.log')
        result=dest/'analysis'/(stem+'.json')
        raw=dest/'measurements'/(stem+'.jsonl')
        start=time.monotonic()
        print('Старт',stem,flush=True)
        with log.open('ab') as err:
            if size:
                recover_tail(raw,dest/'logs')
                with raw.open('ab') as stream:
                    subprocess.run(command+[str(raw)],stdout=stream,stderr=err,cwd=dest,check=True)
                rows=read(raw)
                assert len(rows)==size,(stem,len(rows),size)
                data=summarize(raw)
            else:
                data=json.loads(subprocess.check_output(command,stderr=err,cwd=dest))
        if identity(root)!=identity_before:
            raise RuntimeError('Во время серии изменился код игры. Для повторения используйте новый каталог.')
        write(result,data)
        elapsed=round(time.monotonic()-start,1)
        print('Проверено',stem,size or 'без боя',elapsed,'с',flush=True)
    with ThreadPoolExecutor(max_workers=threads) as workers:
        list(workers.map(one,jobs))

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('game',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--freeze',action='store_true',help='Скопировать входные модули 5.0 в каталог контрольной серии')
    parser.add_argument('--workers',type=int,choices=[1,2,3],default=1)
    parser.add_argument('--only',nargs='+',choices=[*COMMON,*LEGACY,*MODERN])
    args=parser.parse_args()
    source,dest=args.game.resolve(),args.output.resolve()
    if args.freeze:source=freeze(source,dest/'core')
    if tag(source)=='five' and args.workers>2:parser.error('5.0: не более двух процессов')
    run_game(source,dest,args.only,args.workers)
