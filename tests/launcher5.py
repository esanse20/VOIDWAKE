"""Launch the actual macOS command on disposable loopback ports without opening a browser."""
import contextlib, http.client, http.server, os, re, subprocess, tempfile, threading
from pathlib import Path
from urllib.parse import quote

root = Path(__file__).resolve().parents[1]
launcher = root / 'Играть.command'
assert os.access(launcher, os.X_OK)
args = [str(launcher), '--quiet']

def env(port):
    return dict(os.environ, VOIDWAKE3D_PORT=str(port))

def fetch(port, path, headers=None):
    con = http.client.HTTPConnection('127.0.0.1',port,timeout=4)
    try:
        con.request('GET','/'+quote(path),headers=headers or {})
        response = con.getresponse()
        return response.status,response.getheader('Content-Type'),response.read()
    finally:
        con.close()

@contextlib.contextmanager
def serve(working):
    p = subprocess.Popen(args, cwd=working, env=env(0), stdout=subprocess.PIPE,
                         stderr=subprocess.PIPE, text=True)
    try:
        line = p.stdout.readline().strip()
        match = re.fullmatch(r'VOIDWAKE http://127\.0\.0\.1:(\d+)/',line)
        assert match, line
        yield int(match.group(1)),p
    finally:
        if p.poll() is None:
            p.terminate()
        out,err = p.communicate(timeout=6)
        assert not err,err

class Occupied(http.server.BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        self.server.requests.append(self.path)
        # Even a redirect to a functioning 7.0 on a different port is not a match.
        if self.server.test == 'redirect':
            self.send_response(302)
            self.send_header('Location','http://127.0.0.1:%d/another' % self.server.server_port)
            self.end_headers()
            return
        if self.server.test == 'wrong-content':
            data,kind = (root/'index.html').read_bytes(), 'text/plain'
        else:
            data,kind = (root/'index.html').read_bytes().replace(b'content="7.0"',b'content="4.0"'), 'text/html'
        self.send_response(200)
        self.send_header('Content-type',kind)
        self.end_headers()
        self.wfile.write(data)

with tempfile.TemporaryDirectory(prefix='Проверка запуска ') as tmp:
    with serve(tmp) as (port,server):
        for file in ('index.html','src/main.js','assets/art/tape9.webp','report.html','guide/index.html','gallery/index.html','studio/index.html','MIGRATION.md','Играть.command'):
            status,kind,content=fetch(port,file)
            assert status==200 and content==(root/file).read_bytes(),file
            if file.endswith('.js'):assert 'javascript' in kind,kind
            if file.endswith('.md'):assert 'utf-8' in kind,kind
        for path in ('src/','gallery/frames/','gallery/missing','../missing-voidwake.html'):
            assert fetch(port,path)[0]==404,path
        movie=next((root/'gallery/films').glob('*.mp4'))
        status,kind,chunk=fetch(port,movie.relative_to(root).as_posix(),{'Range':'bytes=11-53'})
        assert (status,kind,chunk)==(206,'video/mp4',movie.read_bytes()[11:54])
        again=subprocess.run(args,env=env(port),cwd=tmp,capture_output=True,timeout=8)
        assert again.returncode==0 and not again.stderr,again
        assert server.poll() is None and fetch(port,'')[2]==(root/'index.html').read_bytes()
        print('PASS launcher, another working directory, nine files, no listing, film range and safe reuse')
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),Occupied) as busy:
        worker=threading.Thread(target=busy.serve_forever,daemon=True)
        worker.start()
        try:
            for test in ('old','redirect','wrong-content'):
                busy.requests=[]
                busy.test=test
                result=subprocess.run(args,env=env(busy.server_port),cwd=tmp,text=True,capture_output=True,timeout=8)
                assert result.returncode!=0 and 'занят' in result.stderr,result
                assert busy.requests==['/'],busy.requests
                assert worker.is_alive()
                print('PASS occupied port',test)
        finally:
            busy.shutdown()
            worker.join(timeout=3)
    assert not list(Path(tmp).iterdir())
