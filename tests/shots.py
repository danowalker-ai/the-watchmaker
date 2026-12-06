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

def center_of(pg, sel):
    bb = pg.locator(sel).first.bounding_box()
    assert bb, f'missing {sel}'
    return bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2

def drag(pg, sel, dx=0, dy=0, to=None, steps=14):
    x, y = center_of(pg, sel)
    if to: tx, ty = center_of(pg, to); dx, dy = tx - x, ty - y
    pg.mouse.move(x, y); pg.mouse.down()
    for i in range(1, steps + 1): pg.mouse.move(x + dx * i / steps, y + dy * i / steps); pg.wait_for_timeout(16)
    pg.mouse.up(); pg.wait_for_timeout(450)

REPAIR_SCRIPTS = {
    'r01': [('drag', '[data-part=release_button][data-end=top]', 0, -130), ('drag', '[data-part=release_button][data-end=bottom]', 0, 130),
            ('click', '[data-band-choice=sport_loop]'),
            ('dragto', '.new-band[data-end=top]', '.slot[data-end=top]'), ('dragto', '.new-band[data-end=bottom]', '.slot[data-end=bottom]'),
            ('drag', '.keeper', 0, 110)],
    'r02': [('click', '[data-tool-slot=cloth]'), ('scrub', '.scrub-pad'),
            ('click', '[data-tool-slot=blower]'), ('click', '[data-tool-slot=blower]'), ('click', '[data-tool-slot=blower]'),
            ('dragto', '.film', '.film-slot'), ('drag', '.film-press', 0, 80), ('sweep', '.bubble')],
    'r03': [('click', '[data-part=link][data-run=bottom][data-i="4"]'), ('click', '[data-part=link][data-run=bottom][data-i="5"]'),
            ('click', '[data-tool-slot=pin_pusher]'),
            ('drag', '[data-part=pin][data-i="4"]', 100, 0), ('drag', '[data-part=pin][data-i="5"]', 100, 0),
            ('dragto', '.loose-links', '.dish'), ('drag', '[data-part=pin][data-i="3"]', -100, 0),
            ('drag', '[data-part=clasp]', 0, -70), ('click', '.diamond')],
    'r04': [('click', '[data-choice=w20]'), ('click', '[data-choice=w18]'), ('click', '[data-choice=leather_honey]'),
            ('click', '[data-tool-slot=spring_bar_tool]'),
            ('drag', '[data-part=spring_bar][data-end=top]', -90, 0), ('drag', '[data-part=spring_bar][data-end=bottom]', -90, 0),
            ('dragto', '.new-strap[data-end=top]', '.slot[data-end=top]'), ('dragto', '.new-strap[data-end=bottom]', '.slot[data-end=bottom]'),
            ('drag', '[data-part=spring_bar][data-end=top]', 90, 0), ('drag', '[data-part=spring_bar][data-end=bottom]', 90, 0)],
    'r05': [('click', '[data-part=notch]'), ('click', '[data-tool-slot=case_knife]'), ('drag', '[data-part=notch]', 50, -70),
            ('click', '[data-part=battery]'), ('click', '[data-choice=SR920]'), ('click', '[data-choice=SR626]'),
            ('scrub', '.gasket-pad'), ('dragto', '.loose-caseback', '.caseback-slot'),
            ('click', '[data-tool-slot=case_press]'), ('drag', '.press-pad', 0, 90)],
}

def scrub(pg, sel):
    x, y = center_of(pg, sel)
    pg.mouse.move(x - 60, y); pg.mouse.down()
    for i in range(36):
        pg.mouse.move(x + (60 if i % 2 == 0 else -60), y + (i % 5 - 2) * 12, steps=4); pg.wait_for_timeout(10)
    pg.mouse.up(); pg.wait_for_timeout(500)

def sweep(pg, sel):
    pts = [center_of_el(b) for b in pg.locator(sel).all()]
    assert pts, 'no bubbles'
    pg.mouse.move(pts[0][0] - 30, pts[0][1]); pg.mouse.down()
    for x, y in pts: pg.mouse.move(x, y, steps=8); pg.wait_for_timeout(30)
    pg.mouse.up(); pg.wait_for_timeout(500)

def center_of_el(loc):
    bb = loc.bounding_box(); return bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2


def repair(p, base, rid):
    job = int(rid[1:]) - 1
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: (errs.append('browser dialog: ' + d.message), d.dismiss()))
    pg.goto(base + '/index.html')
    pg.evaluate("""j => { const s = { version: 1, jobIndex: j, loopStep: 'repair', repairStep: 0, tally: 0, journal: [],
      settings: { music: 1, ambience: 1, effects: 1, haptics: true, hapticStrength: 1, reducedMotion: true }, tuning: {} };
      localStorage.setItem('watchmaker.save', JSON.stringify(s)); }""", job)
    pg.reload(); pg.wait_for_timeout(300)
    pg.click('.spot-desk'); pg.wait_for_timeout(400)
    for n, act in enumerate(REPAIR_SCRIPTS[rid]):
        pg.screenshot(path=os.path.join(OUT, f'{rid}-{n}.png'))
        if act[0] == 'drag': drag(pg, act[1], act[2], act[3])
        elif act[0] == 'dragto': drag(pg, act[1], to=act[2])
        elif act[0] == 'click': pg.click(act[1]); pg.wait_for_timeout(450)
        elif act[0] == 'scrub': scrub(pg, act[1])
        elif act[0] == 'sweep': sweep(pg, act[1])
    pg.wait_for_timeout(2400)
    pg.screenshot(path=os.path.join(OUT, f'{rid}-end.png'))
    saved = pg.evaluate("JSON.parse(localStorage.getItem('watchmaker.save'))")
    b.close()
    assert not errs, errs
    assert saved['loopStep'] == 'test', f"{rid} did not finish: {saved['loopStep']} step {saved['repairStep']}"
    print('repair ok', rid)

if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'all'
    srv, base = serve()
    with sync_playwright() as p:
        if mode in ('art', 'all'): art(p, base)
        if mode in ('loop', 'all'): loop(p, base)
        for rid in REPAIR_SCRIPTS:
            if mode in (rid, 'all'): repair(p, base, rid)
    srv.shutdown()
