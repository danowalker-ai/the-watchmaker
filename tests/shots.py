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

def loop(p, base, size=(390, 844), tag='13'):
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=2, has_touch=True, is_mobile=True)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(base + '/index.html'); pg.wait_for_timeout(600)
    shot = lambda n: pg.screenshot(path=os.path.join(OUT, f'loop-{tag}-{n}.png'))
    shot('0-diorama')
    pg.click('.spot-desk'); pg.wait_for_timeout(1300); shot('1-envelope')
    pg.click('.envelope-holder'); pg.wait_for_timeout(900); shot('2-letter')
    pg.click('.diamond'); pg.wait_for_timeout(700); shot('3-inspect')
    pg.click('[data-tool-slot=loupe]'); pg.wait_for_timeout(500); shot('3b-loupe'); pg.click('[data-tool-slot=loupe]')
    pg.click('.diamond'); pg.wait_for_timeout(600); shot('4-repair')
    pg.click('.diamond'); pg.wait_for_timeout(700); shot('5-test')
    pg.click('.diamond'); pg.wait_for_timeout(700); shot('6-stamp')
    pg.click('.stamp'); pg.wait_for_timeout(1400); shot('7-package')
    pg.click('.watch-holder'); pg.wait_for_timeout(1800); shot('8-payment')
    pg.click('.diamond'); pg.wait_for_timeout(600); shot('9-note')
    pg.click('.diamond'); pg.wait_for_timeout(2000); shot('10-back')
    pg.click('.spot-journal'); pg.wait_for_timeout(600); shot('11-journal')
    saved = pg.evaluate("localStorage.getItem('watchmaker.save')")
    b.close()
    assert not errs, errs
    assert '"jobIndex":1' in saved and '"maren"' in saved, saved
    print('loop ok', tag)

if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'all'
    srv, base = serve()
    with sync_playwright() as p:
        if mode in ('art', 'all'): art(p, base)
        if mode in ('loop', 'all'): loop(p, base)
    srv.shutdown()
