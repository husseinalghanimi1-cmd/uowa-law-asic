import asyncio
from playwright.async_api import async_playwright
import pathlib
U=(pathlib.Path(__file__).resolve().parent.parent/'index.html').as_uri()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1366,'height':900},reduced_motion='reduce')
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
        await pg.goto(U);await pg.wait_for_timeout(500)
        await pg.goto(U+'#p-stats');await pg.wait_for_timeout(500);await pg.screenshot(path='c_pstats.png')
        await pg.goto(U+'#p-top');await pg.wait_for_timeout(200);await pg.click('[data-browse]');await pg.wait_for_timeout(600)
        nav=await pg.inner_text('#snav');print('guest nav:',nav.replace('\n',' | '))
        await pg.screenshot(path='c_guest.png',full_page=True)
        # click a bar to filter
        await pg.click('#v-my .stx .ib');await pg.wait_for_timeout(300);print('facet:',await pg.inner_text('#v-my .fchip'))
        await pg.click('#v-my [data-per="30"]');await pg.wait_for_timeout(200)
        await pg.click('#v-my [data-clear]');await pg.wait_for_timeout(200)
        await pg.click('#v-my .hmc');await pg.wait_for_timeout(200);print('heat dlg:',(await pg.inner_text('#db'))[:40]);await pg.keyboard.press('Escape')
        await pg.goto(U+'#ratif');await pg.wait_for_timeout(300);await pg.click('[data-rt=rt1]');await pg.wait_for_timeout(200);print('guest ratif view-only:','العرض فقط' in await pg.inner_text('#db'));await pg.keyboard.press('Escape')
        await pg.goto(U+'#services');await pg.wait_for_timeout(200);print('guest services:',await pg.inner_text('#svcN'))
        await pg.click('#svcG .svc');await pg.wait_for_timeout(300);print('to login:',pg.url.endswith('#login'))
        # appearance
        await pg.click('#apBtn');await pg.click('#apUp');await pg.click('label:has(#apHc)');await pg.wait_for_timeout(200);await pg.screenshot(path='c_ap.png');await pg.click('#apR');await pg.click('#apX')
        # QA login
        await pg.goto(U+'#login');await pg.wait_for_timeout(200);await pg.click('[data-lt=in]');await pg.click('#qk button:has-text("ضمان الجودة")');await pg.wait_for_timeout(600)
        nav=await pg.inner_text('#snav');print('qa nav:',nav.replace('\n',' | '))
        await pg.screenshot(path='c_qa.png',full_page=True)
        print('errors',errs);await b.close()
asyncio.run(main())
