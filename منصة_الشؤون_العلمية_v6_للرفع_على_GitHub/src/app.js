(()=>{
const SEED=__DATA__;
SEED.LOGO=SEED.L2;document.querySelectorAll('[data-lg]').forEach(i=>i.src=SEED[i.dataset.lg]);
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='uowa-sci-platform-v6';
const ROLES={guest:'زائر (عرض عام)',researcher:'تدريسي / باحث',external:'جهة مستفيدة خارجية',dept:'رئيس القسم العلمي',college:'عميد الكلية / معاون العميد العلمي',ethics:'لجنة أخلاقيات البحث العلمي',priority:'لجنة أولوية البحوث',sci:'قسم الشؤون العلمية',asst:'مساعد رئيس الجامعة للشؤون العلمية',pres:'رئيس الجامعة',qa:'قسم ضمان الجودة والأداء الجامعي (إدارة المنصة)',admin:'مدير النظام (مركز الحاسبة)'};
const PERMS={submit:'تقديم الطلبات الإلكترونية',approve:'اعتماد الطلبات في مسارها',registers:'عرض السجلات البحثية',dash_all:'المؤشرات العامة ولوحات الجامعة',evidence:'طباعة ملفات أدلة الاعتماد',content:'إدارة المحتوى والموقع العام',users:'إنشاء الحسابات وإسناد الصلاحيات',workflow:'تعديل مسارات الموافقة وقوالب البريد',export:'التصدير وسجل التدقيق والنسخ الاحتياطي',ratify:'متابعة المصادقات وتأكيد المطابقة الكلية'};
const STL={ok:'مطابق كلي',w:'مطابق جزئي',r:'غير مطابق'};const UOWA=e=>/@uowa\.edu\.iq$/i.test(e);
const SCOPED=['dept','college'];
let S;
function fresh(){return JSON.parse(JSON.stringify(SEED.init))}
function load(){try{const r=localStorage.getItem(KEY);if(r){S=JSON.parse(r);return}}catch(e){}S=fresh()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
load();
const now=()=>new Date().toISOString();const fd=d=>{const x=new Date(d);return x.toLocaleDateString('en-GB')+' '+x.toTimeString().slice(0,5)};const fdd=d=>new Date(d).toLocaleDateString('en-GB');
const days=(a,b)=>Math.max(0,(new Date(b||Date.now())-new Date(a))/864e5);
const ago=d=>{const m=(Date.now()-new Date(d))/6e4;return m<1?'الآن':m<60?`قبل ${Math.round(m)} دقيقة`:m<1440?`قبل ${Math.round(m/60)} ساعة`:`قبل ${Math.round(m/1440)} يوم`};
const uid=()=>Math.random().toString(36).slice(2,9);
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),2800)}
const svc=id=>S.services.find(s=>s.id===id);
const user=id=>S.users.find(u=>u.id===id);
const GUEST={id:'guest',name:'زائر',email:'',role:'guest',college:'',prefs:{},active:true};let guest=false;try{guest=sessionStorage.getItem('guest')==='1'}catch(e){}
const me=()=>S.session?user(S.session):(guest?GUEST:null);const isGuest=()=>!S.session&&guest;
const role=()=>me()?.role;
const has=p=>!!me()&&((S.perms[role()]||[]).includes(p)||(me().extra||[]).includes(p));
function audit(act,ref){S.audit.unshift({at:now(),role:role()||'—',who:me()?.name||'—',act,ref});if(S.audit.length>800)S.audit.length=800}
const ic=n=>`<svg class="ic"><use href="#i-${n}"/></svg>`;
// ---------- notifications & mail ----------
function fill(t,v){return t.replace(/\{(\w+)\}/g,(m,k)=>v[k]??'')}
function mail(to,key,v){const T=S.tpl[key];if(!T)return;const m={id:uid(),to,subject:fill(T.s,v),body:fill(T.b,v),at:now(),key};S.outbox.unshift(m);if(S.outbox.length>500)S.outbox.length=500;return m}
function notify(users,key,v,link){users.forEach(u=>{if(!u)return;const T=S.tpl[key];const vv=Object.assign({name:u.name},v);
if(u.prefs.inapp!==false)S.notifs.unshift({id:uid(),uid:u.id,t:fill(T.s,vv),body:fill(T.n||T.s,vv),at:now(),read:false,link:link||''});
if(u.prefs.email!==false)mail(u.email,key,vv)})}
function approvers(r,stage){const ro=svc(r.svc).stages[stage];return S.users.filter(u=>u.active&&u.role===ro&&(!SCOPED.includes(ro)||u.college===r.college))}
const requester=r=>user(r.byUser);
// ---------- ROUTING / SHELL ----------
const NAV=[
 {h:'my',t:'لوحتي',i:'dash',ok:()=>true},
 {g:'الخدمات',ok:()=>has('submit')||has('approve')||isGuest()},{h:'services',t:'الخدمات الإلكترونية',i:'plus',ok:()=>has('submit')||isGuest()},{h:'mine',t:'طلباتي',i:'file',ok:()=>has('submit')},{h:'inbox',t:'صندوق الموافقات',i:'check',ok:()=>has('approve'),n:()=>inboxList().length},
 {g:'المتابعة'},{h:'dash',t:'المؤشرات العامة',i:'chart',ok:()=>has('dash_all')},{h:'registers',t:'السجلات البحثية',i:'db',ok:()=>has('registers')},{h:'ratif',t:'متابعة المصادقات',i:'shield',ok:()=>has('ratify')||has('dash_all'),n:()=>has('ratify')?S.ratif.filter(x=>!x.done&&x.ev).length:0},{h:'experts',t:'دليل الخبرات والخدمات',i:'book',ok:()=>true},{h:'policies',t:'السياسات والأدلة',i:'file',ok:()=>true},
 {g:'الإدارة',ok:()=>has('content')||has('users')||has('workflow')||has('export')},{h:'cms',t:'إدارة المحتوى',i:'edit',ok:()=>has('content')},{h:'users',t:'المستخدمون والصلاحيات',i:'users',ok:()=>has('users')},{h:'admin',t:'الإعدادات والمسارات',i:'cog',ok:()=>has('workflow')||has('export')},
 {g:'الحساب',ok:()=>!isGuest()},{h:'notifs',t:'الإشعارات والبريد',i:'mail',ok:()=>!isGuest(),n:()=>myNotifs().filter(n=>!n.read).length},{h:'profile',t:'حسابي',i:'cog',ok:()=>!isGuest(),hide:true}];
