import asyncio
from lib import *
async def pick_game(H, gid):
    for _ in range(14):
        g = await H.evaluate("(document.querySelector('#phoneFan')||document.querySelector('.fan')||{dataset:{}}).dataset.g")
        if g == gid: break
        await H.keyboard.press("ArrowRight"); await H.wait_for_timeout(220)
    await H.click("#pickGo"); await H.wait_for_timeout(700)
async def main():
    async with Sim() as s:
        tv, code = await s.tv()
        H = await s.phone("Kuba", code); await H.wait_for_timeout(3500)
        await H.click("#menuBtn"); await H.wait_for_timeout(250)
        for _ in range(6): await H.click("text=+1 bot"); await H.wait_for_timeout(150)
        await H.click("#menuBtn"); await H.wait_for_timeout(400)
        await pick_game(H, "quiz"); await H.locator("button", has_text="Każdy na siebie").first.click()
        await H.locator("button", has_text="Zacznij grę").first.tap()
        await wait_until(H, "window.__wmg.S().quiz.phase === 'reveal'", 60000, "reveal")
        await tv.wait_for_timeout(1200); await tv.screenshot(path="out/bots_rv.png")
asyncio.run(main())
