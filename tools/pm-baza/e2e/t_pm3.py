import asyncio, sys
from lib import *
from t_bots import pick_game
async def run(variant):
    async with Sim() as s:
        if variant == "nodb":
            async def ab(r): await r.abort()
            await s.ctx.route("**/pm/baza/**", ab)
        tv, code = await s.tv()
        H = await s.phone("Kuba", code); await H.wait_for_timeout(2500)
        O = await s.phone("Ola", code); await O.wait_for_timeout(2500)
        await H.click("#menuBtn"); await H.wait_for_timeout(250)
        await H.click("text=+1 bot"); await H.wait_for_timeout(150)
        await H.click("#menuBtn"); await H.wait_for_timeout(400)
        await pick_game(H, "pm")
        if variant == "man":
            await H.locator("button", has_text="Ręczne").first.click(); await H.wait_for_timeout(300)
        await H.locator("button", has_text="Zacznij grę").first.tap()
        await wait_until(H, "window.__wmg.S().pm && window.__wmg.S().pm.phase === 'write'", 30000, "write")
        L = await eng(H, "S.pm.L")
        ins = H.locator(".pm-form input")
        for i in range(await ins.count()): await ins.nth(i).fill(("Ł" if L == "L" else "L") + "ubin" if i == 0 else L + "ombelix")
        oi = O.locator(".pm-form input")
        for i in range(await oi.count()): await oi.nth(i).fill(L + "aleta")
        await H.wait_for_timeout(600)
        await H.evaluate("(()=>{var z=window.__wmg.S().pm; z.t=Math.min(z.t,1200)})()")
        await wait_until(H, "window.__wmg.S().pm.phase === 'review'", 30000, "review")
        await H.wait_for_timeout(1200)
        ver = await eng(H, "S.pm.ver && S.pm.ver[0].map(v=>v&&v.s+':'+v.r)")
        kuba = await eng(H, "S.roster.findIndex(p=>p.name==='Kuba')")
        code0 = await eng(H, f"S.pm.ver ? null : 'brak'")
        if variant == "man":
            check(ver is None, "ręczne: bez automatycznych statusów")
            vb = await tv.evaluate("document.querySelectorAll('.vb').length")
            check(vb == 0, "ręczne: TV bez oznaczeń")
            s0 = await H.evaluate(f"(()=>{{const z=window.__wmg.S().pm; return null}})()")
        if variant == "nodb":
            check(ver is not None and ver[kuba] in ("r:let",), f"bez bazy: zła litera nadal wykryta ({ver})")
            others = [v for i, v in enumerate(ver) if i != kuba and v and not v.startswith("n:")]
            check(all(v == "y:nodb" for v in others), f"bez bazy: reszta „do oceny”, nigdy czerwona ({others})")
        # ponowne połączenie Oli w trakcie sprawdzania
        await O.reload(); await O.wait_for_timeout(800)
        if await O.locator("#pCode").count():
            await O.fill("#pCode", code); await O.fill("#pName", "Ola"); await O.click("button[type=submit]")
        await O.wait_for_timeout(3500)
        grid = await O.evaluate("document.querySelectorAll('.pmv-ph .pmv-r').length")
        check(grid >= 3, f"po odświeżeniu telefon wraca do sprawdzania ({grid} kafelków)")
        print(variant, "errs", s.errs)
for v in sys.argv[1:]: asyncio.run(run(v))
