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
$('#ratB').innerHTML=kp([[c.ok+'/'+c.n,'مؤشرات مطابقة كلياً','k4'],[done+'/'+L.length,'وثائق مكتملة المصادقة','k3'],[L.filter(x=>!x.done&&x.stage>=2).length,'بانتظار المساعد أو الرئيس','k1'],[L.filter(x=>!x.done&&x.ev).length,'دليل مرفوع بانتظار التأكيد','k5'],[c.pct+'%','الجاهزية','k2']])+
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
