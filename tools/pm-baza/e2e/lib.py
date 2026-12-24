import asyncio, os, json, subprocess, time
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "out"); os.makedirs(OUT, exist_ok=True)
BASE = "http://127.0.0.1:8790/"
INIT = open(os.path.join(HERE, "storage.js")).read()
LOG = []
def check(ok, msg): LOG.append(("OK   " if ok else "FAIL ") + msg); print(LOG[-1], flush=True)
class Sim:
    async def __aenter__(self):
        self.pw = await async_playwright().start()
        self.b = await self.pw.chromium.launch(args=["--no-proxy-server", "--autoplay-policy=no-user-gesture-required"])
        self.ctx = await self.b.new_context(has_touch=True)
        await self.ctx.add_init_script(INIT)
        await self.ctx.route("**/*", self.route)
        self.errs = []; return self
    async def route(self, r):
        u = r.request.url
        if u.startswith(BASE) or u.startswith("data:") or u.startswith("blob:"): await r.continue_()
        else: await r.abort()
    async def __aexit__(self, *a):
        await self.b.close(); await self.pw.stop()
    async def page(self, name, w, h, path):
        p = await self.ctx.new_page(); await p.set_viewport_size({"width": w, "height": h})
        p.on("pageerror", lambda e: self.errs.append(f"{name}: {e}"))
        await p.goto(BASE + path); return p
    async def tv(self):
        tv = await self.page("TV", 1920, 1080, "index.html#tv"); await tv.wait_for_timeout(800)
        code = (await tv.locator(".tvwait .logo").nth(1).inner_text()).strip()
        await tv.click(".tvstartbtn:not(.alt)"); return tv, code
    async def phone(self, name, code):
        ph = await self.page(name, 390, 844, "index.html#graj"); await ph.wait_for_timeout(500)
        await ph.fill("#pCode", code); await ph.fill("#pName", name); await ph.click("button[type=submit]")
        return ph
async def eng(p, expr): return await p.evaluate("(() => { const S = window.__wmg.S(); return (" + expr + "); })()")
async def wait_until(p, expr, ms=15000, what=""):
    t = time.time()
    while time.time() - t < ms / 1000:
        try:
            if await p.evaluate(expr): return True
        except Exception: pass
        await asyncio.sleep(0.25)
    raise Exception("timeout: " + (what or expr))
