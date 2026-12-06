"""Screenshot checks. Usage: python3 tests/shots.py art|all"""
import sys, http.server, threading, functools, os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, '.superpowers', 'shots'); os.makedirs(OUT, exist_ok=True)

def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    h.log_message = lambda *a: None
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, f'http://127.0.0.1:{s.server_address[1]}'

def art(p, base):
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1240, 'height': 1400})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(base + '/tests/art-sheet.html'); pg.wait_for_selector('body[data-ready]')
    pg.screenshot(path=os.path.join(OUT, 'art.png'), full_page=True); b.close()
    assert not errs, errs
    print('art ok ->', os.path.join(OUT, 'art.png'))

if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'all'
    srv, base = serve()
    with sync_playwright() as p:
        if mode in ('art', 'all'): art(p, base)
    srv.shutdown()
