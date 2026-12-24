import asyncio
from lib import *
from t_bots import pick_game
async def main():
    async with Sim() as s:
        tv, code = await s.tv()
        H = await s.phone("Kuba", code); await H.wait_for_timeout(2500)
        O = await s.phone("Ola", code); await O.wait_for_timeout(2500)
        await H.click("#menuBtn"); await H.wait_for_timeout(250)
        await H.click("text=+1 bot"); await H.wait_for_timeout(150)
        await H.click("#menuBtn"); await H.wait_for_timeout(400)
        await pick_game(H, "pm")
        await H.evaluate("(()=>{const S=window.__wmg.S(); S.cfg.pm.rounds=2})()")
        await H.locator("button", has_text="Zacznij grę").first.tap()
        await wait_until(H, "window.__wmg.S().pm && window.__wmg.S().pm.phase === 'draw'", 30000, "draw")
        await H.evaluate("(()=>{const z=window.__wmg.S().pm; z.cats=['panstwo','miasto','imie']; z.L='K'; z.ans={}; window.__wmg.changed && window.__wmg.changed();})()")
        await wait_until(H, "window.__wmg.S().pm.phase === 'write'", 30000, "write")
        await H.wait_for_timeout(1200)
        n = await H.locator(".pm-form input").count()
        check(n == 3, f"telefon pokazuje 3 pola ({n})")
        for p, vals in ((H, ["Kanada", "Kraków", "Karolina"]), (O, ["  KANADA ", "Krakow", "Kamil"])):
            ins = p.locator(".pm-form input")
            for i, v in enumerate(vals): await ins.nth(i).fill(v)
            await p.wait_for_timeout(600)
        await H.evaluate("(()=>{var z=window.__wmg.S().pm; z.t=Math.min(z.t,1200)})()")
        await wait_until(H, "window.__wmg.S().pm.phase === 'review'", 30000, "review")
        await H.wait_for_timeout(1500)
        k = await eng(H, "S.roster.findIndex(p=>p.name==='Kuba')"); o = await eng(H, "S.roster.findIndex(p=>p.name==='Ola')")
        v1 = await eng(H, "S.pm.ver[1].map(v=>v&&v.s+':'+v.r)")
        check(v1[o] == "y:dia", f"„Krakow” bez ogonków → do weryfikacji ({v1[o]})")
        # sprawdzanie kolejnych kategorii – wszyscy gotowi
        res = []
        for c in range(3):
            await wait_until(H, f"window.__wmg.S().pm.c === {c} && window.__wmg.S().pm.phase==='review'", 15000)
            row = await H.evaluate("""(()=>{const g=window.__wmg.S(); return null})()""")
            for p in (H, O):
                await wait_until(p, f"(document.querySelector('.pm-ndz2 small')||{{}}).textContent && document.querySelector('.pm-ndz2 small').textContent.includes('kategoria {c+1}/')", 15000)
                await p.wait_for_timeout(700)
                await wait_until(p, "!!document.querySelector('.pmb-main') && !document.querySelector('.pmb-main').disabled", 15000)
                await p.locator(".pmb-main").tap(); await p.wait_for_timeout(250)
            try:
                await wait_until(H, f"window.__wmg.S().pm.c > {c} || window.__wmg.S().pm.phase==='table'", 20000)
            except Exception as e:
                print("DBG", await eng(H, "JSON.stringify({c:S.pm.c, ready:S.pm.ready, ids:[...Array(S.roster.length).keys()], votes:S.pm.votes})"), await O.evaluate("document.querySelector('.pmb-main') && document.querySelector('.pmb-main').outerHTML"))
                await O.screenshot(path="out/pm4_dbg.png"); raise
        await wait_until(H, "window.__wmg.S().pm.phase==='table'", 20000)
        rz = await eng(H, "S.pm.res")
        check(rz[0][k][0] in ("d",) and rz[0][o][0] == "d", f"Kanada = KANADA → przedruk dla obu ({rz[0][k][0]}, {rz[0][o][0]})")
        pts = await eng(H, "S.pm.pts"); gain = await eng(H, "S.pm.gain")
        tot = {i: sum(r[i][3] for r in rz) for i in range(len(rz[0]))}
        check(all(pts[str(i)] == tot[i] for i in tot), f"punkty = suma kategorii (bez podwójnego liczenia) {pts} vs {tot}")
        print("errs", s.errs)
asyncio.run(main())
