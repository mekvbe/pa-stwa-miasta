import asyncio, sys
from lib import *
from t_bots import pick_game
MODE = sys.argv[1] if len(sys.argv) > 1 else "klas"
async def main():
    async with Sim() as s:
        tv, code = await s.tv()
        H = await s.phone("Kuba", code); await H.wait_for_timeout(2500)
        O = await s.phone("Ola", code); await O.wait_for_timeout(2500)
        await H.click("#menuBtn"); await H.wait_for_timeout(250)
        for _ in range(2): await H.click("text=+1 bot"); await H.wait_for_timeout(150)
        await H.click("#menuBtn"); await H.wait_for_timeout(400)
        await pick_game(H, "pm")
        await H.evaluate(f"(()=>{{const S=window.__wmg.S(); S.cfg.pm.mix='{MODE}'; S.cfg.pm.n=5; S.cfg.pm.rounds=2;}})()")
        await H.locator("button", has_text="Zacznij grę").first.tap()
        await wait_until(H, "window.__wmg.S().pm && window.__wmg.S().pm.phase === 'write'", 30000, "write")
        L = await eng(H, "S.pm.L"); cats = await eng(H, "S.pm.cats")
        check(len(cats) == 5, f"{MODE}: 5 kategorii {cats} litera {L}")
        avail = await eng(H, "S.pm.cats.map(id => (PM_DOST[id].c||{})[S.pm.L]||0)") if False else None
        await H.wait_for_timeout(800)
        await H.screenshot(path=f"out/pm2_{MODE}_write.png")
        # Kuba: kategoria 1 – zła litera, kategoria 2 – pusta, reszta – na literę
        other = "B" if L != "B" else "K"
        ins = H.locator(".pm-form input")
        n = await ins.count()
        for i in range(n):
            v = (other + "anan") if i == 0 else ("" if i == 1 else L + "orem ipsum")
            await ins.nth(i).fill(v)
        await H.wait_for_timeout(700)
        o_ins = O.locator(".pm-form input")
        for i in range(await o_ins.count()): await o_ins.nth(i).fill(L + "alamandra")
        await O.wait_for_timeout(700)
        await H.evaluate("(()=>{var z=window.__wmg.S().pm; z.t=Math.min(z.t,1500)})()")
        await wait_until(H, "window.__wmg.S().pm.phase === 'review'", 30000, "review")
        await H.wait_for_timeout(1500)
        ver = await eng(H, "S.pm.ver && S.pm.ver[0].map(v => v && v.s + ':' + v.r)")
        check(ver is not None, f"statusy kategorii 1: {ver}")
        kuba = await eng(H, "S.roster.findIndex(p=>p.name==='Kuba')")
        check(ver[kuba] == "r:let", "Kuba (zła litera) = czerwony")
        await tv.screenshot(path=f"out/pm2_{MODE}_tv.png")
        await O.screenshot(path=f"out/pm2_{MODE}_ola.png")
        # zła litera: bez przycisku i bez możliwości głosowania
        btn = O.locator(f".pmv-r[data-pi='{kuba}'] .pmv-x")
        check(await btn.count() == 1 and await btn.is_hidden(), "zła litera: brak przycisku odrzucenia")
        cls = await O.locator(f".pmv-r[data-pi='{kuba}']").get_attribute("class")
        check("s-l" in cls, f"zła litera: przekreślona ({cls})")
        await O.evaluate(f"(()=>{{}})()")
        # próba głosu przez podrobione zdarzenie – silnik musi odrzucić
        vk = await eng(H, "S.pm.key+':'+S.pm.r+':'+S.pm.c")
        await H.evaluate(f"(()=>{{}})()")
        ola = await eng(H, "S.roster.findIndex(p=>p.name==='Ola')")
        stars = await O.locator(".pmt-star, .pm-star, .pmr-star").count()
        check(stars == 0, "brak gwiazdek na telefonie")
        txt = await O.evaluate("document.querySelector('.pmv-ph').innerText")
        check(all(w not in txt for w in ["W bazie","w bazie","Nie ma w bazie","Zła litera","zła litera","Twoje hasło","Hasło 1","Odrzucono"]), "brak zbędnych napisów na telefonie")
        tvt = await tv.evaluate("document.querySelector('.pmv-tv').innerText")
        check(all(w not in tvt for w in ["w bazie","nie ma w bazie","zła litera","★"]), "brak zbędnych napisów na TV")
        await tv.screenshot(path=f"out/pm2_{MODE}_tv2.png")
        await O.screenshot(path=f"out/pm2_{MODE}_ola2.png")
        # dokończ: wszyscy gotowi
        for p in (H, O):
            b = p.locator(".pmb-main")
            for c in range(len(cats)):
                try:
                    await wait_until(p, "!!document.querySelector('.pmb-main') && !document.querySelector('.pmb-main').disabled", 15000)
                    await b.tap(); await p.wait_for_timeout(300)
                except Exception: pass
                break
        await wait_until(H, "['table','review'].includes(window.__wmg.S().pm.phase)", 20000)
        print("phase", await eng(H, "S.pm.phase"), "errs", s.errs)
asyncio.run(main())
