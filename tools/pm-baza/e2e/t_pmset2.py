import asyncio
from lib import *
from t_bots import pick_game
async def main():
    async with Sim() as s:
        tv, code = await s.tv()
        H = await s.phone("Kuba", code); await H.wait_for_timeout(3000)
        await H.click("#menuBtn"); await H.wait_for_timeout(250)
        for _ in range(3): await H.click("text=+1 bot"); await H.wait_for_timeout(150)
        await H.click("#menuBtn"); await H.wait_for_timeout(400)
        await pick_game(H, "pm")
        await H.locator("button", has_text="Własny").first.click(); await H.wait_for_timeout(400)
        for c in ["Pierwiastek chemiczny","Stolica","Waluta"]:
            await H.locator("button.pm-chip", has_text=c).first.click(); await H.wait_for_timeout(250)
        print("err1:", await H.evaluate("(document.querySelector('.pm-pick-err')||{}).textContent"))
        print("start:", await H.evaluate("[...document.querySelectorAll('button')].filter(b=>/Zacznij/.test(b.textContent)).map(b=>b.disabled+' '+b.textContent)"))
        for c in ["Miasto","Miasto w Polsce"]:
            await H.locator("button.pm-chip", has_text=c).first.click(); await H.wait_for_timeout(250)
        print("err2:", await H.evaluate("(document.querySelector('.pm-pick-err')||{}).textContent"))
        print("warn:", await H.evaluate("[...document.querySelectorAll('.pm-pick-warn')].map(x=>x.textContent)"))
        el = H.locator(".pm-pick-warn").first
        await el.scroll_into_view_if_needed(); await H.screenshot(path="out/pmset_warn.png")
asyncio.run(main())