const canView=h=>{const n=NAV.find(x=>x.h===h);return n&&n.ok()};
function route(){const h=location.hash.slice(1);const parts=h.split('/');
if(!me()||(isGuest()&&h==='login')){if(h==='login'){show('login')}else{show('portal');if(h.startsWith('p-'))setTimeout(()=>document.getElementById(h)?.scrollIntoView(),10)}return}
if(h==='portal'||h.startsWith('p-')){show('portal');if(h.startsWith('p-'))setTimeout(()=>document.getElementById(h)?.scrollIntoView(),10);return}
show('app');let v=parts[0];if(!canView(v))v='my';
$$('.view').forEach(x=>x.classList.toggle('on',x.id==='v-'+v));$$('#snav a').forEach(a=>a.getAttribute('href')==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
closeSide();if(v==='services'&&parts[1])openForm(parts[1],parts[2]);else if(v==='services')$('#formWrap').innerHTML='';
$('#content').scrollTop=0;window.scrollTo(0,0)}
function show(w){$('#portal').hidden=w!=='portal';$('#login').hidden=w!=='login';$('#app').hidden=w!=='app';
$('#goLogin').innerHTML=me()&&!isGuest()?ic('dash')+'العودة إلى المنصة':ic('out')+'تسجيل الدخول'}
addEventListener('hashchange',route);
document.addEventListener('click',e=>{if(e.target.closest('[data-browse]')){guest=true;try{sessionStorage.setItem('guest','1')}catch(_){}location.hash='my';render()}});
$('#gLogin').onclick=()=>{location.hash='login'};
$('#goLogin').onclick=()=>location.hash=me()?'my':'login';document.addEventListener('click',e=>{if(e.target.closest('[data-go-login]'))location.hash=me()?'services':'login'});
function renderNav(){$('#snav').innerHTML=NAV.filter(n=>!n.hide).map(n=>{if(n.g)return (n.ok?n.ok():true)?`<div class="grp">${n.g}</div>`:'';if(!n.ok())return '';const c=n.n?n.n():0;return `<a href="#${n.h}">${ic(n.i)}<span>${n.t}</span>${c?`<span class="n">${c}</span>`:''}</a>`}).join('')}
function closeSide(){$('#side').classList.remove('on');$('#scrim').classList.remove('on')}
$('#burger').onclick=()=>{$('#side').classList.add('on');$('#scrim').classList.add('on')};$('#scrim').onclick=closeSide;
// menus
function toggle(el,on){el.classList.toggle('on',on)}
$('#user').onclick=e=>{if(e.target.closest('.menu a,.menu button'))return;toggle($('#umenu'),!$('#umenu').classList.contains('on'));toggle($('#np'),false)};
$('#user').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#user').click()}};
$('#bell').onclick=e=>{e.stopPropagation();toggle($('#np'),!$('#np').classList.contains('on'));toggle($('#umenu'),false);renderBell()};
document.addEventListener('click',e=>{if(!e.target.closest('#user'))toggle($('#umenu'),false);if(!e.target.closest('#np,#bell'))toggle($('#np'),false);if(!e.target.closest('.srch'))$('#sres').classList.remove('on')});
addEventListener('keydown',e=>{if(e.key==='Escape'){toggle($('#umenu'),false);toggle($('#np'),false);closeDlg();closeSide()}});
$('#logout').onclick=()=>{audit('تسجيل خروج','');S.session=null;save();location.hash='p-top';render();toast('تم تسجيل الخروج')};
$('#toPortal').onclick=()=>toggle($('#umenu'),false);
const myNotifs=()=>S.notifs.filter(n=>n.uid===S.session);
function renderBell(){const L=myNotifs().slice(0,8);$('#nl').innerHTML=L.length?L.map(n=>`<a class="ni ${n.read?'r':'u'}" href="${n.link?'#'+n.link:'#notifs'}" data-nid="${n.id}"><span class="d"></span><span><b>${esc(n.t)}</b><p>${esc(n.body)}</p><span class="note">${ago(n.at)}</span></span></a>`).join(''):'<div class="empty" style="margin:12px">لا إشعارات.</div>'}
document.addEventListener('click',e=>{const a=e.target.closest('[data-nid]');if(!a)return;const n=S.notifs.find(x=>x.id===a.dataset.nid);if(n){n.read=true;save();toggle($('#np'),false);setTimeout(()=>{renderTop();const m=n.link.match(/^req\/(.+)/);if(m){location.hash='inbox';openReq(m[1])}},10)}});
$('#readAll').onclick=()=>{myNotifs().forEach(n=>n.read=true);save();renderTop();renderBell()};
// global search
$('#gq').oninput=()=>{const q=$('#gq').value.trim();const R=$('#sres');if(q.length<2){R.classList.remove('on');return}
const out=[];S.requests.filter(r=>canSeeReq(r)&&(r.no+r.by+svc(r.svc).t+(r.data.title||'')).includes(q)).slice(0,5).forEach(r=>out.push(`<a href="#" data-sr="r:${r.id}">${ic('file')} ${esc(r.no)} — ${esc(svc(r.svc).t)} · ${esc(r.by)}</a>`));
S.services.filter(s=>s.on&&(s.t+s.ind.join(' ')).includes(q)).slice(0,4).forEach(s=>out.push(`<a href="#services/${s.id}">${ic('plus')} خدمة: ${esc(s.t)}</a>`));
S.experts.filter(x=>(x.n+x.s+x.v).includes(q)).slice(0,4).forEach(x=>out.push(`<a href="#experts">${ic('book')} خبير: ${esc(x.n)} — ${esc(x.s)}</a>`));
if(has('users'))S.users.filter(u=>(u.name+u.email).includes(q)).slice(0,3).forEach(u=>out.push(`<a href="#users">${ic('users')} مستخدم: ${esc(u.name)}</a>`));
R.innerHTML=out.join('')||'<div class="empty" style="margin:8px">لا نتائج</div>';R.classList.add('on')};
document.addEventListener('click',e=>{const a=e.target.closest('[data-sr]');if(!a)return;e.preventDefault();$('#sres').classList.remove('on');openReq(a.dataset.sr.slice(2))});
// ---------- LOGIN ----------
$('#otp').innerHTML=Array.from({length:6},(_,i)=>`<input inputmode="numeric" maxlength="1" aria-label="الرقم ${i+1}">`).join('');
$$('#otp input').forEach((x,i,a)=>{x.oninput=()=>{x.value=x.value.replace(/\D/g,'');if(x.value&&a[i+1])a[i+1].focus()};x.onkeydown=e=>{if(e.key==='Backspace'&&!x.value&&a[i-1])a[i-1].focus()};x.onpaste=e=>{const t=(e.clipboardData.getData('text')||'').replace(/\D/g,'').slice(0,6);if(t.length===6){e.preventDefault();a.forEach((y,j)=>y.value=t[j]);$('#lVerify').focus()}}});
let pend=null;
let lt='in';
function drawQK(){$('#qk').innerHTML=S.users.filter(u=>u.demoLogin&&(lt==='in'?u.role!=='external':u.role==='external')).map(u=>`<button data-ql="${u.id}">${esc(ROLES[u.role]+(SCOPED.includes(u.role)?" – "+u.college:""))}</button>`).join('')}
$$('.ltabs [data-lt]').forEach(b=>b.onclick=()=>{lt=b.dataset.lt;$$('.ltabs [data-lt]').forEach(x=>x.setAttribute('aria-selected',x===b));$('#lpIn').hidden=lt!=='in';$('#lpAp').hidden=lt!=='ap';$('#lErr').textContent='';drawQK()});drawQK();
$('#qk').onclick=e=>{const b=e.target.closest('[data-ql]');if(!b)return;login(user(b.dataset.ql),'دخول عرض سريع')};
$('#lBack').onclick=()=>location.hash='p-top';
const validEmail=x=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
function sendOTP(em,u,nw){const code=String(Math.floor(100000+Math.random()*900000));pend={em,code,u,nw,at:Date.now()};
const m=mail(em,'otp',{name:u?.name||nw?.name||'',code});save();
$('#lTo').textContent=em;$('#lMail').innerHTML=`<div class="mh">${ic('mail')} صندوق البريد (عرض تجريبي) · إلى: <span dir="ltr">${esc(em)}</span><br><b>${esc(m.subject)}</b></div><div class="mb2">${esc(m.body)}</div>`;
$('#lStep1').hidden=true;$('#lStep2').hidden=false;$$('#otp input').forEach(x=>x.value='');$('#otp input').focus()}
$('#lSend').onclick=()=>{const em=$('#lEmail').value.trim().toLowerCase();const er=$('#lErr');er.textContent='';
if(!validEmail(em)){er.textContent='اكتب بريداً إلكترونياً صحيحاً.';return}
if(!UOWA(em)){er.textContent='الدخول للإدارة الداخلية حصراً ببريد جامعة وارث الأنبياء (@uowa.edu.iq). لتقديم طلب بصفتك فرداً أو جهة استخدم تبويب «تقديم الطلبات».';return}
const u=S.users.find(x=>x.email.toLowerCase()===em);
if(!u||u.role==='external'){er.textContent='لا يوجد حساب داخلي بهذا البريد. يُنشئ مدير النظام حسابات منتسبي الجامعة ويُرسل الدعوة بالبريد.';return}
if(!u.active){er.textContent='هذا الحساب موقوف. تواصل مع مدير النظام.';return}sendOTP(em,u)};
$('#aSend').onclick=()=>{const em=$('#aEmail').value.trim().toLowerCase(),nm=$('#aName').value.trim();const er=$('#lErr');er.textContent='';
if(!validEmail(em)){er.textContent='اكتب بريداً إلكترونياً صحيحاً.';return}
if(UOWA(em)){er.textContent='بريد الجامعة يُستخدم في تبويب «الإدارة الداخلية للجامعة»؛ التدريسيون يقدّمون طلباتهم من هناك.';return}
const u=S.users.find(x=>x.email.toLowerCase()===em);if(u&&!u.active){er.textContent='هذا الحساب موقوف.';return}
if(!u&&!nm){er.textContent='اكتب الاسم أو اسم الجهة لإنشاء حساب التقديم.';$('#aName').focus();return}sendOTP(em,u,u?null:{name:nm,type:$('#aType').value})};
$('#lRe').onclick=()=>{$('#lStep1').hidden=false;$('#lStep2').hidden=true};
$('#lVerify').onclick=()=>{const c=$$('#otp input').map(x=>x.value).join('');if(!pend||c!==pend.code){toast('الرمز غير صحيح');return}if(Date.now()-pend.at>10*6e4){toast('انتهت صلاحية الرمز، أعد الإرسال');return}
let u=pend.u;if(!u){u={id:'u'+uid(),name:pend.nw.name,org:pend.nw.type,email:pend.em,role:'external',college:'',active:true,created:now(),prefs:{inapp:true,email:true}};S.users.push(u);audit('تسجيل مقدم طلب جديد ('+u.org+')',pend.em)}
login(u,'دخول برمز تحقق')};
$('#gSSO').onclick=()=>{const em=$('#lEmail').value.trim().toLowerCase();const u=S.users.find(x=>x.email.toLowerCase()===em&&x.active&&x.role!=='external');
if(u&&UOWA(em))login(u,'دخول عبر Google Workspace');else toast('اكتب بريدك الجامعي أولاً. الربط الفعلي مع Google Workspace يتم على خادم الجامعة.')};
function login(u,how){guest=false;try{sessionStorage.removeItem('guest')}catch(e){}if(u.role!=='external'&&!UOWA(u.email)){toast('الحسابات الداخلية حصراً ببريد الجامعة');return}S.session=u.id;u.last=now();audit(how,u.email);save();pend=null;$('#lStep1').hidden=false;$('#lStep2').hidden=true;$('#lEmail').value='';
const intent=sessionStorage.getItem('intent');sessionStorage.removeItem('intent');location.hash=intent||'my';render();toast('مرحباً، '+u.name)}
// ---------- PORTAL ----------
function kpiSet(){const R=S.requests;return{tot:R.length,rev:R.filter(r=>r.status==='review').length,ok:R.filter(r=>r.status==='approved').length,svc:S.services.filter(s=>s.on).length,
avg:(()=>{const a=R.filter(r=>r.status==='approved');return a.length?(a.reduce((s,r)=>s+days(r.created,r.done||lastAt(r)),0)/a.length).toFixed(1):'—'})(),late:R.filter(isLate).length}}
const lastAt=r=>r.hist[r.hist.length-1].at;
const isLate=r=>r.status==='review'&&days(lastAt(r))>(svc(r.svc).sla[r.stage]||5);
function svcCard(s){const c=['var(--gd)','var(--rd)','var(--bl)','var(--nv)'][S.services.indexOf(s)%4];
return `<article class="card svc" tabindex="0" data-s="${s.id}"><div style="display:flex;gap:10px;align-items:center"><div class="si" style="background:${c}">${esc(s.ic)}</div><h3>${esc(s.t)}</h3></div>
<div class="m">${esc(s.d)}</div><div class="flow"><span>${s.who.map(w=>ROLES[w]).join(' / ')}</span>${s.stages.map(x=>`<i>←</i><span>${ROLES[x]}</span>`).join('')}</div>
<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-top:auto"><span class="tag">المؤشر ${esc(s.ind.join(' · '))}</span><span class="note">حتى ${s.sla.reduce((a,b)=>a+b,0)} يوم عمل</span></div></article>`}
function expertCard(x,i){return `<article class="card"><h3>${esc(x.n)}</h3><div class="m">${esc(x.t)} · ${esc(x.c)}</div><div class="m">${esc(x.s)}</div><div style="border-top:1px dashed var(--ln);padding-top:6px;font-size:14px">${esc(x.v)}</div><button class="btn s" style="margin-top:auto;align-self:flex-start" data-ask="${esc(x.n)}">اطلب خدمة من هذا الخبير</button></article>`}
function polCard(p){return `<article class="card"><span class="tag">${esc(p.k)} · ${esc(p.i)}</span><h3>${esc(p.t)}</h3><span class="st ${p.st==='منشور'?'ok':'w'}" style="align-self:flex-start">${esc(p.st)}</span>${p.u?`<a href="${esc(p.u)}" target="_blank" rel="noopener">فتح الوثيقة</a>`:''}${p.file?`<span class="note">الملف الموقع: ${esc(p.file)}</span>`:''}</article>`}
const COLS=()=>[...new Set(S.experts.map(x=>x.c.split(' / ')[0]))];
function renderPortal(){const C=S.content,k=kpiSet();$('#hS').textContent=C.hero.s;
$('#hK').innerHTML=[[k.svc,'خدمة إلكترونية','var(--gd)'],[S.experts.filter(x=>x.pub!==false).length,'خبيراً في الدليل','var(--rd)'],[k.ok,'طلباً معتمداً','var(--bl)'],[S.policies.filter(p=>p.st==='منشور').length+'/'+S.policies.length,'سياسة ودليل منشور','var(--nv)']].map(([v,l,c])=>`<div class="hcard" style="background:${c}"><b>${v}</b><span>${l}</span></div>`).join('');
$('#pSvc').innerHTML=S.services.filter(s=>s.on).map(svcCard).join('');
const ec=$('#pEc'),cv=ec.value;ec.innerHTML='<option value="">كل الكليات</option>'+COLS().map(c=>`<option>${esc(c)}</option>`).join('');ec.value=cv;renderPEx();
const N=S.content.news.filter(n=>n.st==='منشور').sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)||b.date.localeCompare(a.date));
$('#pNews').innerHTML=N.map(n=>`<article class="ncard"><div class="top"></div><div class="bd"><div class="acts"><span class="tag">${esc(n.tag)}</span>${n.pin?'<span class="st w">مثبّت</span>':''}<span class="note">${esc(n.date)}</span></div><h3>${esc(n.t)}</h3><p>${esc(n.b)}</p></div></article>`).join('')||'<div class="empty">لا أخبار منشورة.</div>';
$('#pPol').innerHTML=S.policies.map(polCard).join('');
$('#pFaq').innerHTML=S.content.faq.map(f=>`<details><summary>${esc(f.q)}</summary><p style="margin:8px 0 0">${esc(f.a)}</p></details>`).join('');
$('#pC').innerHTML=`<span dir="ltr">${esc(C.contact.mail)}</span><br>الخط الساخن ${esc(C.contact.tel)}`}
let exAll=false;function renderPEx(){const q=$('#pEq').value.trim(),c=$('#pEc').value;const L=S.experts.filter(x=>x.pub!==false&&(!c||x.c.startsWith(c))&&(!q||(x.n+x.s+x.v+x.c).includes(q)));const cut=!exAll&&!q&&!c&&L.length>8;$('#pExN').textContent=L.length+' خبيراً';$('#pEx').innerHTML=(cut?L.slice(0,8):L).map(expertCard).join('')||'<div class="empty">لا نتائج.</div>';$('#pExMore').hidden=!cut;$('#pExMore').textContent='عرض كل الخبراء ('+L.length+')'}
$('#pExMore').onclick=()=>{exAll=true;renderPEx()};
$('#pEq').oninput=renderPEx;$('#pEc').onchange=renderPEx;
document.addEventListener('click',e=>{const b=e.target.closest('[data-ask]');if(!b)return;const intent='services/consult?e='+encodeURIComponent(b.dataset.ask);
if(!me()){sessionStorage.setItem('intent','services/consult');sessionStorage.setItem('askExpert',b.dataset.ask);location.hash='login';toast('سجّل الدخول ببريد جهتك لتقديم الطلب');return}
if(!svc('consult').who.includes(role())){toast('هذه الخدمة تقدمها الجهات المستفيدة الخارجية');return}sessionStorage.setItem('askExpert',b.dataset.ask);location.hash='services/consult'});
document.addEventListener('click',e=>{const c=e.target.closest('.svc');if(!c)return;if(!me()){sessionStorage.setItem('intent','services/'+c.dataset.s);location.hash='login';return}location.hash='services/'+c.dataset.s});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.classList?.contains('svc'))e.target.click()});
// ---------- SERVICES & FORMS ----------
function renderServices(){const q=$('#sq').value.trim();const L=S.services.filter(s=>s.on&&(s.who.includes(role())||isGuest())&&(!q||(s.t+s.d+s.ind.join(' ')).includes(q)));
$('#svcN').textContent=L.length+' خدمة متاحة لك';$('#svcG').innerHTML=L.length?L.map(svcCard).join(''):'<div class="empty">لا توجد خدمات متاحة لصفتك.</div>'}
$('#sq').oninput=renderServices;
function fieldHTML(f,v){const rq=f.r?'required':'',val=esc(v??'');const lab=`<span class="${f.r?'req':''}">${esc(f.l)}</span>`;
if(f.ty==='sel')return `<label>${lab}<select name="${f.n}" ${rq}>${f.o.map(o=>`<option ${o===v?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`;
if(f.ty==='ta')return `<label class="full">${lab}<textarea name="${f.n}" ${rq}>${val}</textarea></label>`;
if(f.ty==='chk')return `<label class="chk full"><input type="checkbox" name="${f.n}" ${rq} ${v?'checked':''}> ${esc(f.l)}</label>`;
return `<label>${lab}<input name="${f.n}" type="${f.ty||'text'}" ${rq} value="${val}"></label>`}
function openForm(id,rid){if(isGuest()){sessionStorage.setItem('intent','services/'+id);location.hash='login';toast('سجّل الدخول لتقديم الطلب');return}const s=svc(id);if(!s||!s.who.includes(role())){$('#formWrap').innerHTML='';return}
const r=rid?S.requests.find(x=>x.id===rid):null;const v=r?r.data:{};const u=me();
if(!r&&id==='consult'){const ex=sessionStorage.getItem('askExpert');if(ex){v.expert=ex;sessionStorage.removeItem('askExpert')}}
const fs=s.f.map(f=>fieldHTML(f,v[f.n]));let rows='';for(let i=0;i<fs.length;i++){if(/class="(full|chk full)"/.test(fs[i])||!fs[i+1]||/class="(full|chk full)"/.test(fs[i+1]))rows+=fs[i];else{rows+=`<div class="row2">${fs[i]}${fs[i+1]}</div>`;i++}}
const internal=role()!=='external';
$('#formWrap').innerHTML=`<div class="panel"><div class="vh" style="margin-bottom:8px"><h2 style="font-size:21px">${esc(s.t)}</h2><span class="tag">المؤشر ${esc(s.ind.join(' · '))}</span></div>
${r?`<div class="alert i">تعديل الطلب ${esc(r.no)} المعاد بملاحظة: «${esc(r.hist.filter(h=>h.act==='إعادة للتعديل').pop()?.note||'')}»</div>`:''}
<div class="flow" style="margin-bottom:12px"><b style="font-size:13px">مسار الموافقة:</b>${s.stages.map((x,i)=>`${i?'<i>←</i>':''}<span>${ROLES[x]} (${s.sla[i]} يوم)</span>`).join('')}</div>
<div class="mech"><b>آلية الطلب والتفعيل</b><ol><li>املأ النموذج وارفع المستندات${s.ex?'، أو ابدأ بـ«املأ بمثال مقترح» ثم عدّل':''}.</li>${s.stages.map((x,i)=>`<li>${ROLES[x]}: ${i===s.stages.length-1?'الاعتماد النهائي':'التدقيق والإحالة'} خلال ${s.sla[i]} يوم عمل، ويصلك إشعار بالبريد.</li>`).join('')}<li>التفعيل: يصدر كتاب موافقة إلكتروني برمز تحقق، ويُضاف الطلب إلى «${esc(s.regT||'السجلات')}» ويُحتسب في المؤشر ${esc(s.ind.join(' · '))}.</li></ol>${s.ex&&!r?`<button type="button" class="btn s g mt" id="fx">${ic('edit')}املأ بمثال مقترح</button>`:''}</div>
<form class="f mt" id="sf"><div class="row2"><label><span class="req">${internal?'اسم مقدم الطلب ولقبه العلمي':'اسم الجهة'}</span><input name="_by" required value="${esc(r?.by||u.name)}"></label>
${internal?`<label><span class="req">الكلية</span><select name="_col" required>${SEED.COLS.map(c=>`<option ${c===(r?.college||u.college)?'selected':''}>${c}</option>`).join('')}</select></label>`:`<label>البريد للتواصل<input value="${esc(u.email)}" disabled dir="ltr"></label>`}</div>
${rows}<fieldset><legend>المستندات المطلوبة</legend>${s.docs.map((d,i)=>`<label class="up"><span class="${d.r?'req':''}">${esc(d.l)}</span><input type="file" name="doc${i}" ${d.r&&!r?'required':''} accept=".pdf,.doc,.docx,.jpg,.png,.xlsx"><span class="fl">${r?.files?.[i]?'المرفوع سابقاً: '+esc(r.files[i].name):'PDF أو Word أو صورة، بحد أقصى 10 ميغابايت'}</span></label>`).join('')}</fieldset>
<label class="chk"><input type="checkbox" required> أقر بصحة البيانات والمستندات المرفوعة</label>
<div class="acts"><button class="btn g">${r?'إعادة تقديم الطلب':'تقديم الطلب'}</button><button type="button" class="btn o" id="fc">إلغاء</button></div></form></div>`;
$('#formWrap').scrollIntoView({behavior:'smooth',block:'start'});
$('#fc').onclick=()=>{location.hash='services'};
const fx=$('#fx');if(fx)fx.onclick=()=>{Object.entries(s.ex).forEach(([k,v])=>{const el=$('#sf [name="'+k+'"]');if(!el)return;if(el.type==='checkbox')el.checked=!!v;else el.value=v});toast('عُبّئ مثال مقترح؛ عدّله ببياناتك قبل التقديم')};
$('#sf').onsubmit=e=>{e.preventDefault();const F=new FormData(e.target);const data={};s.f.forEach(f=>{data[f.n]=f.ty==='chk'?F.get(f.n)==='on':String(F.get(f.n)||'').trim()});
const files=s.docs.map((d,i)=>{const x=F.get('doc'+i);return x&&x.size?{l:d.l,name:x.name,size:x.size}:(r?.files?.[i]||null)});
if(files.some(x=>x&&x.size>10*1048576)){toast('حجم أحد الملفات يتجاوز 10 ميغابايت');return}
let R;if(r){Object.assign(r,{data,files,by:F.get('_by'),college:F.get('_col')||r.college,status:'review'});r.hist.push({role:role(),who:u.name,act:'إعادة تقديم بعد التعديل',note:'',at:now()});audit('إعادة تقديم',r.no);R=r}
else{S.seq++;const no='ش.ع/'+new Date().getFullYear()+'/'+String(S.seq).padStart(4,'0');
R={id:'r'+uid(),no,svc:s.id,by:F.get('_by'),byUser:u.id,byRole:role(),college:F.get('_col')||'جهة خارجية',data,files,stage:0,status:'review',created:now(),hist:[{role:role(),who:u.name,act:'تقديم الطلب',note:'',at:now()}]};S.requests.unshift(R);audit('تقديم طلب: '+s.t,no)}
const V={no:R.no,svc:s.t,stage:ROLES[s.stages[R.stage]],by:R.by,college:R.college};
notify([u],'submitted',V,'mine');notify(approvers(R,R.stage),'new_task',V,'req/'+R.id);
save();toast('قُدّم الطلب '+R.no+' وأُشعر '+ROLES[s.stages[R.stage]]+' بالبريد');location.hash='mine';render()}}
// ---------- REQUEST TABLES / DETAIL ----------
function canSeeReq(r){if(isGuest())return false;const ro=role();if(has('dash_all')||ro==='sci')return true;if(r.byUser===S.session)return true;if(SCOPED.includes(ro))return r.college===me().college;return svc(r.svc).stages.includes(ro)}
function stLabel(r){return r.status==='review'?'لدى '+ROLES[svc(r.svc).stages[r.stage]]:r.status==='returned'?'معاد للتعديل':r.status==='approved'?'معتمد':'مرفوض'}
function stCls(r){return {review:'w',returned:'i',approved:'ok',rejected:'r'}[r.status]}
function reqTable(L,mode){if(!L.length)return '<div class="empty">لا توجد طلبات.</div>';
return `<div class="tw"><table><thead><tr><th>رقم الطلب</th><th>الخدمة</th><th>مقدم الطلب</th><th>الكلية / الجهة</th><th>التقديم</th><th>الحالة</th><th></th></tr></thead><tbody>${L.map(r=>{const s=svc(r.svc);
return `<tr><td><b>${esc(r.no)}</b>${r.demo?' <span class="demo">تجريبي</span>':''}</td><td>${esc(s.t)}</td><td>${esc(r.by)}</td><td>${esc(r.college)}</td><td>${fdd(r.created)}</td><td><span class="st ${stCls(r)}">${esc(stLabel(r))}</span>${isLate(r)?' <span class="st r">متأخر</span>':''}</td><td><button class="btn s ${mode==='in'?'g':'o'}" data-open="${r.id}">${mode==='in'?'مراجعة':'عرض'}</button></td></tr>`}).join('')}</tbody></table></div>`}
function inboxList(){if(!me())return[];return S.requests.filter(r=>r.status==='review'&&svc(r.svc).stages[r.stage]===role()&&(!SCOPED.includes(role())||r.college===me().college))}
function renderMine(){$('#mineT').innerHTML=reqTable(S.requests.filter(r=>r.byUser===S.session),'mine')}
function renderInbox(){const L=inboxList();$('#inN').textContent=L.length+' طلباً بانتظار إجرائك';const D=S.requests.filter(r=>r.hist.some(h=>h.role===role()&&h.act!=='تقديم الطلب')&&!L.includes(r)&&canSeeReq(r));
$('#inT').innerHTML=reqTable(L,'in')+(D.length?`<h3 class="mt" style="margin-bottom:8px">طلبات اتخذتَ إجراءً عليها</h3>`+reqTable(D,'mine'):'')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b)openReq(b.dataset.open)});
function openDlg(h){$('#db').innerHTML=h;$('#dlg').classList.add('on');$('#dx').focus()}function closeDlg(){$('#dlg').classList.remove('on')}
$('#dx').onclick=closeDlg;$('#dlg').addEventListener('click',e=>{if(e.target.id==='dlg')closeDlg()});
function openReq(id){const r=S.requests.find(x=>x.id===id);if(!r||!canSeeReq(r)){toast('لا تملك صلاحية عرض هذا الطلب');return}const s=svc(r.svc);
const mine=r.status==='review'&&s.stages[r.stage]===role()&&(!SCOPED.includes(role())||r.college===me().college);
const steps=s.stages.map((x,i)=>{let c='';if(r.status==='approved'||i<r.stage)c='d';else if(i===r.stage)c=r.status==='rejected'?'x':'c';return `<div class="${c}">${ROLES[x]}</div>`}).join('');
openDlg(`<h2 id="dlgT" style="font-size:20px">${esc(s.t)}</h2><p class="note">رقم الطلب <b>${esc(r.no)}</b> · ${fd(r.created)} · <span class="st ${stCls(r)}">${esc(stLabel(r))}</span> ${r.demo?'<span class="demo">تجريبي</span>':''}</p>
<div class="steps">${steps}</div>
<dl class="kv"><dt>مقدم الطلب</dt><dd>${esc(r.by)} (${ROLES[r.byRole]})</dd><dt>الكلية / الجهة</dt><dd>${esc(r.college)}</dd>${s.f.map(f=>`<dt>${esc(f.l)}</dt><dd>${f.ty==='chk'?(r.data[f.n]?'نعم':'لا'):esc(r.data[f.n]||'—')}</dd>`).join('')}
<dt>المستندات</dt><dd>${s.docs.map((d,i)=>`${esc(d.l)}: ${r.files?.[i]?'<b>'+esc(r.files[i].name)+'</b> ('+Math.max(1,r.files[i].size/1024).toFixed(0)+' ك.ب)':'<span class="note">لم يُرفع</span>'}`).join('<br>')}</dd></dl>
<h3 class="mt" style="font-size:16px">سجل الإجراءات</h3><div class="tl">${r.hist.map(h=>`<div><b>${esc(h.act)}</b> — ${esc(h.who||ROLES[h.role])} (${ROLES[h.role]||''}) · <span class="note">${fd(h.at)}</span>${h.note?`<br>«${esc(h.note)}»`:''}</div>`).join('')}</div>
${mine?`<label style="font-weight:800;display:grid;gap:4px">ملاحظة أو توصية (مطلوبة عند الإعادة أو الرفض)<textarea class="cm" id="cm"></textarea></label><div class="acts mt"><button class="btn g" data-a="ok">${r.stage===s.stages.length-1?'اعتماد نهائي وإصدار الكتاب':'اعتماد وإحالة إلى '+ROLES[s.stages[r.stage+1]]}</button><button class="btn b" data-a="ret">إعادة للتعديل</button><button class="btn r" data-a="rej">رفض</button></div>`:''}
<div class="acts mt">${r.status==='approved'?`<button class="btn" id="pr">طباعة كتاب الموافقة</button>`:''}${r.status==='returned'&&r.byUser===S.session?`<a class="btn b" href="#services/${s.id}/${r.id}" id="ed">تعديل وإعادة التقديم</a>`:''}</div>`);
$$('#db [data-a]').forEach(b=>b.onclick=()=>act(r,b.dataset.a));const p=$('#pr');if(p)p.onclick=()=>printLetter(r);const ed=$('#ed');if(ed)ed.onclick=closeDlg}
function act(r,a){const s=svc(r.svc),note=$('#cm').value.trim(),u=me();if(a!=='ok'&&!note){toast('اكتب الملاحظة أولاً');$('#cm').focus();return}
const V={no:r.no,svc:s.t,note,by:r.by,college:r.college};
if(a==='ok'){const last=r.stage===s.stages.length-1;r.hist.push({role:role(),who:u.name,act:last?'اعتماد نهائي':'اعتماد وإحالة',note,at:now()});
if(last){r.status='approved';r.vc=Math.random().toString(36).slice(2,8).toUpperCase();r.done=now();notify([requester(r)],'approved',V,'mine')}
else{r.stage++;V.stage=ROLES[s.stages[r.stage]];notify(approvers(r,r.stage),'new_task',V,'req/'+r.id);notify([requester(r)],'progress',V,'mine')}}
else if(a==='ret'){r.status='returned';r.hist.push({role:role(),who:u.name,act:'إعادة للتعديل',note,at:now()});notify([requester(r)],'returned',V,'mine')}
else{r.status='rejected';r.hist.push({role:role(),who:u.name,act:'رفض',note,at:now()});notify([requester(r)],'rejected',V,'mine')}
audit({ok:'اعتماد',ret:'إعادة للتعديل',rej:'رفض'}[a],r.no);save();closeDlg();toast('سُجّل الإجراء وأُرسلت الإشعارات');render()}
function letterHead(right){return `<div class="lh2"><div style="font-weight:800;font-size:12.5px">جمهورية العراق<br>وزارة التعليم العالي والبحث العلمي<br>جامعة وارث الأنبياء (ع)<br>قسم الشؤون العلمية</div><img src="${SEED.LOGO}" alt=""><div style="direction:ltr;text-align:left;font-size:11px;font-weight:700">${right}</div></div>`}
function printLetter(r){const s=svc(r.svc);
$('#pa').innerHTML=`<div class="lt">${letterHead(`Republic of Iraq<br>University of Warith Al-Anbiyaa<br>No: ${esc(r.no)}<br>Date: ${fdd(r.done)}`)}
<h2>كتاب موافقة إلكتروني</h2><p>م/ ${esc(s.t)}</p><p>نود إعلامكم بأن الطلب المقدم من <b>${esc(r.by)}</b> (${esc(r.college)}) ذي الرقم (${esc(r.no)}) قد استكمل مسار الموافقات الإلكتروني المعتمد في الجامعة، وحظي بالموافقة وفق ما يأتي:</p>
<table><thead><tr><th>الجهة</th><th>الاسم</th><th>الإجراء</th><th>التاريخ والوقت</th><th>الملاحظة</th></tr></thead><tbody>${r.hist.filter(h=>h.act!=='تقديم الطلب').map(h=>`<tr><td>${ROLES[h.role]}</td><td>${esc(h.who||'')}</td><td>${esc(h.act)}</td><td>${fd(h.at)}</td><td>${esc(h.note)}</td></tr>`).join('')}</tbody></table>
<p>المؤشر ذو العلاقة في معايير الاعتماد المؤسسي: ${esc(s.ind.join('، '))}.</p><p style="margin-top:30px">رمز التحقق: <b dir="ltr">${esc(r.vc)}</b></p><p class="note">صدر هذا الكتاب إلكترونياً من منصة وارث للشؤون العلمية.</p></div>`;window.print()}
// ---------- DASH HELPERS ----------
function bars(obj,cls){const e=Object.entries(obj).sort((a,b)=>b[1]-a[1]);const m=Math.max(1,...e.map(x=>x[1]));return e.length?e.map(([k,v])=>`<div class="hb"><span>${esc(k)}</span><div class="t"><i class="${cls||''}" style="width:${v/m*100}%"></i></div><b>${v}</b></div>`).join(''):'<div class="empty">لا بيانات</div>'}
function cnt(L,f){const o={};L.forEach(x=>{const k=f(x);o[k]=(o[k]||0)+1});return o}
function indRows(){return SEED.IND.map(i=>{const ss=S.services.filter(s=>s.ind.includes(i.c));const ev=S.requests.filter(r=>r.status==='approved'&&!r.demo&&ss.some(s=>s.id===r.svc)).length+(SEED.REGS.filter(g=>g.ind===i.c).reduce((a,g)=>a+g.rows.length,0));
const pol=S.policies.filter(p=>p.i.includes(i.c));const pub=pol.some(p=>p.st==='منشور');const items=S.ratif.filter(x=>x.ind.includes(i.c));
const prog=items.length?items.reduce((a,x)=>a+rProg(x),0)/items.length/100:0;const full=items.length&&items.every(x=>x.done);
const st=full?'ok':(prog>0||pub||ev)?'w':'r';return {i,ss,ev,pol,st,items,prog}})}
__DASH__
// ---------- RATIFICATION TRACKER ----------
const RST=['إعداد المسودة','تدقيق الشؤون العلمية','رفع إلى المساعد العلمي','مصادقة رئيس الجامعة','النشر والتفعيل'];
const rProg=x=>x.done?100:Math.round(x.stage/RST.length*100);
const rLabel=x=>x.done?'مطابق كلي':RST[x.stage];
function evLink(x,cls){const e=x.ev;if(!e)return '';if(e.type==='url')return `<a class="btn s ${cls||'o'}" href="${esc(e.url)}" target="_blank" rel="noopener">${ic('globe')}فتح الوثيقة المنشورة</a>`;
return e.data?`<a class="btn s ${cls||'o'}" href="${e.data}" target="_blank" rel="noopener" download="${esc(e.name)}">${ic('file')}فتح ${esc(e.name)}</a>`:`<span class="st i">${ic('file')} ${esc(e.name)}</span>`}
function stepper(x){return `<ol class="stp">${RST.map((s,i)=>`<li class="${x.done||i<x.stage?'d':i===x.stage?'c':''}"><span>${i+1}</span>${s}</li>`).join('')}<li class="${x.done?'d f':''}"><span>✓</span>مطابق كلي</li></ol>`}
function rCard(x){return `<article class="rc ${x.done?'done':''}" tabindex="0" data-rt="${x.id}"><div class="acts" style="justify-content:space-between"><span class="tag">${esc(x.no)}</span><span class="st ${x.done?'ok':'w'}">${esc(rLabel(x))}</span></div>
<h4>${esc(x.t)}</h4><div class="note">المؤشر ${esc(x.ind.join(' · '))}</div><div class="pg"><i style="width:${rProg(x)}%"></i></div>
<div class="note">النماذج: ${x.forms.filter(f=>f.done).length}/${x.forms.length} · ${x.ev?'الدليل مرفوع':'لا دليل بعد'}${x.upd?' · '+fdd(x.upd):''}</div></article>`}
function renderRatif(){const L=S.ratif;const done=L.filter(x=>x.done).length;const c=compliance();
$('#ratB').innerHTML=kp([[c.ok+'/'+c.n,'مؤشرات مطابقة كلياً','k4'],[done+'/'+L.length,'وثائق مكتملة المصادقة','k3'],[L.filter(x=>!x.done&&x.stage>=2).length,'بانتظار المساعد أو الرئيس','k1'],[L.filter(x=>!x.done&&x.ev).length,'دليل مرفوع بانتظار التأكيد','k5'],[c.pct+'%','الجاهزية','k3']])+
`<div class="kb">${RST.map((s,i)=>`<section class="kc"><h4>${i+1}. ${s} <span class="st n">${L.filter(x=>!x.done&&x.stage===i).length}</span></h4>${L.filter(x=>!x.done&&x.stage===i).map(rCard).join('')||'<div class="note" style="padding:8px">—</div>'}</section>`).join('')}<section class="kc ok"><h4>مطابق كلي <span class="st ok">${done}</span></h4>${L.filter(x=>x.done).map(rCard).join('')||'<div class="note" style="padding:8px">—</div>'}</section></div>`}
document.addEventListener('click',e=>{const c=e.target.closest('[data-rt]');if(c&&me())openRatif(c.dataset.rt)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset?.rt)openRatif(e.target.dataset.rt)});
function openRatif(id){const x=S.ratif.find(r=>r.id===id);const can=has('ratify');const last=x.stage===RST.length-1;
const ready=last&&x.ev&&x.forms.every(f=>f.done);
openDlg(`<div class="acts" style="justify-content:space-between"><span class="tag">${esc(x.no)}</span><span class="st ${x.done?'ok':'w'}">${esc(rLabel(x))}</span></div><h2 id="dlgT" style="font-size:20px;margin:6px 0">${esc(x.t)}</h2><p class="note" style="margin:0">المؤشر ${esc(x.ind.join(' · '))}${x.ref?' · الكتاب/الأمر: '+esc(x.ref):''}${x.date?' في '+esc(x.date):''}</p>
${stepper(x)}
<div class="two"><div class="panel"><h3>النماذج المرتبطة</h3>${x.forms.map((f,i)=>`<label class="chk" style="margin:6px 0"><input type="checkbox" data-rf="${i}" ${f.done?'checked':''} ${can&&!x.done?'':'disabled'}> ${esc(f.n)}</label>`).join('')}<p class="note">تُعلَّم النماذج بعد توقيعها أو إكمالها من الجهات.</p></div>
<div class="panel"><h3>دليل المصادقة</h3>${x.ev?`<p style="margin:0 0 8px">${evLink(x)}</p>`:'<p class="note">لم يُرفع دليل بعد.</p>'}
${can&&!x.done?`<div class="seg" role="radiogroup"><label><input type="radio" name="evt" value="pdf" checked> ملف PDF</label><label><input type="radio" name="evt" value="url"> رابط منشور</label></div>
<input type="file" id="evf" accept=".pdf" class="inp" aria-label="ملف المصادقة"><input type="url" id="evu" class="inp" placeholder="https://uowa.edu.iq/..." dir="ltr" hidden aria-label="رابط الوثيقة">
<div class="row2" style="margin-top:8px"><input class="inp" id="evr" placeholder="رقم الكتاب أو الأمر الجامعي" value="${esc(x.ref||'')}"><input class="inp" id="evd" type="date" value="${esc(x.date||'')}" aria-label="تاريخ المصادقة"></div>
<button class="btn b s mt" id="evs">${ic('check')}حفظ الدليل</button>`:''}</div></div>
<h3 class="mt" style="font-size:16px">سجل التحديثات</h3><div class="tl">${(x.log||[]).map(h=>`<div><b>${esc(h.a)}</b> — ${esc(h.who)} · <span class="note">${fd(h.at)}</span></div>`).join('')||'<div class="note">لا تحديثات بعد.</div>'}</div>
${can?`<div class="acts mt">${x.done?`<button class="btn o" data-ra="undo">التراجع عن الإكمال</button>`:`<button class="btn o" data-ra="back" ${x.stage===0?'disabled':''}>إرجاع مرحلة</button>${!last?`<button class="btn" data-ra="next">نقل إلى: ${RST[x.stage+1]}</button>`:''}<button class="btn g" data-ra="done" ${ready?'':'disabled'} title="${ready?'':'يتطلب: مرحلة النشر والتفعيل + دليل مرفوع + إكمال كل النماذج'}">${ic('check')}تأكيد الإكمال: مطابق كلي</button>`}</div>${!x.done&&!ready?`<p class="note">لتأكيد «مطابق كلي»: انقل الوثيقة إلى مرحلة «النشر والتفعيل»، وارفع المصادقة (PDF أو رابط)، وعلّم كل النماذج.</p>`:''}`:'<p class="note mt">العرض فقط؛ التحديث لقسم الشؤون العلمية.</p>'}`);
const evt=()=>$('#db input[name=evt]:checked')?.value;$$('#db input[name=evt]').forEach(r=>r.onchange=()=>{$('#evf').hidden=evt()!=='pdf';$('#evu').hidden=evt()!=='url'});
const lg=a=>{x.log=x.log||[];x.log.unshift({a,who:me().name,at:now()});x.upd=now();audit(a,x.no)};
$$('#db [data-rf]').forEach(c=>c.onchange=()=>{x.forms[+c.dataset.rf].done=c.checked;lg((c.checked?'إكمال':'إلغاء إكمال')+' نموذج: '+x.forms[+c.dataset.rf].n);save();render();openRatif(id)});
const sv=$('#evs');if(sv)sv.onclick=()=>{const r=$('#evr').value.trim(),d=$('#evd').value;
const fin=ev=>{x.ev=ev;x.ref=r;x.date=d;lg('رفع دليل المصادقة ('+(ev.type==='url'?'رابط':'PDF')+')');save();render();openRatif(id);toast('حُفظ دليل المصادقة')};
if(evt()==='url'){const u=$('#evu').value.trim();if(!/^https?:\/\//.test(u)){toast('اكتب رابطاً يبدأ بـ https://');return}fin({type:'url',url:u})}
else{const f=$('#evf').files[0];if(!f){toast('اختر ملف PDF');return}if(f.type&&f.type!=='application/pdf'){toast('الملف يجب أن يكون PDF');return}
if(f.size>2*1048576){fin({type:'pdf',name:f.name,size:f.size});return}const rd=new FileReader();rd.onload=()=>fin({type:'pdf',name:f.name,size:f.size,data:rd.result});rd.readAsDataURL(f)}};
$$('#db [data-ra]').forEach(b=>b.onclick=()=>{const a=b.dataset.ra;
if(a==='next'){x.stage++;lg('نقل إلى مرحلة: '+RST[x.stage]);const to=x.stage===2?'asst':x.stage===3?'pres':null;if(to)notify(S.users.filter(u=>u.active&&u.role===to),'ratif',{t:x.t,stage:RST[x.stage]},'ratif')}
else if(a==='back'){x.stage--;lg('إرجاع إلى مرحلة: '+RST[x.stage])}
else if(a==='done'){x.done=true;lg('تأكيد الإكمال: مطابق كلي');if(x.pol!=null){const p=S.policies[x.pol];p.st='منشور';if(x.ev.type==='url')p.u=x.ev.url;else p.file=x.ev.name}
notify(S.users.filter(u=>u.active&&['asst','pres','qa','sci'].includes(u.role)),'complete',{t:x.t,ind:x.ind.join(' · ')},'ratif')}
else if(a==='undo'){x.done=false;lg('التراجع عن الإكمال')}
save();render();openRatif(id);toast(a==='done'?'صار مطابقاً كلياً وظهر في لوحة المتابعة العامة':'حُدّثت المرحلة')})}
function renderTrack(){const c=compliance();
$('#trK').innerHTML=`<div class="tg">${gauge(c,'جاهزية مؤشرات الشؤون العلمية')}</div><div class="tsum"><div><b>${c.ok}</b><span>مطابق كلي</span></div><div><b>${c.w}</b><span>مطابق جزئي</span></div><div><b>${c.r}</b><span>غير مطابق</span></div><div><b>${S.ratif.filter(x=>x.done).length}/${S.ratif.length}</b><span>وثائق مصادق عليها</span></div></div>`;
$('#trG').innerHTML=c.R.map(x=>`<article class="tc ${x.st}"><div class="acts" style="justify-content:space-between"><b class="code">${x.i.c}</b><span class="st ${x.st}">${STL[x.st]}</span></div><h3>${esc(x.i.t)}</h3><div class="pg"><i style="width:${Math.round(x.prog*100)}%"></i></div><div class="note">${Math.round(x.prog*100)}% من مراحل المصادقة</div>
${x.items.map(r=>`<div class="ti"><span>${esc(r.t)}</span><span class="st ${r.done?'ok':'n'}">${esc(rLabel(r))}</span>${r.done&&r.ev?evLink(r,'ghost'):''}</div>`).join('')}</article>`).join('')}

// ---------- GUIDES: mechanism + suggested example per section ----------
const GUIDE={
my:{s:['تعرض اللوحة ما يخص صفتك فقط: ما ينتظر إجراءك، وحالة طلبات جهتك، وجاهزية المؤشرات.','اضغط أي رقم أو جدول للانتقال إلى التفاصيل، أو استخدم أزرار الإجراءات أعلى اللوحة.','الأرقام تتحدّث تلقائياً بعد كل اعتماد أو مصادقة.'],e:'عميد كلية التمريض يفتح لوحته صباحاً فيجد «1 بانتظار اعتماد الكلية»، يضغط «بانتظار اعتماد الكلية» ويعتمد الطلب في دقيقة.'},
services:{s:['اختر الخدمة المناسبة من البطاقات؛ كل بطاقة تعرض المؤشر ومسار الموافقة والمدة القصوى.','املأ النموذج وارفع المستندات المطلوبة، أو اضغط «املأ بمثال مقترح» لترى طريقة التعبئة.','بعد التقديم يصلك بريد تأكيد، ويُشعَر أول من في المسار.','التفعيل: عند الاعتماد النهائي يصدر كتاب موافقة برمز تحقق ويُضاف الطلب إلى السجل والمؤشر تلقائياً.'],e:'تدريسي في كلية الهندسة يقدّم «طلب منح أولوية لبحث» عن كفاءة محطات معالجة المياه بتأييد مديرية ماء كربلاء.'},
mine:{s:['تتابع هنا كل طلباتك ومرحلة كل طلب.','الطلب «المعاد للتعديل» يظهر بلون أزرق: افتحه، اقرأ الملاحظة، اضغط «تعديل وإعادة التقديم».','الطلب المعتمد: افتحه واطبع كتاب الموافقة الإلكتروني.'],e:'أُعيد طلب تسجيل جائزة بملاحظة «ارفع الشهادة بدقة أوضح»؛ يرفع الباحث الملف الجديد ويعيد التقديم فيعود إلى المرحلة نفسها.'},
inbox:{s:['تظهر هنا الطلبات التي وصلت إلى صفتك في مسار الموافقة (ولكليتك فقط إن كنت عميداً أو رئيس قسم).','افتح الطلب، راجع البيانات والمستندات وسجل الإجراءات.','اختر: «اعتماد وإحالة» أو «إعادة للتعديل» أو «رفض» مع ملاحظة.','يُشعَر مقدم الطلب والجهة التالية بالبريد فوراً.'],e:'لجنة الأخلاقيات تعتمد طلباً وتكتب «موافقة مشروطة بإخفاء هوية المشاركين»، فيُحال إلى الشؤون العلمية.'},
dash:{s:['مؤشرات الجامعة كلها: الطلبات حسب الخدمة والكلية، ومكان التأخير، وجاهزية الاعتماد.','حالة كل مؤشر: «مطابق كلي» عند اكتمال مصادقة وثائقه، و«جزئي» عند وجود تقدم أو دليل، و«غير مطابق» عند غيابهما.','اضغط «ملف الأدلة» لطباعة ملف المؤشر للمقيّم.'],e:'قسم ضمان الجودة يطبع ملف المؤشر 6-6-1 قبل زيارة فريق الاعتماد مباشرة من الجدول.'},
registers:{s:['السجلات تُبنى تلقائياً من الطلبات المعتمدة، مع السجلات الموثقة سابقاً.','لا يُعدَّل السجل يدوياً؛ أي تصحيح يكون بطلب جديد.','كل صف يحمل رقم الطلب المصدر للرجوع إليه.'],e:'اعتماد «تسجيل عضوية دولية» لتدريسي يضيفه فوراً إلى سجل العضويات تحت المؤشر 6-8-11.'},
experts:{s:['ابحث عن الخبير بالاسم أو التخصص أو الخدمة، أو صفِّ حسب الكلية.','اضغط «اطلب خدمة من هذا الخبير» فيُفتح نموذج طلب خدمة استشارية واسم الخبير مكتوب.','يُدار الدليل من «إدارة المحتوى»، ويضيف التدريسي خبرته عبر خدمة «تسجيل خبرة في دليل الخبرات».'],e:'دائرة صحة تبحث عن «مختبر» فتجد خبيراً في التحليلات المرضية وتطلب فحص عينات.'},
policies:{s:['قائمة السياسات والتعليمات والأدلة وحالة كل منها.','تتحوّل الحالة إلى «منشور» تلقائياً عند تأكيد إكمال مصادقتها في «متابعة المصادقات».'],e:'بعد توقيع رئيس الجامعة على «ميثاق أخلاقيات البحث» يُرفع الأمر PDF فيظهر هنا «منشور».'},
ratif:{s:['كل بطاقة وثيقة (أمر، تعليمات، سياسة، خطة) مرتبطة بمؤشر أو أكثر، وتمر بخمس مراحل: إعداد ← تدقيق الشؤون العلمية ← المساعد العلمي ← مصادقة الرئيس ← النشر والتفعيل.','افتح البطاقة وانقلها إلى المرحلة التالية عند حدوثها؛ يُشعَر المساعد والرئيس عند وصولها إليهما.','بعد المصادقة: ارفع الدليل PDF (الأمر الموقع) أو رابط الصفحة المنشورة على موقع الجامعة، مع رقم الكتاب وتاريخه، وعلّم النماذج المرتبطة.','اضغط «تأكيد الإكمال: مطابق كلي» فيصير المؤشر مطابقاً كلياً، وتُنشر السياسة، ويظهر الدليل في لوحة المتابعة العامة.'],e:'«ضوابط احتساب العمل البحثي ضمن النصاب» (المؤشر 6-8-9): وقّعها الرئيس بالأمر الجامعي رقم [أكمل] في 10/12/2026؛ ترفع الشؤون العلمية PDF الأمر وتعلّم «جدول الساعات البحثية»، ثم تؤكد الإكمال.'},
cms:{s:['الأخبار: أنشئ مسودة، راجعها، ثم «نشر»؛ يُشعَر منتسبو الجامعة.','الواجهة: عدّل العنوان والنص وبيانات التواصل.','الخبراء والأسئلة ونصوص الخدمات: إضافة وتعديل وإخفاء، وكل تعديل يظهر فوراً في الموقع العام ويُسجَّل في سجل التدقيق.'],e:'إعلان «ورشة كتابة مقترحات المنح الممولة» يُنشأ مسودة، ثم يُنشر ويُثبَّت أعلى الأخبار حتى موعد الورشة.'},
users:{s:['«إنشاء حساب»: الاسم، البريد الجامعي ‎@uowa.edu.iq، الصفة، والكلية لرئيس القسم والعميد؛ وتُرسل دعوة بالبريد.','الجهات المستفيدة والأفراد يسجّلون بأنفسهم من صفحة «تقديم الطلبات» ببريدهم الشخصي أو المؤسسي.','مصفوفة الصلاحيات تحدد ما تراه وتفعله كل صفة، وأي تغيير يسري فوراً.','«إيقاف» الحساب يمنع الدخول فوراً دون حذف سجله.'],e:'تعيين معاون عميد علمي جديد لكلية الصيدلة: حساب ببريده الجامعي بصفة «عميد الكلية / معاون العميد العلمي» وكلية الصيدلة، فتظهر له طلبات كليته فقط.'},
notifs:{s:['الجرس يعرض إشعاراتك؛ اضغط الإشعار للانتقال إلى الطلب.','«البريد الصادر» يعرض كل رسالة أرسلتها المنصة ويمكن فتحها في برنامج البريد.','«قوالب البريد» يعدّلها قسم الشؤون العلمية بالمتغيرات مثل {no} و{svc}.'],e:'عند اعتماد طلب نهائياً تصل الباحث رسالة «اعتُمد طلبكم ش.ع/2026/0012» مع رابط طباعة الكتاب.'},
admin:{s:['مسارات الموافقة: غيّر الجهة أو المدة لأي مرحلة، أو أضف مرحلة واحذف أخرى.','سجل التدقيق: كل إجراء بالاسم والوقت.','البيانات: تصدير CSV للتقارير، ونسخة احتياطية كاملة، واستعادة.'],e:'إضافة «رئيس الجامعة» مرحلةً أخيرة لخدمة «طلب دعم الباحث» عندما يتجاوز المبلغ حداً معيناً.'},
profile:{s:['عدّل اسمك، واختر قنوات الإشعار (داخل المنصة، بالبريد).','تعرض الصفحة صلاحياتك الحالية كما أسندها مدير النظام.'],e:''}};
function guideHTML(v){const g=GUIDE[v];if(!g)return '';let open=true;try{open=localStorage.getItem('g-'+v)!=='0'}catch(e){}
return `<details class="guide" data-gv="${v}" ${open?'open':''}><summary>${ic('book')}<span>الآلية ومثال مقترح</span></summary><div class="gb"><ol>${g.s.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>${g.e?`<div class="gex"><b>مثال مقترح</b><p>${esc(g.e)}</p></div>`:''}</div></details>`}
function renderGuides(){$$('[data-g]').forEach(el=>el.innerHTML=guideHTML(el.dataset.g))}
document.addEventListener('toggle',e=>{const d=e.target;if(d.dataset?.gv)try{localStorage.setItem('g-'+d.dataset.gv,d.open?'1':'0')}catch(_){}},true);

// ---------- INTERACTIVE STATISTICS ----------
const ST={period:'all',facet:null};
const STATUS_AR={review:'قيد المراجعة',returned:'معاد للتعديل',approved:'معتمد',rejected:'مرفوض'};
const STATUS_C={approved:'#1e7a3c',review:'#DB982D',returned:'#2E5BAC',rejected:'#E5022F'};
function inPeriod(r){if(ST.period==='all')return true;const d=days(r.created);return ST.period==='30'?d<=30:d<=120}
function statReqs(){return S.requests.filter(inPeriod).filter(r=>!ST.facet||(ST.facet.k==='svc'?svc(r.svc).t===ST.facet.v:ST.facet.k==='col'?r.college===ST.facet.v:r.status===ST.facet.v))}
function countUp(root){(root||document).querySelectorAll('[data-count]').forEach(el=>{if(el._done)return;el._done=1;const to=parseFloat(el.dataset.count)||0,suf=el.dataset.suf||'',dec=(String(el.dataset.count).split('.')[1]||'').length;
if(matchMedia('(prefers-reduced-motion: reduce)').matches){el.textContent=to.toFixed(dec)+suf;return}const t0=performance.now(),D=900;
const step=t=>{const p=Math.min(1,(t-t0)/D),e=1-Math.pow(1-p,3);el.textContent=(to*e).toFixed(dec)+suf;if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)})}
function donut(data,total,label){const R=54,C=2*Math.PI*R;let off=0;const segs=data.filter(d=>d.v>0);
return `<div class="dn"><svg viewBox="0 0 140 140" role="img" aria-label="${esc(label)}"><circle cx="70" cy="70" r="${R}" fill="none" stroke="#eef0f4" stroke-width="20"/>${segs.map(d=>{const L=d.v/Math.max(1,total)*C;const s=`<circle class="seg" data-tip="${esc(d.l)}: ${d.v} (${Math.round(d.v/Math.max(1,total)*100)}%)" data-fk="st" data-fv="${d.k}" cx="70" cy="70" r="${R}" fill="none" stroke="${d.c}" stroke-width="20" stroke-dasharray="${L} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)" tabindex="0"/>`;off+=L;return s}).join('')}
<text x="70" y="68" text-anchor="middle" font-size="28" font-weight="800" fill="#263240" font-family="Tajawal" data-count="${total}">${total}</text><text x="70" y="88" text-anchor="middle" font-size="11" fill="#5a6573" font-family="Tajawal">${esc(label)}</text></svg>
<ul class="lgd">${data.map(d=>`<li><button data-fk="st" data-fv="${d.k}" class="${ST.facet&&ST.facet.v===d.k?'on':''}"><i style="background:${d.c}"></i>${esc(d.l)}<b>${d.v}</b></button></li>`).join('')}</ul></div>`}
function ibars(obj,fk,cls){const e=Object.entries(obj).sort((a,b)=>b[1]-a[1]);const m=Math.max(1,...e.map(x=>x[1]));
return e.length?e.map(([k,v])=>`<button class="ib ${ST.facet&&ST.facet.v===k?'on':''}" data-fk="${fk}" data-fv="${esc(k)}" data-tip="${esc(k)}: ${v}"><span>${esc(k)}</span><span class="t"><i class="${cls||''}" style="--w:${v/m*100}%"></i></span><b>${v}</b></button>`).join(''):'<div class="empty">لا بيانات</div>'}
function trend(L){const o={};L.forEach(r=>{const d=new Date(r.created);const k=d.getFullYear()+'/'+String(d.getMonth()+1).padStart(2,'0');o[k]=(o[k]||0)+1});
let e=Object.entries(o).sort();if(!e.length)return '<div class="empty">لا بيانات</div>';if(e.length===1)e=[[ 'قبل','0'],...e].map(x=>[x[0],+x[1]]);
const W=520,H=170,P=28,m=Math.max(1,...e.map(x=>x[1]));const X=i=>P+i*(W-2*P)/Math.max(1,e.length-1),Y=v=>H-P-v/m*(H-2*P);
const pts=e.map((x,i)=>[X(i),Y(x[1])]);const path=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
return `<svg class="tr" viewBox="0 0 ${W} ${H}" role="img" aria-label="الطلبات شهرياً"><line x1="${P}" y1="${H-P}" x2="${W-P}" y2="${H-P}" stroke="#E2E4E9"/>
<path d="${path} L ${X(e.length-1)} ${H-P} L ${P} ${H-P} Z" fill="#2E5BAC1a"/><path class="ln" d="${path}" fill="none" stroke="#2E5BAC" stroke-width="3" stroke-linecap="round"/>
${pts.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="#fff" stroke="#DB982D" stroke-width="3" data-tip="${e[i][0]}: ${e[i][1]} طلباً" tabindex="0"/><text x="${p[0]}" y="${H-8}" text-anchor="middle" font-size="11" fill="#5a6573" font-family="Tajawal">${e[i][0]}</text>`).join('')}</svg>`}
function heat(){return `<div class="hm">${compliance().R.map(x=>`<button class="hmc ${x.st}" data-tip="${esc(x.i.c+' — '+x.i.t+': '+STL[x.st]+' · '+Math.round(x.prog*100)+'% من المصادقة')}" data-hc="${x.i.c}"><b>${x.i.c}</b><span>${Math.round(x.prog*100)}%</span></button>`).join('')}</div><div class="note" style="margin-top:6px"><i class="dot" style="background:#1e7a3c"></i>مطابق كلي <i class="dot" style="background:#DB982D"></i>مطابق جزئي <i class="dot" style="background:#E5022F"></i>غير مطابق · اضغط المربع لتفاصيل المؤشر</div>`}
function statsHTML(){const L=statReqs(),c=compliance(),ap=L.filter(r=>r.status==='approved');
const avg=ap.length?ap.reduce((s,r)=>s+days(r.created,r.done||lastAt(r)),0)/ap.length:0;
const per=[['all','كل المدة'],['120','آخر فصل'],['30','آخر 30 يوماً']];
return `<div class="sbar"><div class="chips" role="group" aria-label="الفترة">${per.map(([k,l])=>`<button data-per="${k}" aria-pressed="${ST.period===k}">${l}</button>`).join('')}</div>
${ST.facet?`<span class="fchip">تصفية: <b>${esc(ST.facet.k==='st'?STATUS_AR[ST.facet.v]:ST.facet.v)}</b><button data-clear aria-label="إزالة التصفية">×</button></span>`:'<span class="note">اضغط أي عمود أو شريحة للتصفية</span>'}</div>
<div class="kpis kx">
<div class="kpi k4"><b data-count="${L.length}">0</b>طلباً إلكترونياً</div>
<div class="kpi k3"><b data-count="${ap.length}">0</b>طلباً معتمداً</div>
<div class="kpi k1"><b data-count="${avg.toFixed(1)}">0</b>يوماً متوسط الإنجاز</div>
<div class="kpi k5"><b data-count="${c.pct}" data-suf="%">0</b>جاهزية مؤشرات الاعتماد</div>
<div class="kpi k2"><b data-count="${S.experts.filter(x=>x.pub!==false).length}">0</b>خبيراً في الدليل</div></div>
<div class="three"><div class="panel"><h3>حالة الطلبات</h3>${donut(Object.keys(STATUS_AR).map(k=>({k,l:STATUS_AR[k],v:L.filter(r=>r.status===k).length,c:STATUS_C[k]})),L.length,'طلباً')}</div>
<div class="panel" style="grid-column:span 2"><h3>الطلبات شهراً بشهر</h3>${trend(L)}</div></div>
<div class="two mt"><div class="panel"><h3>الطلبات حسب الخدمة</h3>${ibars(cnt(L,r=>svc(r.svc).t),'svc')}</div><div class="panel"><h3>الطلبات حسب الكلية والجهة</h3>${ibars(cnt(L,r=>r.college),'col','g')}</div></div>
<div class="two mt"><div class="panel"><h3>خريطة مؤشرات الاعتماد</h3>${heat()}</div><div class="panel"><h3>جاهزية الاعتماد المؤسسي</h3>${gauge(c,'14 مؤشراً من المعيار السادس و7-1-1')}<div class="mt">${btn('#ratif','متابعة المصادقات','g')}</div></div></div>`}
function wireStats(host){const el=typeof host==='string'?$(host):host;if(!el)return;countUp(el);requestAnimationFrame(()=>el.querySelectorAll('.ib i').forEach(i=>i.style.width=i.style.getPropertyValue('--w')))}
document.addEventListener('click',e=>{const p=e.target.closest('[data-per]');if(p){ST.period=p.dataset.per;rerenderStats();return}
if(e.target.closest('[data-clear]')){ST.facet=null;rerenderStats();return}
const f=e.target.closest('[data-fk]');if(f&&f.closest('.stx')){const k=f.dataset.fk,v=f.dataset.fv;ST.facet=ST.facet&&ST.facet.k===k&&ST.facet.v===v?null:{k,v};rerenderStats();return}
const h=e.target.closest('[data-hc]');if(h){const x=compliance().R.find(r=>r.i.c===h.dataset.hc);openDlg(`<h2 id="dlgT" style="font-size:20px">المؤشر ${esc(x.i.c)}</h2><p>${esc(x.i.t)} · <span class="st ${x.st}">${STL[x.st]}</span></p><div class="pg"><i style="width:${Math.round(x.prog*100)}%"></i></div><p class="note">${Math.round(x.prog*100)}% من مراحل المصادقة · الأدلة المعتمدة: ${x.ev}</p><h3 class="mt" style="font-size:16px">الوثائق</h3>${x.items.map(r=>`<div class="ti"><span>${esc(r.t)}</span><span class="st ${r.done?'ok':'n'}">${esc(rLabel(r))}</span>${r.done&&r.ev?evLink(r,'ghost'):''}</div>`).join('')||'<p class="note">لا وثائق مرتبطة.</p>'}<h3 class="mt" style="font-size:16px">الخدمات الداعمة</h3><p>${x.ss.map(s=>esc(s.t)).join('، ')||'—'}</p>`)}});
// tooltip
const tip=document.createElement('div');tip.className='tip';tip.setAttribute('role','tooltip');document.body.appendChild(tip);
const showTip=(t,x,y)=>{tip.textContent=t;tip.style.left=x+'px';tip.style.top=(y-12)+'px';tip.classList.add('on')};
document.addEventListener('mouseover',e=>{const t=e.target.closest('[data-tip]');if(t){const r=t.getBoundingClientRect();showTip(t.dataset.tip,r.left+r.width/2,r.top)}else tip.classList.remove('on')});
document.addEventListener('focusin',e=>{const t=e.target.closest('[data-tip]');if(t){const r=t.getBoundingClientRect();showTip(t.dataset.tip,r.left+r.width/2,r.top)}});
document.addEventListener('focusout',()=>tip.classList.remove('on'));addEventListener('scroll',()=>tip.classList.remove('on'),true);
function rerenderStats(){$$('.stx').forEach(el=>{el.innerHTML=statsHTML();wireStats(el)})}
// ---------- APPEARANCE PANEL (contrast, font size, hide images) ----------
const AP={fs:16,hc:false,ni:false};try{Object.assign(AP,JSON.parse(localStorage.getItem('uowa-ap')||'{}'))}catch(e){}
function applyAP(){document.body.style.zoom=AP.fs/16;document.body.classList.toggle('hc',AP.hc);document.body.classList.toggle('ni',AP.ni);$('#apFs').textContent=AP.fs;try{localStorage.setItem('uowa-ap',JSON.stringify(AP))}catch(e){}}
$('#apBtn').onclick=()=>$('#apP').classList.toggle('on');$('#apX').onclick=()=>$('#apP').classList.remove('on');
$('#apUp').onclick=()=>{AP.fs=Math.min(22,AP.fs+1);applyAP()};$('#apDn').onclick=()=>{AP.fs=Math.max(13,AP.fs-1);applyAP()};
$('#apHc').onchange=e=>{AP.hc=e.target.checked;applyAP()};$('#apNi').onchange=e=>{AP.ni=e.target.checked;applyAP()};
$('#apR').onclick=()=>{Object.assign(AP,{fs:16,hc:false,ni:false});$('#apHc').checked=false;$('#apNi').checked=false;applyAP()};
$('#apHc').checked=AP.hc;$('#apNi').checked=AP.ni;applyAP();

// ---------- VISITOR PAGE CONTENT (from the scientific affairs page on uowa.edu.iq) ----------
const SITE=SEED.SITE;let slI=0,slTimer=null;
function renderSite(){const C=S.content;
$('#slides').innerHTML=SITE.slides.map((s,i)=>`<div class="slide ${i===slI?'on':''}" style="background-image:url('${s.img}')" role="img" aria-label="${esc(s.t)}"></div>`).join('');
$('#slD').innerHTML=SITE.slides.map((s,i)=>`<button role="tab" aria-selected="${i===slI}" aria-label="الشريحة ${i+1}" data-sl="${i}"></button>`).join('');setSlide(slI);
$('#cBand').innerHTML=C.site.counters.map(c=>`<div class="cn"><b data-count="${c.v}">${c.v}</b><span>${esc(c.l)}</span></div>`).join('');
const A=SITE.about;$('#pAbout').innerHTML=`<div><p style="font-size:16.5px;margin-top:0">${esc(A.brief)}</p><div class="vm"><div style="background:var(--nv)"><b>الرؤية</b>${esc(A.vision)}</div><div style="background:var(--bl)"><b>الرسالة</b>${esc(A.mission)}</div></div></div>
<div class="panel"><div class="tabs" role="tablist" id="abT"><button role="tab" data-t="g" aria-selected="true">الأهداف</button><button role="tab" data-t="m" aria-selected="false">المهام والواجبات</button></div><ol id="abL">${A.goals.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></div>`;
$('#abT').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;$$('#abT button').forEach(x=>x.setAttribute('aria-selected',x===b));$('#abL').innerHTML=(b.dataset.t==='g'?A.goals:A.tasks).map(x=>`<li>${esc(x)}</li>`).join('')};
$('#pPlat').innerHTML=SITE.platforms.map(p=>`<a class="plat" href="${esc(p.u)}" ${p.u.startsWith('#')?'':'target="_blank" rel="noopener"'}><img src="${p.i}" alt=""><b>${esc(p.t)}</b><span>${p.u.startsWith('#')?'داخل هذه المنصة':'فتح'}</span></a>`).join('');
$('#pUnits').innerHTML=SITE.units.map(u=>`<a class="ucard" href="${esc(u.u)}" target="_blank" rel="noopener"><span class="ux">${esc(u.c)}</span><span><span class="note">وحدة بحثية</span><b style="display:block">${esc(u.t)}</b></span></a>`).join('');
$('#pSNews').innerHTML=SITE.news.map(n=>`<a class="sn" href="${esc(n.u)}" target="_blank" rel="noopener"><img src="${n.img}" alt="" loading="lazy"><div><span class="note">${esc(n.d)}</span><b>${esc(n.t)}</b></div></a>`).join('');
$('#pGal').innerHTML=SITE.gallery.map((g,i)=>`<button data-gal="${g}" aria-label="عرض الصورة ${i+1}"><img src="${g}" alt="" loading="lazy"></button>`).join('');
$('#pGuides').innerHTML=SITE.guides.map((g,i)=>`<details ${i===0?'open':''}><summary>${esc(g.g)}<span>${g.f.length} ملف</span></summary><div class="fl2">${g.f.map(f=>`<a href="${esc(f.u)}" target="_blank" rel="noopener">${ic('file')}${esc(f.n)} <span class="note" style="margin-inline-start:auto">PDF</span></a>`).join('')}</div></details>`).join('');
observeCounts()}
function setSlide(i){slI=(i+SITE.slides.length)%SITE.slides.length;$$('#slides .slide').forEach((s,k)=>s.classList.toggle('on',k===slI));$$('#slD button').forEach((b,k)=>b.setAttribute('aria-selected',k===slI));
const t=SITE.slides[slI].t,hl=SITE.slides[slI].hl;$('#slT').innerHTML=hl&&t.includes(hl)?esc(t).replace(esc(hl),`<span>${esc(hl)}</span>`):esc(t)}
function autoSlide(on){clearInterval(slTimer);if(on&&!matchMedia('(prefers-reduced-motion: reduce)').matches)slTimer=setInterval(()=>setSlide(slI+1),6500)}
$('#slN').onclick=()=>{setSlide(slI+1);autoSlide(true)};$('#slP').onclick=()=>{setSlide(slI-1);autoSlide(true)};
$('#slD').onclick=e=>{const b=e.target.closest('[data-sl]');if(b){setSlide(+b.dataset.sl);autoSlide(true)}};
$('.slider').addEventListener('mouseenter',()=>autoSlide(false));$('.slider').addEventListener('mouseleave',()=>autoSlide(true));
$('.slider').addEventListener('keydown',e=>{if(e.key==='ArrowLeft')$('#slN').click();if(e.key==='ArrowRight')$('#slP').click()});autoSlide(true);
document.addEventListener('click',e=>{const g=e.target.closest('[data-gal]');if(g){$('#lbI').src=g.dataset.gal;$('#lb').classList.add('on');$('#lbX').focus()}});
$('#lbX').onclick=()=>$('#lb').classList.remove('on');$('#lb').onclick=e=>{if(e.target.id==='lb')$('#lb').classList.remove('on')};addEventListener('keydown',e=>{if(e.key==='Escape')$('#lb').classList.remove('on')});
let cObs=null;function observeCounts(){if(!('IntersectionObserver' in window)){countUp($('#portal'));return}cObs=cObs||new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){countUp(en.target);cObs.unobserve(en.target)}}),{threshold:.3});
$$('#portal .cband,#portal .stx').forEach(el=>{el.querySelectorAll('[data-count]').forEach(x=>x._done=0);cObs.observe(el)})}

