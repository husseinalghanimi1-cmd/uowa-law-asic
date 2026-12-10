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
