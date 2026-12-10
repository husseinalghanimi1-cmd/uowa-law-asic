import asyncio
from playwright.async_api import async_playwright
import pathlib
U=(pathlib.Path(__file__).resolve().parent.parent/'index.html').as_uri()
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1366,'height':900},reduced_motion='reduce')
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
        await pg.goto(U);await pg.wait_for_timeout(600);await pg.evaluate("window.print=()=>{}")
        await pg.goto(U+'#p-track');await pg.wait_for_timeout(400);await pg.screenshot(path='b_track.png')
        out=lambda: pg.evaluate("document.getElementById('logout').click()")
        code=lambda: pg.evaluate("JSON.parse(localStorage.getItem('uowa-sci-platform-v6')).outbox[0].subject.match(/\\d{6}/)[0]")
        async def otp():
            c=await code();ins=await pg.query_selector_all('#otp input')
            for i,ch in enumerate(c): await ins[i].fill(ch)
            await pg.click('#lVerify');await pg.wait_for_timeout(300)
        # internal tab rejects gmail
        await pg.goto(U+'#login');await pg.wait_for_timeout(200);await pg.fill('#lEmail','someone@gmail.com');await pg.click('#lSend');print('internal gmail:',(await pg.inner_text('#lErr'))[:60])
        # applicant tab with gmail -> new account
        await pg.click('[data-lt=ap]');await pg.fill('#aName','مختبر أهلي تجريبي');await pg.fill('#aEmail','lab.test@gmail.com');await pg.click('#aSend');await pg.wait_for_timeout(200);await otp()
        print('applicant role:',await pg.inner_text('#uRole'))
        await pg.goto(U+'#services/consult');await pg.wait_for_timeout(300);await pg.click('#fx');await pg.wait_for_timeout(100)
        await pg.screenshot(path='b_form.png',full_page=True)
        open('/tmp/x.pdf','wb').write(b'%PDF-1.4 test')
        for i in await pg.query_selector_all('#sf input[type=file][required]'): await i.set_input_files('/tmp/x.pdf')
        for c in await pg.query_selector_all('#sf input[type=checkbox]'): await c.check()
        await pg.click('#sf button.g');await pg.wait_for_timeout(300);await out()
        # internal sci login via OTP
        await pg.goto(U+'#login');await pg.wait_for_timeout(200);await pg.click('[data-lt=in]');await pg.fill('#lEmail','sci@uowa.edu.iq');await pg.click('#lSend');await pg.wait_for_timeout(200);await otp()
        print('sci bell',await pg.inner_text('#bellN'))
        await pg.goto(U+'#ratif');await pg.wait_for_timeout(300);await pg.screenshot(path='b_ratif.png',full_page=True)
        # complete rt3
        await pg.click('[data-rt=rt3]');await pg.wait_for_timeout(200)
        for _ in range(3):
            await pg.click('#db [data-ra=next]');await pg.wait_for_timeout(150)
        await pg.click('#evf') if False else None
        await pg.set_input_files('#evf','/tmp/x.pdf');await pg.fill('#evr','أمر جامعي رقم 1234');await pg.fill('#evd','2026-12-10');await pg.click('#evs');await pg.wait_for_timeout(300)
        n=len(await pg.query_selector_all('#db [data-rf]'))
        for i in range(n): await pg.check(f'#db [data-rf="{i}"]');await pg.wait_for_timeout(150)
        await pg.screenshot(path='b_dlg.png')
        await pg.click('#db [data-ra=done]');await pg.wait_for_timeout(300)
        # complete rt2 with URL
        await pg.keyboard.press('Escape');await pg.click('[data-rt=rt2]')
        for _ in range(3): await pg.click('#db [data-ra=next]');await pg.wait_for_timeout(120)
        await pg.check('#db input[name=evt][value=url]');await pg.fill('#evu','https://uowa.edu.iq/arabic/competencies');await pg.click('#evs');await pg.wait_for_timeout(200)
        n=len(await pg.query_selector_all('#db [data-rf]'))
        for i in range(n): await pg.check(f'#db [data-rf="{i}"]');await pg.wait_for_timeout(120)
        await pg.click('#db [data-ra=done]');await pg.wait_for_timeout(300);await pg.keyboard.press('Escape')
        await pg.goto(U+'#ratif');await pg.wait_for_timeout(300);await pg.screenshot(path='b_ratif2.png')
        await pg.goto(U+'#p-track');await pg.wait_for_timeout(400);t=await pg.inner_text('#trG');print('6-8-9 full:', 'مطابق كلي' in t)
        await pg.screenshot(path='b_track2.png',full_page=False)
        await pg.goto(U+'#p-policies');t=await pg.inner_text('#pPol');print('policy published count', t.count('منشور'))
        await out()
        await pg.set_viewport_size({'width':390,'height':820});await pg.goto(U+'#login');await pg.wait_for_timeout(300);await pg.screenshot(path='b_login_m.png')
        print('errors',errs);await b.close()
asyncio.run(main())
