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

CHECK_JS = '''() => {
  const vw = innerWidth, vh = innerHeight, bad = [];
  for (const el of document.querySelectorAll('button, .spot')) {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (!r.width || cs.visibility === 'hidden' || cs.pointerEvents === 'none' || cs.opacity === '0' || el.closest('[aria-hidden=true]') || el.closest('.tray:not(.on)') || el.closest('.world.zoomed')) continue;
    if (r.width < 44 || r.height < 44) bad.push(`small ${el.className} ${Math.round(r.width)}x${Math.round(r.height)}`);
    if (!el.closest('.book') && (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1)) bad.push(`offscreen ${el.className}`);
  }
  return bad;
}'''

def loop(p, base, size=(390, 844), tag='13'):
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=2, has_touch=True, is_mobile=True)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(base + '/index.html'); pg.wait_for_timeout(600)
    bad = []
    def shot(n):
        pg.screenshot(path=os.path.join(OUT, f'loop-{tag}-{n}.png'))
        bad.extend(f'{n}: {b}' for b in pg.evaluate(CHECK_JS))
    shot('00-chooser')
    assert pg.locator('.chooser.selected').count() == 0, 'selected before zooming'
    pg.click('[data-desk=english] img'); pg.wait_for_timeout(1100); shot('01a-zoom-english')
    assert pg.locator('.desk-cell.chosen[data-desk=english]').count() == 1, 'english not selected when alone on screen'
    others = pg.evaluate('''() => [...document.querySelectorAll('.desk-cell:not(.chosen) img')].map(i => { const r = i.getBoundingClientRect();
      return r.right < 0 || r.left > innerWidth || r.bottom < 0 || r.top > innerHeight; })''')
    assert all(others), f'other desks still on screen: {others}'
    pg.mouse.click(8, size[1] // 2 - 200); pg.wait_for_timeout(1100)   # tap empty table: back out
    assert pg.locator('.chooser.selected').count() == 0, 'did not let go of the selection'
    pg.click('[data-desk=swiss] img'); pg.wait_for_timeout(1100); shot('01-chooser-swiss')
    assert 'Jura' in pg.inner_text('.desk-caption h3')
    pg.click('.desk-cell.chosen .begin-ring'); pg.wait_for_timeout(700); shot('02-master')
    assert 'Perret' in pg.inner_text('.letter-view')
    pg.click('.letter-view .begin'); pg.wait_for_timeout(700)
    assert 'desk-swiss' in pg.get_attribute('.backdrop', 'src')
    shot('0-diorama')
    pg.click('.spot-desk'); pg.wait_for_timeout(1300); shot('1-envelope')
    pg.click('.envelope-holder'); pg.wait_for_timeout(900); shot('2-letter')
    pg.click('.diamond'); pg.wait_for_timeout(700); shot('3-inspect')
    pg.click('[data-tool-slot=loupe]'); pg.wait_for_timeout(500); shot('3b-loupe'); pg.click('[data-tool-slot=loupe]')
    pg.click('.diamond'); pg.wait_for_timeout(600); shot('4-repair')
    run_actions(pg, REPAIR_SCRIPTS['r01']); pg.wait_for_timeout(700); shot('5-test')
    pg.click('.diamond'); pg.wait_for_timeout(700); shot('6-stamp')
    pg.click('.stamp'); pg.wait_for_timeout(1400); shot('7-package')
    pg.click('.watch-holder'); pg.wait_for_timeout(1800); shot('8-payment')
    pg.click('.diamond'); pg.wait_for_timeout(600); shot('9-note')
    pg.click('.diamond'); pg.wait_for_timeout(2000); shot('10-back')
    pg.click('.spot-journal'); pg.wait_for_timeout(600); shot('11-journal'); pg.click('.book-close'); pg.wait_for_timeout(500)
    pg.click('.spot-clock'); pg.wait_for_timeout(600); shot('12-settings')
    pg.click('[data-open=tuning]'); pg.wait_for_timeout(600); shot('13-tuning')
    saved = pg.evaluate("localStorage.getItem('watchmaker.save')")
    b.close()
    assert not errs, errs
    assert not bad, bad
    assert '"jobIndex":1' in saved and '"maren"' in saved and '"desk":"swiss"' in saved, saved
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
            ('dragto', '.film', '.film-slot'), ('hold', '.film-press', 1300), ('sweep', '.bubble')],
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
            ('click', '[data-tool-slot=case_press]'), ('hold', '.press-pad', 1500)],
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


def run_actions(pg, actions, rid=None):
    for n, act in enumerate(actions):
        if rid: pg.screenshot(path=os.path.join(OUT, f'{rid}-{n}.png'))
        if act[0] == 'drag': drag(pg, act[1], act[2], act[3])
        elif act[0] == 'dragto': drag(pg, act[1], to=act[2])
        elif act[0] == 'click': pg.click(act[1]); pg.wait_for_timeout(450)
        elif act[0] == 'scrub': scrub(pg, act[1])
        elif act[0] == 'hold':
            x, y = center_of(pg, act[1]); pg.mouse.move(x, y); pg.mouse.down(); pg.wait_for_timeout(act[2]); pg.mouse.up(); pg.wait_for_timeout(450)
        elif act[0] == 'sweep': sweep(pg, act[1])

