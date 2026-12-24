# Ekran sprawdzania Państw-Miast: scenariusz z makiet (PAŃSTWO · S), pomiary bez przewijania i nachodzenia.
import asyncio, sys, json
from lib import *
from t_bots import pick_game
N = int(sys.argv[1]) if len(sys.argv) > 1 else 8
VAR = sys.argv[2] if len(sys.argv) > 2 else "mock"
SHOTS = "shots" in sys.argv
MOCK = ["Stany Zjednoczone Ameryki", "Republika Południowej Afryki", "Saint Vincent i Grenadyny", "", "Sierra Leone", "Saint Kitts i Nevis", "San Marino", "Sri Lanka"]
LONG = ["Stany Zjednoczone Ameryki", "Saint Vincent i Grenadyny", "Republika Środkowoafrykańska", "Saint Kitts i Nevis", "Wybrzeże Kości Słoniowej", "Zjednoczone Emiraty Arabskie", "Demokratyczna Republika Konga", "Bośnia i Hercegowina"]
PHONES = [(320,568),(360,640),(375,667),(390,844),(393,852),(412,915),(430,932)]
TVS = [(1280,720),(1366,768),(1920,1080),(2560,1440),(3840,2160)]
MEAS_PHONE = open("meas_phone.js").read()
MEAS_TV = open("meas_tv.js").read()
async def main():
    async with Sim() as s:
        tv, code = await s.tv()
        H = await s.phone("Kuba", code); await H.wait_for_timeout(2200)
        O = await s.phone("Ola", code); await O.wait_for_timeout(2200)
        await H.click("#menuBtn"); await H.wait_for_timeout(250)
        for _ in range(N - 2): await H.click("text=+1 bot"); await H.wait_for_timeout(120)
        await H.click("#menuBtn"); await H.wait_for_timeout(400)
        await pick_game(H, "pm")
        await H.evaluate("(()=>{const S=window.__wmg.S(); S.cfg.pm.mix='klas'; S.cfg.pm.n=3; S.cfg.pm.rounds=2; S.cfg.pm.ver='auto'})()")
        await H.locator("button", has_text="Zacznij grę").first.tap()
        await wait_until(H, "window.__wmg.S().pm && window.__wmg.S().pm.phase === 'draw'", 30000, "draw")
        kuba = await eng(H, "S.roster.findIndex(p=>p.name==='Kuba')"); ola = await eng(H, "S.roster.findIndex(p=>p.name==='Ola')")
        # klucz rundy, przy którym Kuba ma numer 1 (jak na makiecie)
        key = await tv.evaluate(f"""(()=>{{for(let i=0;i<5000;i++){{const k='t'+i; const o=window.__wmg.pmAnon([...Array({N}).keys()].map(pi=>({{pi}})), k+':0:0'); if(o[0]==={kuba}) return [k,o];}} return null}})()""")
        K, ORD = key
        await H.evaluate(f"(()=>{{const z=window.__wmg.S().pm; z.key='{K}'; z.cats=['panstwo','miasto','rzecz']; z.L='S'; z.ans={{}}; window.__wmg.changed();}})()")
        await wait_until(H, "window.__wmg.S().pm.phase === 'write'", 30000, "write")
        await H.wait_for_timeout(900)
        src = MOCK if VAR == "mock" else LONG
        ans = {pi: src[n] for n, pi in enumerate(ORD)}
        for p, pi in ((H, kuba), (O, ola)):
            ins = p.locator(".pm-form input")
            await ins.nth(0).fill(ans[pi]); await ins.nth(1).fill("Sopot"); await ins.nth(2).fill("Szklanka")
            await p.wait_for_timeout(500)
        bots = [pi for pi in ORD if pi not in (kuba, ola)]
        await H.evaluate(f"(()=>{{const z=window.__wmg.S().pm; const a={json.dumps({str(k): v for k, v in ans.items()}, ensure_ascii=False)}; for(const pi of {json.dumps(bots)}) z.ans[pi]=[a[pi],'Sopot','Szklanka']; z.t=Math.min(z.t,900); window.__wmg.changed();}})()")
        await wait_until(H, "window.__wmg.S().pm.phase === 'review'", 30000, "review")
        await H.wait_for_timeout(7000)  # boty oddadzą swoje losowe głosy – nadpisujemy je niżej
        rows = await H.evaluate("window.__wmg.payload().g ? null : null")
        need = await eng(H, f"(()=>{{const live=[...Array(S.roster.length).keys()]; return Math.floor((S.roster.length-1)*0.5)+1}})()")
        want = {}  # liczba głosów na numer
        if VAR == "mock":
            want = {5: need, 6: 1, 7: 1, 8: need}
        voters = [pi for pi in ORD if pi != kuba]
        votes = {pi: [] for pi in voters}
        for num, cnt in want.items():
            if num > N: continue
            tgt = ORD[num - 1]; c = 0
            for v in voters:
                if c >= cnt: break
                if v != tgt: votes[v].append(tgt); c += 1
        await H.evaluate(f"(()=>{{const z=window.__wmg.S().pm; const V={json.dumps({str(k): v for k, v in votes.items()})}; for(const k in V) z.votes[k]={{r:V[k],s:-1}}; if({N}>=3){{z.ai=z.ai||{{}}; z.ai[0]={{}}; z.ai[0][{ORD[2]}]=['valid','']}} window.__wmg.changed();}})()")
        await H.wait_for_timeout(900)
        if VAR == "mock" and N >= 7:
            await H.locator(f".pmv-r[data-pi='{ORD[6]}'] .pmv-x").tap(); await H.wait_for_timeout(900)
        ver = await eng(H, "S.pm.ver[0].map(v=>v&&v.s+':'+v.r)")
        print("need", need, "ver", [ver[pi] for pi in ORD])
        if "dbg" in sys.argv:
            try: await tv.evaluate("document.fullscreenElement && document.exitFullscreen()")
            except Exception: pass
            await tv.wait_for_timeout(400)
            await tv.set_viewport_size({"width":1280,"height":720}); await tv.wait_for_timeout(600)
            print(" ## ".join(await tv.evaluate(open("dbg_chain.js").read())))
            await tv.screenshot(path="out/dbg_tv720.png")
            return
        res = {"phone": {}, "tv": {}}
        bad = 0
        for (w, hh) in PHONES:
            await H.set_viewport_size({"width": w, "height": hh}); await H.wait_for_timeout(450)
            iss = await H.evaluate(MEAS_PHONE); res["phone"][f"{w}x{hh}"] = iss; bad += len(iss)
            if SHOTS and (w, hh) == (390, 844): await H.screenshot(path=f"out/rev_{VAR}_{N}_phone.png")
            if SHOTS and (w, hh) == (320, 568): await H.screenshot(path=f"out/rev_{VAR}_{N}_phone320.png")
        try: await tv.evaluate("document.fullscreenElement && document.exitFullscreen()")
        except Exception: pass
        await tv.wait_for_timeout(500)
        for (w, hh) in TVS:
            await tv.set_viewport_size({"width": w, "height": hh}); await tv.wait_for_timeout(500)
            iss = await tv.evaluate(MEAS_TV)
            if iss:
                first = iss
                await tv.evaluate("dispatchEvent(new Event('resize'))"); await tv.wait_for_timeout(600)
                iss = await tv.evaluate(MEAS_TV)
                print("RECHECK", w, hh, first[:3], "->", iss[:3], "rebuilds", await tv.evaluate("window.__wmg.rebuilds()"))
            res["tv"][f"{w}x{hh}"] = iss; bad += len(iss)
            if SHOTS and (w, hh) == (1920, 1080): await tv.screenshot(path=f"out/rev_{VAR}_{N}_tv.png")
        # stan na telefonie i TV
        tvtxt = await tv.evaluate("[...document.querySelectorAll('.pmv-r')].map(r=>r.querySelector('.no').textContent+'|'+r.querySelector('.t').textContent+'|'+r.querySelector('.m').textContent+'|'+r.querySelector('.p').textContent+'|'+r.className.replace('pmv-r','').trim())")
        phtxt = await H.evaluate("[...document.querySelectorAll('.pmv-ph .pmv-r')].map(r=>{const b=r.querySelector('.pmv-x'); return r.querySelector('.no').textContent+'|'+r.querySelector('.t').textContent+'|'+r.querySelector('.m').textContent+'|'+r.querySelector('.p').textContent+'|'+r.className.replace('pmv-r','').trim()+'|'+(b? (b.hidden?'-':(b.getAttribute('aria-pressed')==='true'?'[X '+b.textContent+']':'(X '+b.textContent+')')) : 'own')})")
        print("TV:", json.dumps(tvtxt, ensure_ascii=False)); print("TEL:", json.dumps(phtxt, ensure_ascii=False))
        print("BUTTONS_ON_TV", await tv.evaluate("document.querySelectorAll('.pmv-tv button').length"))
        print("ISSUES", bad, json.dumps({k: {r: v for r, v in d.items() if v} for k, d in res.items()}, ensure_ascii=False)[:1500])
        if VAR == "mock" and N >= 7:
            tgt = next(pi for pi in (ORD[5], ORD[2], ORD[0]) if pi != ola)
            await O.locator(f".pmv-r[data-pi='{tgt}'] .pmv-x").tap(); await O.wait_for_timeout(900)
            check(await O.locator(f".pmv-r[data-pi='{tgt}'] .pmv-x").get_attribute("aria-pressed") == "true", "Ola: po głosie przycisk wypełniony")
            check(await H.locator(f".pmv-r[data-pi='{tgt}'] .pmv-x").get_attribute("aria-pressed") == "false", "Kuba widzi licznik, ale jego przycisk jest pusty")
            await O.reload(); await O.wait_for_timeout(800)
            if await O.locator("#pCode").count():
                await O.fill("#pCode", code); await O.fill("#pName", "Ola"); await O.click("button[type=submit]")
            await O.wait_for_timeout(3500)
            check(await O.locator(f".pmv-r[data-pi='{tgt}'] .pmv-x").get_attribute("aria-pressed") == "true", "po odświeżeniu głos Oli nadal zaznaczony")
        print("errs", s.errs)
asyncio.run(main())
