import asyncio, sys, json
from lib import *
from t_bots import pick_game
DOWN = len(sys.argv) > 1 and sys.argv[1] == "down"
async def main():
    async with Sim() as s:
        conf = json.load(open("site/pm/panstwa-miasta.json", encoding="utf-8"))
        conf["weryfikacja_ai"]["adres"] = "https://ai.test/ocena"
        async def fconf(r): await r.fulfill(status=200, content_type="application/json", body=json.dumps(conf))
        got = []
        async def fai(r):
            if DOWN: await r.abort(); return
            body = json.loads(r.request.post_data or "{}"); got.append(body)
            await r.fulfill(status=200, content_type="application/json", headers={"Access-Control-Allow-Origin": "*"}, body=json.dumps({"wyniki": [{"id": x["id"], "status": "valid", "reason": "ok"} for x in body.get("pozycje", [])]}))
        await s.ctx.route("**/pm/panstwa-miasta.json*", fconf)
        await s.ctx.route("https://ai.test/**", fai)
        tv, code = await s.tv()
        H = await s.phone("Kuba", code); await H.wait_for_timeout(2500)
        await H.click("#menuBtn"); await H.wait_for_timeout(250)
        for _ in range(3): await H.click("text=+1 bot"); await H.wait_for_timeout(150)
        await H.click("#menuBtn"); await H.wait_for_timeout(400)
        await pick_game(H, "pm")
        await H.locator("button", has_text="Z AI").first.click(); await H.wait_for_timeout(300)
        hint = await H.evaluate("[...document.querySelectorAll('.hint')].map(x=>x.textContent).find(t=>/AI/.test(t))")
        check(hint and "nie jest skonfigurowane" not in hint, f"opis AI: {hint}")
        await H.locator("button", has_text="Zacznij grę").first.tap()
        await wait_until(H, "window.__wmg.S().pm && window.__wmg.S().pm.phase === 'write'", 30000, "write")
        L = await eng(H, "S.pm.L")
        ins = H.locator(".pm-form input")
        for i in range(await ins.count()): await ins.nth(i).fill(L + "ombelix")
        await H.wait_for_timeout(600)
        await H.evaluate("(()=>{var z=window.__wmg.S().pm; z.t=Math.min(z.t,1200)})()")
        await wait_until(H, "window.__wmg.S().pm.phase === 'review'", 30000, "review")
        await H.wait_for_timeout(2500)
        if DOWN:
            check(not got, "AI niedostępne – brak odpowiedzi serwera")
            check(await eng(H, "S.pm.phase") == "review", "gra działa dalej bez AI")
        else:
            check(len(got) == 1 and len(got[0]["pozycje"]) >= 1, f"jedno zbiorcze zapytanie do AI ({len(got)} zapytań, {len(got[0]['pozycje']) if got else 0} pozycji)")
            check(all(set(x.keys()) == {"id","kategoria","zasady","litera","odpowiedz"} for x in got[0]["pozycje"]), "do AI idzie tylko kategoria, zasady, litera i odpowiedź")
            lab = await tv.evaluate("[...document.querySelectorAll('.vb')].map(x=>x.textContent).join(' | ')")
            check("AI: pasuje" in lab, f"etykieta AI na TV: {lab[:120]}")
            await tv.screenshot(path="out/pmai_tv.png")
        print("errs", s.errs)
asyncio.run(main())
