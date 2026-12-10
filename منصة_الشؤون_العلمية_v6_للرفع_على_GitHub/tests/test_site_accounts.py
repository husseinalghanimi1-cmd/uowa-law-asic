import asyncio
from playwright.async_api import async_playwright
import pathlib
U=(pathlib.Path(__file__).resolve().parent.parent/'index.html').as_uri()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1366,'height':860},reduced_motion='reduce')
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
        await pg.goto(U);await pg.wait_for_timeout(800);await pg.screenshot(path='d_home.png')
        await pg.click('#slN');await pg.wait_for_timeout(300);print('slide2:',await pg.inner_text('#slT'))
        await pg.screenshot(path='d_full.png',full_page=True)
        print('plats',len(await pg.query_selector_all('#pPlat .plat')),'news',len(await pg.query_selector_all('#pSNews .sn')),'guides',len(await pg.query_selector_all('#pGuides details')))
        await pg.click('#pGal button');await pg.wait_for_timeout(200);print('lightbox',await pg.is_visible('#lb.on'));await pg.click('#lbX')
        await pg.goto(U+'#registers') ;await pg.wait_for_timeout(200)
        # admin QA
        await pg.goto(U+'#login');await pg.wait_for_timeout(200);await pg.click('#qk button:has-text("ضمان الجودة")');await pg.wait_for_timeout(500)
        await pg.goto(U+'#users');await pg.wait_for_timeout(300);await pg.screenshot(path='d_dist.png',full_page=True)
        await pg.click('[data-addrole=college]');await pg.wait_for_timeout(200)
        await pg.fill('#df [name=name]','م.د. اختبار عميد');await pg.fill('#df [name=email]','t.dean@uowa.edu.iq');await pg.select_option('#df [name=college]','كلية الهندسة')
        await pg.click('label:has([name=x_evidence])');await pg.click('#df button.g');await pg.wait_for_timeout(200)
        await pg.click('#usrTabs [data-t=bulk]');await pg.click('#bkEx');await pg.wait_for_timeout(200);await pg.screenshot(path='d_bulk.png');await pg.click('#bkC');await pg.wait_for_timeout(200)
        n=await pg.evaluate("JSON.parse(localStorage.getItem('uowa-sci-platform-v6')).users.length");print('users now',n)
        ex=await pg.evaluate("JSON.parse(localStorage.getItem('uowa-sci-platform-v6')).users.find(u=>u.email=='t.dean@uowa.edu.iq').extra");print('extra',ex)
        print('errors',errs);await b.close()
asyncio.run(main())