def repair(p, base, rid):
    job = int(rid[1:]) - 1
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: (errs.append('browser dialog: ' + d.message), d.dismiss()))
    pg.goto(base + '/index.html')
    pg.evaluate("""j => { const s = { version: 1, jobIndex: j, loopStep: 'repair', repairStep: 0, tally: 0, journal: [],
      settings: { music: 1, ambience: 1, effects: 1, haptics: true, hapticStrength: 1, reducedMotion: true }, tuning: {}, desk: 'paris' };
      localStorage.setItem('watchmaker.save', JSON.stringify(s)); }""", job)
    pg.reload(); pg.wait_for_timeout(300)
    pg.click('.spot-desk'); pg.wait_for_timeout(400)
    run_actions(pg, REPAIR_SCRIPTS[rid], rid)
    pg.wait_for_timeout(2400)
    pg.screenshot(path=os.path.join(OUT, f'{rid}-end.png'))
    saved = pg.evaluate("JSON.parse(localStorage.getItem('watchmaker.save'))")
    b.close()
    assert not errs, errs
    assert saved['loopStep'] == 'test', f"{rid} did not finish: {saved['loopStep']} step {saved['repairStep']}"
    print('repair ok', rid)

def leave_and_return(p, base):
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: (errs.append('browser dialog: ' + d.message), d.dismiss()))
    pg.goto(base + '/index.html')
    pg.evaluate("""() => { const s = { version: 1, jobIndex: 0, loopStep: 'repair', repairStep: 0, tally: 0, journal: [],
      settings: { music: 1, ambience: 1, effects: 1, haptics: true, hapticStrength: 1, reducedMotion: true }, tuning: {}, repairData: {}, desk: 'paris' };
      localStorage.setItem('watchmaker.save', JSON.stringify(s)); }""")
    pg.reload(); pg.wait_for_timeout(300)
    pg.click('.spot-desk'); pg.wait_for_timeout(400)
    acts = REPAIR_SCRIPTS['r01']
    run_actions(pg, acts[:1])                      # finish the first sub-step
    pg.click('.leave'); pg.wait_for_timeout(600)
    pg.screenshot(path=os.path.join(OUT, 'leave-shop.png'))
    assert pg.locator('.mat.on').count() == 0, 'bench still showing'
    assert 'Resume work' in pg.inner_text('.diamond-mark'), pg.inner_text('.diamond-mark')
    saved = pg.evaluate("JSON.parse(localStorage.getItem('watchmaker.save'))")
    assert saved['loopStep'] == 'repair' and saved['repairStep'] == 1, saved
    pg.click('.spot-desk'); pg.wait_for_timeout(400)
    run_actions(pg, acts[1:]); pg.wait_for_timeout(800)
    saved = pg.evaluate("JSON.parse(localStorage.getItem('watchmaker.save'))")
    b.close()
    assert not errs, errs
    assert saved['loopStep'] == 'test', saved
    print('leave ok')

def crumbs(p, base):
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(base + '/index.html')
    pg.evaluate("""() => { const s = { version: 1, jobIndex: 1, loopStep: 'envelope', repairStep: 0, tally: 35, journal: ['maren'],
      settings: { music: 1, ambience: 1, effects: 1, haptics: true, hapticStrength: 1.3, reducedMotion: true }, tuning: {}, repairData: {}, desk: 'paris' };
      localStorage.setItem('watchmaker.save', JSON.stringify(s)); }""")
    pg.reload(); pg.wait_for_timeout(500)
    pg.screenshot(path=os.path.join(OUT, 'crumb-0.png'))
    pg.click('.crumb'); pg.wait_for_timeout(700)
    assert pg.locator('.chooser.open-page').count() == 1, 'chooser not shown'
    pg.click('[data-desk=english] img'); pg.wait_for_timeout(1000)
    pg.click('.desk-cell.chosen .begin-ring'); pg.wait_for_timeout(700)
    pg.click('.letter-view .begin'); pg.wait_for_timeout(700)
    assert 'desk-english' in pg.get_attribute('.backdrop', 'src')
    assert pg.locator('.dio-port').count() == 1, 'two workshops mounted'
    saved = pg.evaluate("JSON.parse(localStorage.getItem('watchmaker.save'))")
    b.close()
    assert not errs, errs
    assert saved['desk'] == 'english' and saved['journal'] == ['maren'] and saved['jobIndex'] == 1, saved
    print('crumbs ok')

if __name__ == '__main__':
    mode = sys.argv[1] if len(sys.argv) > 1 else 'all'
    srv, base = serve()
    with sync_playwright() as p:
        if mode in ('art', 'all'): art(p, base)
        if mode in ('loop', 'all'):
            loop(p, base)
            loop(p, base, (375, 667), 'se')
            loop(p, base, (430, 932), 'max')
        if mode in ('leave', 'all'): leave_and_return(p, base)
        if mode in ('crumbs', 'all'): crumbs(p, base)
        for rid in REPAIR_SCRIPTS:
            if mode in (rid, 'all'): repair(p, base, rid)
    srv.shutdown()
