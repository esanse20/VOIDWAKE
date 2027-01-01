"""Local static server. No user data leaves the browser."""
import os, sys, http.server, urllib.parse, webbrowser, subprocess, threading, http.client
from pathlib import Path
import re
os.chdir(Path(__file__).parent)
port = int(os.environ.get("VOIDWAKE3D_PORT", 8811))
url = "http://127.0.0.1:%d/" % port
# Comparisons are bundled inside this self-contained release. Never
# serve an adjacent release via links to the old gallery.
gallery = Path.cwd() / 'gallery'
media = {'frames': ('.webp',), 'aligned': ('.webp',), 'thumbs': ('.webp',),
         'atlas': ('.webp',), 'films': ('.mp4',), 'system': ('.woff2', '.svg')}

class Local(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        local = super().translate_path(path)
        parts = Path(local).relative_to(self.directory).parts
        if not parts or parts[0] != 'gallery':
            return local
        rel = parts[1:] or ('index.html',)
        if rel == ('index.html',) or (len(rel) == 2 and
                rel[1].endswith(media.get(rel[0], ())) and not rel[1].startswith('.')):
            target = gallery.joinpath(*rel)
            if target.is_file() and target.resolve() == target:
                return str(gallery if len(parts) == 1 else target)
        return str(Path(self.directory) / '.gallery-unavailable')

    def guess_type(self, path):
        if str(path).endswith(('.md', '.jsonl')):
            return 'text/plain; charset=utf-8'
        return super().guess_type(path)

    def film_range(self, path, match):
        # Chrome seeks through the two synchronized pictures in a single MP4.
        size = os.stat(path).st_size
        left, right = match.groups()
        start = int(left) if left else max(0, size - int(right or 0))
        end = min(size - 1, int(right)) if left and right else size - 1
        if start > end:
            self.send_response(416)
            self.send_header('Content-Range', 'bytes */%d' % size)
            self.send_header('Content-Length', '0')
            self.end_headers()
            return None
        stream = open(path, 'rb')
        stream.seek(start)
        self.remaining = end - start + 1
        self.send_response(206)
        self.send_header('Content-Type', 'video/mp4')
        self.send_header('Content-Range', 'bytes %d-%d/%d' % (start, end, size))
        self.send_header('Content-Length', str(self.remaining))
        self.end_headers()
        return stream

    def copyfile(self, source, outputfile):
        if self.remaining is None:
            return super().copyfile(source, outputfile)
        while self.remaining:
            part = source.read(min(self.remaining, 65536))
            if not part:
                break
            outputfile.write(part)
            self.remaining -= len(part)

    # The launcher separates versions by loopback port. Extraction dates
    # are not a version check. Always revalidate from the active folder and
    # do not give an older server a date with which to validate newer bytes.
    def send_head(self):
        if 'If-Modified-Since' in self.headers:
            del self.headers['If-Modified-Since']
        self.remaining = None
        self.film = False
        if urllib.parse.urlsplit(self.path).path.endswith('.mp4'):
            path = self.translate_path(self.path)
            self.film = path.endswith('.mp4') and os.path.isfile(path)
            match = re.fullmatch(r'bytes=([0-9]{0,16})-([0-9]{0,16})', self.headers.get('Range', ''))
            if self.film and match and not self.headers.get('If-Range'):
                return self.film_range(path, match)
        return super().send_head()
    def send_header(self, keyword, value):
        if keyword.lower() != 'last-modified':
            super().send_header(keyword, value)
    def end_headers(self):
        if getattr(self, 'film', False):
            self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Cache-Control', 'no-cache')
        self.send_header('X-Content-Type-Options', 'nosniff')
        super().end_headers()
    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            # Chrome can abandon pending texture and audio requests on a page change.
            self.close_connection = True
    def log_message(self, *args): pass
    def list_directory(self,path): self.send_error(404)
def launch():
    if '--quiet' in sys.argv: return
    if sys.platform == 'darwin' and not subprocess.call(['open','-a','Google Chrome',url]): return
    webbrowser.open(url)
try:
    httpd = http.server.ThreadingHTTPServer(('127.0.0.1',port),Local)
except OSError:
    if port == 0:
        raise
    # A busy local port can belong to a totally different app. Never
    # follow its redirects, and never go through a configured proxy.
    client = http.client.HTTPConnection('127.0.0.1',port,timeout=2)
    index = b''
    try:
        client.request('GET','/')
        response = client.getresponse()
        if response.status == 200 and response.getheader('Content-Type','').split(';')[0] == 'text/html':
            index = response.read(4096)
    except (OSError,http.client.HTTPException):
        pass
    finally:
        client.close()
    if b'VOIDWAKE 3D' not in index or b'name="application-version" content="9.1"' not in index:
        sys.exit('Порт %d занят другой сборкой или программой. Остановите её и запустите игру снова.' % port)
    launch()
else:
    url = 'http://127.0.0.1:%d/' % httpd.server_port
    print('VOIDWAKE',url,flush=True)
    threading.Timer(.3,launch).start()
    try: httpd.serve_forever()
    except KeyboardInterrupt: pass
