"""Replay selected timing commands using clean dedicated Chrome profiles on Mac.
The stored commands are informational. No shell, user URL, or user profile is used.
"""
from pathlib import Path
from datetime import datetime, timezone
from contextlib import contextmanager, ExitStack
import argparse, json, os, re, shlex, subprocess, sys, tempfile

GAME=Path(__file__).resolve().parents[1]
JOURNAL=GAME/'tests/results/5.0/m3/manifest.json'
SCENARIOS=('cadence','timing','fps','landing','arrival','breakdown','stress','live-run')

def stamp():
    return datetime.now(timezone.utc).isoformat(timespec='seconds')

def command(row):
    version=row['id'][-1]
    port,node,file,*args=shlex.split(row['command'])
    assert version in ('4','5') and port=='VOIDWAKE3D_PORT=1878'+version
    assert node=='node' and file in ('tests/browser/'+n+'.mjs' for n in SCENARIOS)
    return version,[node,file,*args]

@contextmanager
def local(folder,version):
    if not (folder/'server.py').is_file():
        raise FileNotFoundError('Нет локальной копии '+str(folder))
    html=(folder/'index.html').read_text(encoding='utf-8')
    if 'name="application-version" content="'+version+'.0"' not in html:
        raise ValueError('Ожидалась версия '+version+'.0 в '+str(folder))
    server=subprocess.Popen([sys.executable,'server.py','--quiet'],cwd=folder,
        stdout=subprocess.PIPE,text=True,env={**os.environ,'VOIDWAKE3D_PORT':'0'})
    try:
        title=server.stdout.readline().strip()
        match=re.fullmatch(r'VOIDWAKE http://127\.0\.0\.1:(\d+)/',title)
        if not match:
            raise RuntimeError('Сервер не запустился. '+title)
        yield match[1]
    finally:
        if server.poll() is None:
            server.terminate()
            try:
                server.wait(timeout=5)
            except subprocess.TimeoutExpired:
                server.kill()
                server.wait()
        server.stdout.close()

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--run',action='store_true',help='Execute. Without this flag only print the local test plan.')
    parser.add_argument('--baseline',type=Path,default=GAME.parent/'VOIDWAKE-3D-4.0')
    parser.add_argument('--only',nargs='+',metavar='NAME')
    parser.add_argument('--out',type=Path,help='Create a NEW directory here. By default uses a fresh temporary directory.')
    args=parser.parse_args()
    entries=json.loads(JOURNAL.read_text(encoding='utf-8'))
    plan=[(row['id'],*command(row))for row in entries if not args.only or row['id']in args.only]
    if not plan or args.only and set(args.only)!={k[0]for k in plan}:
        parser.error('Неизвестный режим. Запустите без аргументов для просмотра списка.')
    for name,v,cmd in plan:
        print(name,'·',v+'.0','·',shlex.join(cmd))
    if not args.run:
        return
    if sys.platform!='darwin':
        parser.error('Для запуска нужен Google Chrome на Mac.')
    if args.out:
        dest=args.out.resolve()
        dest.mkdir(exist_ok=False)
    else:
        dest=Path(tempfile.mkdtemp(prefix='voidwake-m3-'))
    print('Журналы',dest,flush=True)
    records=[]
    with ExitStack()as stack:
        ports={}
        for name,v,cmd in plan:
            if v not in ports:
                folder=args.baseline.resolve()if v=='4'else GAME
                ports[v]=stack.enter_context(local(folder,v))
            env={**os.environ,'VOIDWAKE3D_PORT':ports[v]}
            env.pop('VOIDWAKE3D_LOCAL_ONLY',None)
            env.pop('VOIDWAKE3D_REFERENCE_PORT',None)
            started=stamp()
            print(started,name,flush=True)
            with (dest/(name+'.log')).open('x')as fp:
                result=subprocess.run(cmd,cwd=GAME,stdout=fp,stderr=subprocess.STDOUT,env=env)
            records.append(dict(name=name,version=v+'.0',start=started,completed=stamp(),code=result.returncode,command=cmd))
            (dest/'runs.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
            if result.returncode:
                raise RuntimeError('Неудачный запуск '+name+'. См. '+str(dest/(name+'.log')))
    print('Пройдено',len(records),'·',dest)

if __name__=='__main__':
    main()
