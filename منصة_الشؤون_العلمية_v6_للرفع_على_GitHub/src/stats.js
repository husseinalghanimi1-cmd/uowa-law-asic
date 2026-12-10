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
