# real screenshots of the running React build (?demo). usage: python3 shots.py <base_url> <outdir> [names...]
import asyncio, sys, os
from playwright.async_api import async_playwright
BASE, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
# name: (hash, js before shot, width, height, theme, lang, full)
S = {
 'dashboard-home':   ('home', "", 1440, 900, 'light', 'ar', True),
 'dashboard-today':  ('today', "", 1440, 900, 'light', 'ar', True),
 'complaints':       ('complaints', "", 1440, 900, 'light', 'ar', True),
 'rounds':           ('rounds', "", 1440, 900, 'light', 'ar', True),
 'capa':             ('capa', "", 1440, 900, 'light', 'ar', True),
 'deptf':            ('deptf', "", 1440, 900, 'light', 'ar', True),
 'login':            ('today', "showScreen('login')", 1440, 900, 'light', 'ar', False),
 'dashboard-home-dark': ('home', "", 1440, 900, 'dark', 'ar', True),
 'complaints-dark':  ('complaints', "", 1440, 900, 'dark', 'ar', True),
 'login-dark':       ('today', "showScreen('login')", 1440, 900, 'dark', 'ar', False),
 'mobile-home':      ('home', "", 390, 844, 'light', 'ar', True),
 'mobile-complaints':('complaints', "", 390, 844, 'light', 'ar', True),
 'mobile-more':      ('today', "moreSheet()", 390, 844, 'light', 'ar', False),
 'mobile-rounds':    ('rounds', "", 390, 844, 'light', 'ar', True),
 'mobile-login':     ('today', "showScreen('login')", 390, 844, 'light', 'ar', False),
 'dashboard-home-en':('home', "", 1440, 900, 'light', 'en', True),
 'tablet-home':      ('home', "", 1024, 800, 'light', 'ar', True),
 'w768-home':        ('home', "", 768, 1000, 'light', 'ar', True),
 'w1280-home':       ('home', "", 1280, 800, 'light', 'ar', True),
}
async def main():
  names = sys.argv[3:] or list(S)
  async with async_playwright() as p:
    b = await p.chromium.launch()
    for n in names:
      h, js, w, hh, theme, lang, full = S[n]
      ctx = await b.new_context(viewport={'width': w, 'height': hh}, color_scheme='dark' if theme=='dark' else 'light')
      pg = await ctx.new_page()
      await pg.add_init_script(f"try{{localStorage.setItem('qa-theme','{theme}');localStorage.setItem('qa-lang','{lang}')}}catch(e){{}}")
      await pg.route('**/*', lambda r: r.abort() if not r.request.url.startswith('http://localhost') else r.continue_())
      await pg.goto(f'{BASE}/?demo#{h}'); await pg.wait_for_timeout(4500)
      if js:
        await pg.evaluate(f"(window.__hqiAll ? (()=>{{ with (window.__hqiAll) {{ {js} }} }}) : (()=>{{ {js} }}))()"); await pg.wait_for_timeout(800)
      await pg.screenshot(path=f'{OUT}/{n}.png', full_page=full)
      await ctx.close()
    await b.close()
asyncio.run(main())