// ---------- REGISTERS / EXPERTS / POLICIES ----------
function renderRegs(){const H=[];S.services.filter(s=>s.reg).forEach(s=>{const base=SEED.REGS.find(g=>g.k===s.reg);const ap=S.requests.filter(r=>r.status==='approved'&&r.svc===s.id);
const cols=s.regCols;const rows=(base?base.rows:[]).map(x=>({c:x,src:'سجل موثق'})).concat(ap.map(r=>({c:cols.map(c=>c==='_by'?r.by:c==='_col'?r.college:r.data[c]||''),src:r.no,demo:r.demo})));
H.push(`<div class="panel mt"><h3>${esc(s.regT)} <span class="tag">المؤشر ${esc(s.ind.join(' · '))}</span></h3><div class="tw"><table><thead><tr>${cols.map(c=>`<th>${esc(c==='_by'?'مقدم الطلب':c==='_col'?'الكلية':(s.f.find(f=>f.n===c)||{}).l||c)}</th>`).join('')}<th>المصدر</th></tr></thead><tbody>${rows.length?rows.map(x=>`<tr>${x.c.map(v=>`<td>${esc(v)}</td>`).join('')}<td>${esc(x.src)}${x.demo?' <span class="demo">تجريبي</span>':''}</td></tr>`).join(''):`<tr><td colspan="${cols.length+1}" class="note">تُضاف السجلات تلقائياً عند اعتماد طلبات «${esc(s.t)}».</td></tr>`}</tbody></table></div></div>`)});$('#regs').innerHTML=H.join('')}
function renderEx(){const ec=$('#ec'),cv=ec.value;ec.innerHTML='<option value="">كل الكليات</option>'+COLS().map(c=>`<option>${esc(c)}</option>`).join('');ec.value=cv;
const q=$('#eq').value.trim(),c=ec.value;const L=S.experts.filter(x=>x.pub!==false&&(!c||x.c.startsWith(c))&&(!q||(x.n+x.s+x.v+x.c).includes(q)));$('#exN').textContent=L.length+' خبيراً';$('#exG').innerHTML=L.map(expertCard).join('')||'<div class="empty">لا نتائج.</div>'}
$('#eq').oninput=renderEx;$('#ec').onchange=renderEx;
function renderPol(){$('#polG').innerHTML=S.policies.map(polCard).join('')}
// ---------- TABS helper ----------
function tabs(id,fn){const T=$('#'+id);T.onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;$$('#'+id+' button').forEach(x=>x.setAttribute('aria-selected',x===b));fn(b.dataset.t)};return()=>T.querySelector('[aria-selected=true]').dataset.t}
// ---------- CMS ----------
const cmsT=tabs('cmsTabs',renderCMS);
function renderCMS(t){t=t||cmsT();const B=$('#cmsB');const C=S.content;
if(t==='news'){B.innerHTML=`<div class="acts" style="margin-bottom:10px"><button class="btn g s" data-cn="new">${ic('plus')}خبر أو إعلان جديد</button></div><div class="tw"><table><thead><tr><th>العنوان</th><th>النوع</th><th>التاريخ</th><th>الحالة</th><th>مثبّت</th><th></th></tr></thead><tbody>${C.news.map(n=>`<tr><td><b>${esc(n.t)}</b></td><td>${esc(n.tag)}</td><td>${esc(n.date)}</td><td><span class="st ${n.st==='منشور'?'ok':'n'}">${esc(n.st)}</span></td><td>${n.pin?'نعم':'—'}</td><td class="acts"><button class="btn s o" data-cn="${n.id}">تعديل</button><button class="btn s ${n.st==='منشور'?'o':'b'}" data-pub="${n.id}">${n.st==='منشور'?'إلغاء النشر':'نشر'}</button><button class="btn s r" data-del="news:${n.id}">حذف</button></td></tr>`).join('')}</tbody></table></div>`}
else if(t==='hero'){B.innerHTML=`<form class="f panel" id="heroF"><label>العنوان الرئيسي<input name="t" value="${esc(C.hero.t)}" required></label><label>الكلمة المميزة بالخط الذهبي (جزء من العنوان)<input name="hl" value="${esc(C.hero.hl||'')}"></label><label>النص التعريفي<textarea name="s" required>${esc(C.hero.s)}</textarea></label>
<div class="row2"><label>بريد القسم<input name="mail" value="${esc(C.contact.mail)}" dir="ltr"></label><label>الهاتف<input name="tel" value="${esc(C.contact.tel)}"></label></div><div class="acts"><button class="btn g">حفظ ونشر</button><a class="btn o" href="#portal">معاينة الموقع العام</a></div></form>`;
$('#heroF').onsubmit=e=>{e.preventDefault();const F=new FormData(e.target);C.hero={t:F.get('t'),hl:F.get('hl'),s:F.get('s')};C.contact={mail:F.get('mail'),tel:F.get('tel')};audit('تعديل الواجهة الرئيسية','');save();renderPortal();toast('نُشر التعديل في الموقع العام')}}
else if(t==='experts'){B.innerHTML=`<div class="flt"><input type="search" id="cxq" placeholder="ابحث في الخبراء" aria-label="بحث"><button class="btn g s" data-cx="new">${ic('plus')}إضافة خبير</button></div><div class="tw"><table><thead><tr><th>الاسم</th><th>الكلية / القسم</th><th>التخصص</th><th>منشور</th><th></th></tr></thead><tbody id="cxb"></tbody></table></div>`;
const draw=()=>{const q=$('#cxq').value.trim();$('#cxb').innerHTML=S.experts.map((x,i)=>({x,i})).filter(o=>!q||(o.x.n+o.x.s+o.x.c).includes(q)).map(({x,i})=>`<tr><td><b>${esc(x.n)}</b><div class="note">${esc(x.t)}</div></td><td>${esc(x.c)}</td><td>${esc(x.s)}</td><td><label class="sw"><input type="checkbox" data-xpub="${i}" ${x.pub!==false?'checked':''} aria-label="منشور"><span></span></label></td><td class="acts"><button class="btn s o" data-cx="${i}">تعديل</button><button class="btn s r" data-del="exp:${i}">حذف</button></td></tr>`).join('')};$('#cxq').oninput=draw;draw()}
else if(t==='pol'){B.innerHTML=`<div class="acts" style="margin-bottom:10px"><button class="btn g s" data-cp="new">${ic('plus')}وثيقة جديدة</button></div><div class="tw"><table><thead><tr><th>الوثيقة</th><th>المؤشر</th><th>الحالة</th><th>النسخة الموقعة (PDF)</th><th></th></tr></thead><tbody>${S.policies.map((p,i)=>`<tr><td>${esc(p.t)}</td><td>${esc(p.i)}</td><td><select data-ps="${i}" class="inp" style="min-height:36px;padding:4px 8px">${['بانتظار المصادقة','بانتظار قرار مجلس الجامعة','منشور'].map(o=>`<option ${o===p.st?'selected':''}>${o}</option>`).join('')}</select></td><td><input type="file" accept=".pdf" data-pf="${i}" aria-label="رفع الملف"> ${p.file?'<div class="note">'+esc(p.file)+'</div>':''}</td><td><button class="btn s o" data-cp="${i}">تعديل</button></td></tr>`).join('')}</tbody></table></div><p class="note">رفع النسخة الموقعة يغيّر الحالة إلى «منشور» ويحتسبها في جاهزية المؤشرات.</p>`}
else if(t==='faq'){B.innerHTML=`<div class="acts" style="margin-bottom:10px"><button class="btn g s" data-cf="new">${ic('plus')}سؤال جديد</button></div>${C.faq.map((f,i)=>`<div class="panel" style="margin-bottom:8px"><b>${esc(f.q)}</b><p style="margin:6px 0">${esc(f.a)}</p><div class="acts"><button class="btn s o" data-cf="${i}">تعديل</button><button class="btn s r" data-del="faq:${i}">حذف</button></div></div>`).join('')}`}
else if(t==='svc'){B.innerHTML=`<div class="tw"><table><thead><tr><th>الخدمة</th><th>الوصف</th><th>مفعّلة</th><th></th></tr></thead><tbody>${S.services.map((s,i)=>`<tr><td><b>${esc(s.t)}</b><div class="note">المؤشر ${esc(s.ind.join(' · '))}</div></td><td>${esc(s.d)}</td><td><label class="sw"><input type="checkbox" data-son="${i}" ${s.on?'checked':''} aria-label="مفعّلة"><span></span></label></td><td><button class="btn s o" data-cs="${i}">تعديل</button></td></tr>`).join('')}</tbody></table></div>`}}
function formDlg(title,fields,vals,onSave){openDlg(`<h2 id="dlgT" style="font-size:20px;margin-bottom:12px">${title}</h2><form class="f" id="df">${fields.map(f=>f.ty==='ta'?`<label>${f.l}<textarea name="${f.n}" ${f.r?'required':''}>${esc(vals[f.n]||'')}</textarea></label>`:f.ty==='sel'?`<label>${f.l}<select name="${f.n}">${f.o.map(o=>`<option value="${esc(o[0]??o)}" ${(o[0]??o)===vals[f.n]?'selected':''}>${esc(o[1]??o)}</option>`).join('')}</select></label>`:f.ty==='chk'?`<label class="chk"><input type="checkbox" name="${f.n}" ${vals[f.n]?'checked':''}> ${f.l}</label>`:`<label>${f.l}<input name="${f.n}" type="${f.ty||'text'}" value="${esc(vals[f.n]||'')}" ${f.r?'required':''} ${f.ty==='email'?'dir="ltr"':''}></label>`).join('')}<div class="acts"><button class="btn g">حفظ</button><button type="button" class="btn o" id="dfc">إلغاء</button></div></form>`);
$('#dfc').onclick=closeDlg;$('#df').onsubmit=e=>{e.preventDefault();const F=new FormData(e.target);const o={};fields.forEach(f=>o[f.n]=f.ty==='chk'?F.get(f.n)==='on':String(F.get(f.n)||'').trim());if(onSave(o)!==false){save();closeDlg();render()}}}
$('#cmsB').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const C=S.content;
if(t.dataset.cn){const n=t.dataset.cn==='new'?null:C.news.find(x=>x.id===t.dataset.cn);formDlg(n?'تعديل خبر':'خبر أو إعلان جديد',[{n:'t',l:'العنوان',r:1},{n:'tag',l:'النوع',ty:'sel',o:['إعلان','خبر','ورشة','دعوة']},{n:'date',l:'التاريخ',ty:'date',r:1},{n:'b',l:'النص',ty:'ta',r:1},{n:'st',l:'الحالة',ty:'sel',o:['مسودة','منشور']},{n:'pin',l:'تثبيت في أعلى الأخبار',ty:'chk'}],n||{date:new Date().toISOString().slice(0,10),st:'مسودة',tag:'إعلان'},o=>{if(n)Object.assign(n,o);else C.news.unshift(Object.assign({id:uid()},o));audit(n?'تعديل خبر':'إضافة خبر',o.t);if(o.st==='منشور'&&(!n||n.st!=='منشور'))notifyNews(o);toast('حُفظ')})}
else if(t.dataset.pub){const n=C.news.find(x=>x.id===t.dataset.pub);n.st=n.st==='منشور'?'مسودة':'منشور';if(n.st==='منشور')notifyNews(n);audit('تغيير نشر خبر',n.t);save();render();toast(n.st==='منشور'?'نُشر في الموقع العام':'أُلغي النشر')}
else if(t.dataset.del){if(!t.dataset.c){t.dataset.c=1;t.textContent='تأكيد الحذف؟';setTimeout(()=>{if(t.isConnected){delete t.dataset.c;t.textContent='حذف'}},3500);return}const[k,i]=t.dataset.del.split(':');
if(k==='news')C.news=C.news.filter(x=>x.id!==i);if(k==='exp')S.experts.splice(+i,1);if(k==='faq')C.faq.splice(+i,1);audit('حذف محتوى',k);save();render();toast('حُذف')}
else if(t.dataset.cx){const i=t.dataset.cx,x=i==='new'?null:S.experts[+i];formDlg(x?'تعديل خبير':'إضافة خبير',[{n:'n',l:'الاسم',r:1},{n:'t',l:'اللقب العلمي',r:1},{n:'c',l:'الكلية / القسم',r:1},{n:'s',l:'التخصص الدقيق',r:1},{n:'v',l:'الخدمات المقدمة',ty:'ta',r:1}],x||{},o=>{if(x)Object.assign(x,o);else S.experts.unshift(Object.assign({pub:true},o));audit(x?'تعديل خبير':'إضافة خبير',o.n);toast('حُفظ في الدليل')})}
else if(t.dataset.cp){const i=t.dataset.cp,p=i==='new'?null:S.policies[+i];formDlg(p?'تعديل وثيقة':'وثيقة جديدة',[{n:'t',l:'العنوان',r:1},{n:'k',l:'النوع',ty:'sel',o:['سياسة','تعليمات','ضوابط','دليل','ميثاق','خطة']},{n:'i',l:'المؤشرات (مثال: 6-6-1 · 6-5-2)',r:1},{n:'u',l:'رابط الوثيقة على الموقع',ty:'url'}],p||{k:'سياسة'},o=>{if(p)Object.assign(p,o);else S.policies.push(Object.assign({st:'بانتظار المصادقة'},o));audit(p?'تعديل وثيقة':'إضافة وثيقة',o.t);toast('حُفظ')})}
else if(t.dataset.cf){const i=t.dataset.cf,f=i==='new'?null:C.faq[+i];formDlg(f?'تعديل سؤال':'سؤال جديد',[{n:'q',l:'السؤال',r:1},{n:'a',l:'الجواب',ty:'ta',r:1}],f||{},o=>{if(f)Object.assign(f,o);else C.faq.push(o);audit('تعديل الأسئلة الشائعة','');toast('حُفظ')})}
else if(t.dataset.cs){const s=S.services[+t.dataset.cs];formDlg('تعديل نص الخدمة',[{n:'t',l:'اسم الخدمة',r:1},{n:'d',l:'الوصف',ty:'ta',r:1}],s,o=>{Object.assign(s,o);audit('تعديل نص خدمة',o.t);toast('حُفظ')})}});
$('#cmsB').addEventListener('change',e=>{const t=e.target;
if(t.dataset.xpub){S.experts[+t.dataset.xpub].pub=t.checked;audit('نشر/إخفاء خبير',S.experts[+t.dataset.xpub].n)}
else if(t.dataset.son){S.services[+t.dataset.son].on=t.checked;audit('تفعيل/إيقاف خدمة',S.services[+t.dataset.son].t)}
else if(t.dataset.ps){S.policies[+t.dataset.ps].st=t.value;audit('تغيير حالة وثيقة',S.policies[+t.dataset.ps].t)}
else if(t.dataset.pf&&t.files[0]){const p=S.policies[+t.dataset.pf];p.file=t.files[0].name;p.st='منشور';audit('رفع نسخة موقعة',p.t);notify(S.users.filter(u=>u.active&&['qa','asst','pres','sci'].includes(u.role)),'policy',{t:p.t},'policies')}
else return;save();render();toast('حُفظ')});
function notifyNews(n){notify(S.users.filter(u=>u.active&&u.role!=='external'),'news',{t:n.t},'')}
// ---------- USERS & PERMISSIONS ----------
const usrT=tabs('usrTabs',renderUsers);
function renderUsers(t){t=t||usrT();const B=$('#usrB');
if(t==='dist'){const R=Object.keys(ROLES).filter(r=>r!=='guest');const tot=S.users.length,act=S.users.filter(u=>u.active).length;
B.innerHTML=kp([[tot,'حساباً','k4'],[act,'فعّالاً','k3'],[S.users.filter(u=>u.role==='external').length,'جهة وفرداً من خارج الجامعة','k1'],[S.users.filter(u=>!u.last).length,'لم يدخلوا بعد','k5']])+
`<p class="note">لكل صفة بطاقة: عدد حساباتها وأعضاؤها. اضغط «إضافة حساب» لإنشاء حساب بهذه الصفة مباشرة، أو «الصلاحيات» لتعديل ما تراه وتفعله.</p><div class="rc2">${R.map(r=>{const M=S.users.filter(u=>u.role===r);return `<div class="rcard"><div class="acts" style="justify-content:space-between"><b>${ROLES[r]}</b><b class="c">${M.length}</b></div>
<div class="mem">${M.slice(0,6).map(u=>`<span title="${esc(u.email)}" style="${u.active?'':'opacity:.5;text-decoration:line-through'}">${esc(u.name)}</span>`).join('')||'<span class="note">لا حسابات</span>'}${M.length>6?`<span>+${M.length-6}</span>`:''}</div>
<div class="note">${(S.perms[r]||[]).length} صلاحية</div><div class="acts"><button class="btn s g" data-addrole="${r}">${ic('plus')}إضافة حساب</button><button class="btn s o" data-goperm="1">الصلاحيات</button></div></div>`}).join('')}</div>`;return}
if(t==='bulk'){B.innerHTML=`<div class="two"><div class="panel bulk"><h3>إضافة دفعة حسابات</h3><p class="note">سطر لكل حساب: الاسم، البريد، الصفة، الكلية (اختيارية). الصفات المقبولة: ${Object.entries(ROLES).filter(([k])=>k!=='guest').map(([k,v])=>`<code>${k}</code> (${v})`).join('، ')}</p>
<textarea id="bk" placeholder="م.د. أحمد علي، ahmed.ali@uowa.edu.iq، college، كلية الهندسة&#10;م. زينب حسن، zainab.h@uowa.edu.iq، researcher، كلية الصيدلة"></textarea>
<label class="chk mt"><input type="checkbox" id="bkInv" checked> إرسال دعوة بالبريد لكل حساب</label><div class="acts mt"><button class="btn b" id="bkP">معاينة</button><button class="btn g" id="bkC" disabled>إنشاء الحسابات</button><button class="btn ghost s" id="bkEx">املأ بمثال مقترح</button></div></div>
<div class="panel"><h3>المعاينة</h3><div id="bkR"><div class="empty">الصق القائمة ثم اضغط «معاينة».</div></div></div></div>`;
let rows=[];const parse=()=>{const roleBy=Object.fromEntries(Object.entries(ROLES).flatMap(([k,v])=>[[k,k],[v,k]]));rows=$('#bk').value.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const p=l.split(/[,،\t]/).map(x=>x.trim());const o={name:p[0]||'',email:(p[1]||'').toLowerCase(),role:roleBy[p[2]]||p[2]||'',college:p[3]||''};
o.err=!o.name?'الاسم ناقص':!validEmail(o.email)?'البريد غير صحيح':!ROLES[o.role]||o.role==='guest'?'الصفة غير معروفة':o.role!=='external'&&!UOWA(o.email)?'الحسابات الداخلية ببريد @uowa.edu.iq فقط':S.users.some(u=>u.email.toLowerCase()===o.email)?'البريد مسجل مسبقاً':SCOPED.includes(o.role)&&!SEED.COLS.includes(o.college)?'اختر كلية صحيحة لهذه الصفة':'';return o});
const ok=rows.filter(r=>!r.err).length;$('#bkR').innerHTML=rows.length?`<p><b>${ok}</b> صالح من ${rows.length}</p><div class="tw"><table><thead><tr><th>الاسم</th><th>البريد</th><th>الصفة</th><th>الحالة</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.name)}</td><td dir="ltr" style="text-align:right">${esc(r.email)}</td><td>${esc(ROLES[r.role]||r.role)}${r.college?' · '+esc(r.college):''}</td><td>${r.err?`<span class="st r">${esc(r.err)}</span>`:'<span class="st ok">جاهز</span>'}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">لا أسطر.</div>';$('#bkC').disabled=!ok};
$('#bkP').onclick=parse;$('#bkEx').onclick=()=>{$('#bk').value='م.د. أحمد علي، ahmed.ali.demo@uowa.edu.iq، college، كلية الهندسة\nم. زينب حسن، zainab.demo@uowa.edu.iq، researcher، كلية الصيدلة\nدائرة بيئة كربلاء، env.karbala.demo@gmail.com، external';parse()};
$('#bkC').onclick=()=>{let n=0;rows.filter(r=>!r.err).forEach(r=>{const nu={id:'u'+uid(),name:r.name,email:r.email,role:r.role,college:SCOPED.includes(r.role)||r.role==='researcher'?r.college:'',active:true,created:now(),prefs:{inapp:true,email:true}};S.users.push(nu);if($('#bkInv').checked)invite(nu);n++});audit('إنشاء دفعة حسابات ('+n+')','');save();render();toast('أُنشئ '+n+' حساباً'+($('#bkInv').checked?' وأُرسلت الدعوات':''))};return}

if(t==='list'){B.innerHTML=`<div class="flt"><input type="search" id="uq" placeholder="ابحث بالاسم أو البريد" aria-label="بحث"><select id="ur" aria-label="الصفة"><option value="">كل الصفات</option>${Object.entries(ROLES).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></div><div class="tw"><table><thead><tr><th>المستخدم</th><th>البريد</th><th>الصفة</th><th>الكلية</th><th>الحالة</th><th>آخر دخول</th><th></th></tr></thead><tbody id="ub"></tbody></table></div>`;
const draw=()=>{const q=$('#uq').value.trim(),r=$('#ur').value;$('#ub').innerHTML=S.users.filter(u=>(!q||(u.name+u.email).includes(q))&&(!r||u.role===r)).map(u=>`<tr><td><div style="display:flex;gap:8px;align-items:center"><span class="av" style="width:30px;height:30px;font-size:13px;background:${u.active?'var(--nv)':'#9aa3ae'}">${esc(u.name[0]||'؟')}</span><b>${esc(u.name)}</b>${u.demoLogin&&u.demo?' <span class="demo">تجريبي</span>':''}</div></td><td dir="ltr" style="text-align:right">${esc(u.email)}</td><td>${ROLES[u.role]}</td><td>${esc(u.college||u.org||'—')}</td><td><span class="st ${u.active?'ok':'r'}">${u.active?'فعّال':'موقوف'}</span></td><td>${u.last?ago(u.last):'لم يدخل بعد'}</td><td class="acts"><button class="btn s o" data-ue="${u.id}">تعديل</button><button class="btn s ${u.active?'r':'b'}" data-ua="${u.id}" ${u.id===S.session?'disabled':''}>${u.active?'إيقاف':'تفعيل'}</button><button class="btn s ghost" data-ui="${u.id}">${ic('mail')}دعوة</button></td></tr>`).join('')};$('#uq').oninput=draw;$('#ur').onchange=draw;draw()}
else{const R=Object.keys(ROLES);B.innerHTML=`<p class="note">تُسند الصلاحيات للصفة، فيرثها كل حساب بهذه الصفة. صلاحية «إنشاء الحسابات» لمدير النظام مقفلة حتى لا يُغلق النظام على نفسه.</p><div class="tw"><table class="pm"><thead><tr><th>الصلاحية</th>${R.map(r=>`<th style="white-space:normal;font-size:12px;min-width:84px">${ROLES[r]}</th>`).join('')}</tr></thead><tbody>${Object.entries(PERMS).map(([p,l])=>`<tr><td><b>${l}</b></td>${R.map(r=>`<td><label class="sw"><input type="checkbox" data-pm="${r}:${p}" ${(S.perms[r]||[]).includes(p)?'checked':''} ${(r==='admin'||r==='qa')&&p==='users'?'disabled':''} aria-label="${l} – ${ROLES[r]}"><span></span></label></td>`).join('')}</tr>`).join('')}</tbody></table></div>`}}
$('#usrB').addEventListener('change',e=>{const t=e.target;if(!t.dataset.pm)return;const[r,p]=t.dataset.pm.split(':');const L=S.perms[r]=S.perms[r]||[];if(t.checked){if(!L.includes(p))L.push(p)}else S.perms[r]=L.filter(x=>x!==p);audit((t.checked?'منح':'سحب')+' صلاحية: '+PERMS[p],ROLES[r]);save();renderNav();toast('حُدّثت صلاحيات '+ROLES[r])});
function userForm(u,defRole){formDlg(u?'تعديل حساب':'إنشاء حساب جديد',[{n:'name',l:'الاسم واللقب العلمي',r:1},{n:'email',l:'البريد الإلكتروني',ty:'email',r:1},{n:'role',l:'الصفة',ty:'sel',o:Object.entries(ROLES)},{n:'college',l:'الكلية (لرئيس القسم والعميد والتدريسي)',ty:'sel',o:[['','—']].concat(SEED.COLS.map(c=>[c,c]))},...Object.entries(PERMS).map(([p,l])=>({n:'x_'+p,l:'صلاحية إضافية لهذا الحساب: '+l,ty:'chk'})),...(u?[]:[{n:'invite',l:'إرسال دعوة بالبريد الآن',ty:'chk'}])],u?Object.assign({},u,Object.fromEntries((u.extra||[]).map(p=>['x_'+p,true]))):{role:defRole||'researcher',invite:true},o=>{const extra=Object.keys(PERMS).filter(p=>o['x_'+p]&&!(S.perms[o.role]||[]).includes(p));
const em=o.email.toLowerCase();if(!validEmail(em)){toast('البريد غير صحيح');return false}if(S.users.some(x=>x.email.toLowerCase()===em&&x!==u)){toast('البريد مستخدم لحساب آخر');return false}
if(o.role!=='external'&&!UOWA(em)){toast('الحسابات الداخلية حصراً ببريد جامعة وارث الأنبياء @uowa.edu.iq');return false}
if(SCOPED.includes(o.role)&&!o.college){toast('اختر الكلية لهذه الصفة');return false}
if(u){if(u.id===S.session&&o.role!==u.role&&u.role==='admin'){toast('لا يمكنك تغيير صفتك كمدير للنظام');return false}Object.assign(u,{name:o.name,email:em,role:o.role,college:o.college,extra});audit('تعديل حساب',em);toast('حُفظ الحساب')}
else{const nu={id:'u'+uid(),name:o.name,email:em,role:o.role,college:o.college,extra,active:true,created:now(),prefs:{inapp:true,email:true}};S.users.push(nu);audit('إنشاء حساب: '+ROLES[o.role],em);if(o.invite)invite(nu);toast(o.invite?'أُنشئ الحساب وأُرسلت الدعوة إلى '+em:'أُنشئ الحساب')}})}
function invite(u){mail(u.email,'invite',{name:u.name,role:ROLES[u.role]});u.invited=now();audit('إرسال دعوة',u.email)}
$('#newU').onclick=()=>userForm(null);
$('#usrB').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
if(t.dataset.ue)userForm(user(t.dataset.ue));
else if(t.dataset.addrole)userForm(null,t.dataset.addrole);
else if(t.dataset.goperm){$('#usrTabs [data-t=perm]').click()}
else if(t.dataset.ua){const u=user(t.dataset.ua);u.active=!u.active;audit((u.active?'تفعيل':'إيقاف')+' حساب',u.email);save();renderUsers();toast((u.active?'فُعّل':'أُوقف')+' حساب '+u.name)}
else if(t.dataset.ui){const u=user(t.dataset.ui);invite(u);save();toast('أُرسلت الدعوة إلى '+u.email+' (تظهر في البريد الصادر)')}});
// ---------- NOTIFICATIONS VIEW ----------
const ntT=tabs('ntTabs',renderNt);
function renderNt(t){t=t||ntT();const B=$('#ntB');
if(t==='in'){const L=myNotifs();B.innerHTML=L.length?`<div class="acts" style="margin-bottom:10px"><button class="btn s o" id="ra2">تعليم الكل كمقروء</button></div><div class="panel" style="padding:0">${L.map(n=>`<a class="ni ${n.read?'r':'u'}" href="${n.link?'#'+n.link:'#notifs'}" data-nid="${n.id}"><span class="d"></span><span><b>${esc(n.t)}</b><p>${esc(n.body)}</p><span class="note">${fd(n.at)}</span></span></a>`).join('')}</div>`:'<div class="empty">لا إشعارات.</div>';const ra=$('#ra2');if(ra)ra.onclick=()=>{L.forEach(n=>n.read=true);save();renderTop();renderNt()}}
else if(t==='out'){const all=has('workflow')||has('users');const L=S.outbox.filter(m=>all||m.to===me().email);
B.innerHTML=`<p class="note">${all?'كل الرسائل التي أرسلتها المنصة.':'الرسائل المرسلة إلى بريدك.'} في التشغيل الفعلي تُرسل عبر خادم بريد الجامعة؛ في هذه النسخة تظهر هنا ويمكن فتحها في برنامج البريد.</p>${L.length?`<div class="tw"><table><thead><tr><th>إلى</th><th>الموضوع</th><th>الوقت</th><th></th></tr></thead><tbody>${L.slice(0,200).map(m=>`<tr><td dir="ltr" style="text-align:right">${esc(m.to)}</td><td>${esc(m.subject)}</td><td>${ago(m.at)}</td><td><button class="btn s o" data-mv="${m.id}">عرض</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">لا رسائل.</div>'}`}
else{if(!has('workflow')){B.innerHTML='<div class="empty">تعديل القوالب لقسم الشؤون العلمية ومدير النظام.</div>';return}
B.innerHTML=`<p class="note">المتغيرات المتاحة: {name} {no} {svc} {stage} {note} {by} {college} {role} {code} {t}</p>`+Object.entries(S.tpl).map(([k,v])=>`<form class="panel f mt" data-tk="${k}" style="max-width:none"><h3 style="margin:0">${esc(v.l)}</h3><label>الموضوع<input name="s" value="${esc(v.s)}"></label><label>نص البريد<textarea name="b">${esc(v.b)}</textarea></label><div class="acts"><button class="btn s g">حفظ القالب</button></div></form>`).join('')}}
$('#ntB').addEventListener('click',e=>{const b=e.target.closest('[data-mv]');if(!b)return;const m=S.outbox.find(x=>x.id===b.dataset.mv);
openDlg(`<h2 id="dlgT" style="font-size:19px;margin-bottom:10px">${ic('mail')} رسالة بريد</h2><div class="mail"><div class="mh">من: <span dir="ltr">sci@uowa.edu.iq</span> · إلى: <span dir="ltr">${esc(m.to)}</span><br>${fd(m.at)}<br><b>${esc(m.subject)}</b></div><div class="mb2">${esc(m.body)}</div></div><div class="acts mt"><a class="btn" href="mailto:${encodeURIComponent(m.to)}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}">فتح في برنامج البريد</a></div>`)});
$('#ntB').addEventListener('submit',e=>{const f=e.target.closest('[data-tk]');if(!f)return;e.preventDefault();const F=new FormData(f);Object.assign(S.tpl[f.dataset.tk],{s:F.get('s'),b:F.get('b')});audit('تعديل قالب بريد',S.tpl[f.dataset.tk].l);save();toast('حُفظ القالب')});
// ---------- PROFILE ----------
function renderProfile(){const u=me();$('#profB').innerHTML=`<div class="two"><form class="panel f" id="pf" style="max-width:none"><h3>بيانات الحساب</h3><label>الاسم<input name="name" value="${esc(u.name)}" required></label><label>البريد<input value="${esc(u.email)}" disabled dir="ltr"></label><div class="row2"><label>الصفة<input value="${ROLES[u.role]}" disabled></label><label>الكلية<input value="${esc(u.college||'—')}" disabled></label></div><div class="acts"><button class="btn g">حفظ</button></div></form>
<div class="panel"><h3>تفضيلات الإشعار</h3><label class="acts" style="justify-content:space-between;margin-bottom:10px"><span>إشعارات داخل المنصة</span><span class="sw"><input type="checkbox" id="pIn" ${u.prefs.inapp!==false?'checked':''}><span></span></span></label><label class="acts" style="justify-content:space-between"><span>إشعارات بالبريد الإلكتروني</span><span class="sw"><input type="checkbox" id="pEm" ${u.prefs.email!==false?'checked':''}><span></span></span></label>
<h3 class="mt">صلاحياتي</h3>${(S.perms[u.role]||[]).map(p=>`<span class="st i" style="margin:2px">${PERMS[p]}</span>`).join('')||'<span class="note">لا صلاحيات إضافية</span>'}</div></div>`;
$('#pf').onsubmit=e=>{e.preventDefault();u.name=new FormData(e.target).get('name');audit('تعديل الملف الشخصي',u.email);save();render();toast('حُفظ')};
$('#pIn').onchange=e=>{u.prefs.inapp=e.target.checked;save();toast('حُفظ')};$('#pEm').onchange=e=>{u.prefs.email=e.target.checked;save();toast('حُفظ')}}
// ---------- ADMIN ----------
const admT=tabs('admTabs',renderAdmin);
function renderAdmin(t){t=t||admT();const A=$('#adm');const RO=Object.entries(ROLES).filter(([k])=>!['researcher','external','qa','admin'].includes(k));
if(t==='wf'){if(!has('workflow')){A.innerHTML='<div class="empty">لا تملك صلاحية تعديل المسارات.</div>';return}A.innerHTML=S.services.map((s,si)=>`<div class="panel" style="margin-bottom:10px"><div class="vh" style="margin-bottom:6px"><h3 style="margin:0">${esc(s.t)}</h3><span class="note">المجموع ${s.sla.reduce((a,b)=>a+b,0)} يوم</span></div>
<div class="acts">${s.stages.map((x,i)=>`<span style="display:inline-flex;gap:4px;align-items:center;background:var(--pn);border-radius:12px;padding:4px 6px"><b>${i+1}</b><select class="inp" style="min-height:34px;padding:2px 6px;width:auto" data-st="${si}:${i}" aria-label="الجهة ${i+1}">${RO.map(([k,v])=>`<option value="${k}" ${k===x?'selected':''}>${v}</option>`).join('')}</select><input class="inp" type="number" min="1" max="30" value="${s.sla[i]}" data-sla="${si}:${i}" style="width:64px;min-height:34px;padding:2px 6px" aria-label="المدة بالأيام"> يوم<button class="btn r s" data-delst="${si}:${i}" ${s.stages.length<2?'disabled':''} aria-label="حذف المرحلة">×</button></span>`).join('')}<button class="btn o s" data-addst="${si}">+ مرحلة</button></div></div>`).join('')}
else if(t==='aud'){if(!has('export')){A.innerHTML='<div class="empty">لا تملك صلاحية عرض سجل التدقيق.</div>';return}A.innerHTML=S.audit.length?`<div class="tw"><table><thead><tr><th>الوقت</th><th>المستخدم</th><th>الصفة</th><th>الإجراء</th><th>المرجع</th></tr></thead><tbody>${S.audit.slice(0,300).map(a=>`<tr><td>${fd(a.at)}</td><td>${esc(a.who)}</td><td>${ROLES[a.role]||'—'}</td><td>${esc(a.act)}</td><td>${esc(a.ref)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty">لا إجراءات بعد.</div>'}
else{if(!has('export')){A.innerHTML='<div class="empty">لا تملك صلاحية التصدير.</div>';return}A.innerHTML=`<div class="grid"><div class="card"><h3>تصدير الطلبات (CSV)</h3><p class="m">يفتح في Excel لإعداد تقارير الاعتماد.</p><button class="btn" id="xc">تنزيل CSV</button></div>
<div class="card"><h3>نسخة احتياطية كاملة (JSON)</h3><p class="m">الطلبات والحسابات والصلاحيات والمحتوى والإشعارات وسجل التدقيق.</p><button class="btn" id="xj">تنزيل النسخة</button></div>
<div class="card"><h3>استعادة نسخة احتياطية</h3><input type="file" accept=".json" id="ij" aria-label="ملف النسخة"></div>
<div class="card"><h3>إعادة البيانات التجريبية</h3><p class="m">يحذف كل ما أُدخل في هذا المتصفح ويعيد البيانات النموذجية.</p><button class="btn r" id="rs">إعادة الضبط</button></div></div>`;
const dl=(n,t,m)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:m}));a.download=n;a.click()};
$('#xc').onclick=()=>{const rows=[['رقم الطلب','الخدمة','المؤشر','مقدم الطلب','الكلية','تاريخ التقديم','الحالة','تجريبي']].concat(S.requests.map(r=>[r.no,svc(r.svc).t,svc(r.svc).ind.join(' '),r.by,r.college,fd(r.created),stLabel(r),r.demo?'نعم':'']));dl('طلبات_الشؤون_العلمية.csv','﻿'+rows.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n'),'text/csv');audit('تصدير CSV','')};
$('#xj').onclick=()=>{dl('نسخة_منصة_الشؤون_العلمية.json',JSON.stringify(S,null,1),'application/json');audit('نسخة احتياطية','')};
$('#ij').onchange=async e=>{try{const x=JSON.parse(await e.target.files[0].text());if(!x.services||!x.requests||!x.users)throw 0;const s=S.session;S=x;S.session=s;save();render();toast('تمت الاستعادة')}catch(_){toast('الملف غير صالح')}};
$('#rs').onclick=()=>{if(!$('#rs').dataset.c){$('#rs').dataset.c=1;$('#rs').textContent='اضغط مرة أخرى للتأكيد';return}const s=S.session;S=fresh();S.session=user(s)?s:null;save();location.hash=S.session?'my':'p-top';render();toast('أُعيدت البيانات التجريبية')}}}
$('#adm').addEventListener('change',e=>{const t=e.target;if(t.dataset.st){const[a,b]=t.dataset.st.split(':');S.services[a].stages[b]=t.value;audit('تعديل مسار',S.services[a].t)}else if(t.dataset.sla){const[a,b]=t.dataset.sla.split(':');S.services[a].sla[b]=Math.max(1,+t.value||1);audit('تعديل مدة',S.services[a].t)}else return;save();toast('حُفظ التعديل')});
$('#adm').addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.addst){const s=S.services[t.dataset.addst];s.stages.push('sci');s.sla.push(3);audit('إضافة مرحلة',s.t)}else if(t.dataset.delst){const[a,b]=t.dataset.delst.split(':');const s=S.services[a];s.stages.splice(b,1);s.sla.splice(b,1);S.requests.forEach(r=>{if(r.svc===s.id&&r.stage>=s.stages.length)r.stage=s.stages.length-1});audit('حذف مرحلة',s.t)}else return;save();renderAdmin()});
// ---------- RENDER ----------
function renderTop(){const u=me();if(!u)return;$('#gBar').hidden=!isGuest();$('#user').hidden=isGuest();$('#bellW').hidden=isGuest();$('#uAv').textContent=u.name[0]||'؟';$('#uName').textContent=u.name;$('#uName2').textContent=u.name;$('#uRole').textContent=ROLES[u.role]+(SCOPED.includes(u.role)?' · '+u.college:'');$('#uMail').textContent=u.email;$('#sbRole').textContent=ROLES[u.role];
const n=myNotifs().filter(x=>!x.read).length;$('#bellN').hidden=!n;$('#bellN').textContent=n>9?'9+':n;renderNav();
$$('#snav a').forEach(a=>a.getAttribute('href')==='#'+location.hash.slice(1).split('/')[0]&&a.setAttribute('aria-current','page'))}
function render(){renderPortal();renderSite();renderTrack();renderGuides();if(me()){renderTop();renderServices();renderMine();renderInbox();renderMy();if(has('dash_all'))renderDash();if(has('ratify')||has('dash_all'))renderRatif();renderRegs();renderEx();renderPol();if(has('content'))renderCMS();if(has('users'))renderUsers();renderNt();renderProfile();if(has('workflow')||has('export'))renderAdmin()}rerenderStats();route()}
render();
})();
