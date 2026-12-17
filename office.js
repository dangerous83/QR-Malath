import {state,t,name,esc,$,icon,api,dialog,sheet,languages,logo,address,notify,download} from './ui.js'
import {codes,media,defaults,builtIn,supportedUrl,external} from './catalog.js'
import {drawQR,share,zipAll,printNote} from './print.js'
const pages=['codes','analytics','registrations']
const labels=()=>[t('QR library','مكتبة الرموز'),t('Analytics','التحليلات'),t('Registrations','التسجيلات')]
function close(){
  if(sheet.querySelector('#feedback'))document.body.append($('#feedback'))
  sheet.close();sheet.replaceChildren()
}
function login(){
  $('#office').innerHTML=`<form class="login content"><span class="symbol">${icon('LockKeyhole',30)}</span>
    <h2>${t('Staff sign in','دخول الموظفين')}</h2>
    <p class="muted">${t('Manage Helmet Zone links, scans and registrations.','إدارة روابط هيلمت زون وعمليات المسح والتسجيلات.')}</p>
    <input hidden name="username" value="Malath" autocomplete="username">
    <label>${t('Admin access key','مفتاح الدخول')}<input name="key" type="password" autocomplete="current-password" required dir="ltr"></label>
    <p class="error" role="alert"></p>
    <button class="btn red wide">${t('Sign in','تسجيل الدخول')}</button></form>`
  $('.login').onsubmit=async e=>{
    e.preventDefault()
    try{
      await api('login',{key:e.target.elements.key.value})
      Object.assign(state,await api('info'))
      await showAdmin()
    }catch{$('.login .error').textContent=t('Unable to sign in. Check the key or try again later.','تعذر تسجيل الدخول. تحقق من المفتاح أو حاول لاحقاً.')}
  }
}
export async function showAdmin(page='codes'){
  if(!pages.includes(page))page='codes'
  $('#app').innerHTML=`<header><div class="wrap top">${logo()}<a href="/" class="inline back">${icon('ArrowLeft',16)} ${t('Helmet Zone','هيلمت زون')}</a><div class="head-actions">${languages()}${state.admin?`<button class="control" id="logout" aria-label="${t('Sign out','تسجيل الخروج')}">${icon('LogOut',17)}</button>`:''}</div></div></header><main id="office" class="wrap"></main>`
  if(!state.admin)return login()
  $('#logout').onclick=async()=>{
    try{await api('logout',{});state.admin=false;location.replace('/')}catch{notify(t('Sign out failed','تعذّر تسجيل الخروج'))}
  }
  $('#office').innerHTML=`<div class="eyebrow"><i class="stripes"></i>${t('Helmet Zone • Administration','هيلمت زون • الإدارة')}</div><div class="tabs">${pages.map((id,i)=>`<a href="#admin/${id}" class="inline ${page===id?'active':''}">${icon(['QrCode','ChartColumn','Users'][i],18)}${labels()[i]}</a>`).join('')}</div><section id="screen"></section>`
  const root=$('#screen')
  root.innerHTML=`<p class="muted" role="status">${t('Loading…','جار التحميل…')}</p>`
  try{
    if(page==='codes')await library(root)
    if(page==='analytics')await analytics(root)
    if(page==='registrations')await leads(root)
  }catch(e){
    if(e.message==='login'){state.admin=false;return showAdmin()}
    root.innerHTML=`<p class="error">${t('Could not load this section.','تعذّر تحميل هذا القسم.')}</p><button class="control retry">${t('Retry','إعادة المحاولة')}</button>`
    root.querySelector('.retry').onclick=()=>showAdmin(page)
  }
}
function edit(id){
  const value=state.links[id]
  const help=media.includes(id)?t('Use a direct video or audio URL, YouTube or Vimeo.','أدخل رابط ملف فيديو أو صوت مباشراً أو رابط يوتيوب أو فيميو.'):external.includes(id)?t('Use the official HTTPS address.','استخدم الرابط الرسمي الآمن.'):t('Leave blank to use the built-in page. An external link replaces it.','اتركه فارغاً لاستخدام الصفحة المدمجة أو ضع رابطاً خارجياً بدلاً منها.')
  dialog(name(id),`<form class="content" id="edit">
    <div class="muted">${t('Permanent QR link','رابط الرمز الدائم')}<div class="short-url" dir="ltr">${esc(address(id))}</div></div>
    <label>${media.includes(id)?t('Media URL','رابط الوسائط'):t('Destination','الوجهة')}<input type="url" name="value" dir="ltr" value="${esc(value)}" maxlength="1800" placeholder="https://" ${external.includes(id)?'required':''}></label>
    <p class="muted">${help}</p>
    <p role="alert" class="error"></p>
    <div class="bar"><button type="button" class="control" id="restore">${t('Restore default','استعادة الأصل')}</button><button class="btn red">${t('Save changes','حفظ التغييرات')}</button></div>
    </form>`)
  const form=$('#edit')
  $('#restore').onclick=()=>form.elements.value.value=defaults[id]
  form.onsubmit=async e=>{
    e.preventDefault()
    const url=form.elements.value.value.trim()
    const error=form.querySelector('.error')
    if(!supportedUrl(id,url)) {error.textContent=t('Use a valid HTTPS destination.','أدخل رابطاً صالحاً يبدأ بـ HTTPS.');return}
    const save=form.querySelector('.red')
    save.disabled=true
    try{
      const info=await api('edit',{id,value:url,previous:value})
      state.links=info.links
      if(form.isConnected){close();await showAdmin('codes');notify(t('Changes saved','تم حفظ التغييرات'))}
    }catch(err){
      error.textContent=err.message==='conflict'?t('Link changed. Refresh before editing.','تم تحديث الرابط. أعد تحميل الصفحة.'):t('Unable to save. Check your session and try again.','تعذر الحفظ. تحقق من تسجيل الدخول.')
    }finally{save.disabled=false}
  }
}
async function library(root){
  root.innerHTML=`<div class="bar"><h2>${t('9 campaign codes','٩ رموز للحملة')}</h2><button class="control" id="zip">${icon('Download',17)}${t('Download all • ZIP','تنزيل الكل • ZIP')}</button></div>${printNote()}
    <div class="codes">${codes.map(id=>`<article class="codebox">
    <div class="bar"><div class="qr thumb" data-qr="${id}"></div><span class="pill">${media.includes(id)&&!state.links[id]?t('Awaiting media','بانتظار الوسائط'):id==='master'?t('Master','الرئيسي'):t('Direct','مباشر')}</span></div>
    <h3>${name(id)}</h3><div class="muted" dir="ltr">/q/${id}</div>
    <div class="dest" dir="ltr">${esc(state.links[id]||builtIn(id))}</div>
    <div class="row"><button class="control" data-edit="${id}">${icon('Pencil',16)}${t('Edit','تعديل')}</button><button class="control" data-share="${id}">${icon('Download',16)}${t('Export','تصدير')}</button></div></article>`).join('')}</div>`
  root.querySelector('#zip').onclick=e=>zipAll(e.currentTarget)
  root.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>edit(b.dataset.edit))
  root.querySelectorAll('[data-share]').forEach(b=>b.onclick=()=>share(b.dataset.share))
  await Promise.all([...root.querySelectorAll('[data-qr]')].map(node=>drawQR(node,node.dataset.qr)))
}
async function analytics(root){
  const stats=await api('stats')
  if(!root.isConnected)return
  root.innerHTML=`<div class="bar"><h2>${t('Campaign activity','نشاط الحملة')}</h2><select class="range"><option value="7">${t('Last 7 days','آخر ٧ أيام')}</option><option value="30">${t('Last 30 days','آخر ٣٠ يوماً')}</option><option value="0">${t('All time','كل الفترات')}</option></select></div><div id="stats"></div>`
  function draw(){
    const days=Number($('.range').value)
    const today=Date.now()+14400000
    const iso=n=>new Date(today-n*86400000).toISOString().slice(0,10)
    const dates=days?Array.from({length:days},(_,i)=>iso(days-1-i)):Object.keys(stats).sort()
    const tally=(a,b)=>a+b
    const total=(kind,id,ds=dates)=>ds.map(d=>stats[d]?.[kind]?.[id]||0).reduce(tally,0)
    const kindTotal=(kind,ds)=>codes.map(id=>total(kind,id,ds)).reduce(tally,0)
    const headings=[t('QR visits','زيارات الرموز'),t('Menu clicks','نقرات القائمة'),t('Registrations','التسجيلات')]
    const counts=dates.map(d=>kindTotal('scan',[d]))
    const peak=Math.max(1,...counts)
    $('#stats').innerHTML=`<div class="metric-grid">${['scan','menu','signup'].map((k,i)=>`<div><span>${headings[i]}</span><strong>${kindTotal(k)}</strong></div>`).join('')}</div>
      ${days?`<div class="plot"><div class="bar"><h3>${t('Daily QR visits','زيارات الرموز يومياً')}</h3><span class="muted">${t('UAE time','توقيت الإمارات')}</span></div><div class="bars" dir="ltr">${counts.map((n,i)=>`<div title="${dates[i]} · ${n}"><span>${n||''}</span><i style="height:${Math.max(1,n*90/peak)}px"></i><small>${days===7||i%5===0?dates[i].slice(8):''}</small></div>`).join('')}</div></div>`:''}
      <div class="table"><table><thead><tr><th>${t('Destination','الوجهة')}</th>${headings.map(h=>`<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${codes.map(id=>`<tr><td>${name(id)}</td><td>${total('scan',id)}</td><td>${total('menu',id)}</td><td>${total('signup',id)}</td></tr>`).join('')}</tbody></table></div>
      <p class="muted">${t('QR visits count link opens, including repeat visits. Known bots and previews are excluded.','تُحتسب مرات فتح روابط الرموز بما فيها الزيارات المتكررة، مع استبعاد الروبوتات والمعاينات المعروفة.')}</p>`
  }
  $('.range').onchange=draw;draw()
}
function csv(rows){
  const cell=value=>{const raw=String(value??'');return '"'+(/^[=+\-@\t\r]/.test(raw)?"'":'')+raw.replaceAll('"','""')+'"'}
  const cols=['id','created','type','role','name','email','phone','organization','message','locale','source','consent']
  const data=[cols.join(','),...rows.map(row=>cols.map(k=>cell(row[k])).join(','))].join('\r\n')
  download(new Blob(['\ufeff',data],{type:'text/csv;charset=utf-8'}),'Malath-registrations.csv')
}
async function leads(root){
  const rows=[]
  let total=0
  do{
    const page=await api('leads&offset='+rows.length)
    total=page.total;rows.push(...page.rows)
    if(!page.rows.length || !root.isConnected)break
  }while(rows.length<total)
  if(!root.isConnected)return
  root.innerHTML=`<div class="bar"><h2>${labels()[2]} (${rows.length})</h2><button class="control" id="csv">${icon('Download',16)} CSV</button></div><div class="two filters"><input type="search" aria-label="${t('Search','بحث')}" placeholder="${t('Search by name, email or phone','ابحث بالاسم أو البريد أو الهاتف')}"><select aria-label="${t('Registration type','نوع التسجيل')}"><option value="">${t('All registrations','كل التسجيلات')}</option><option value="investors">${name('investors')}</option><option value="riders">${name('riders')}</option></select></div><div class="leads"></div>`
  function render(){
    const q=$('.filters input').value.trim().toLowerCase(),filter=$('.filters select').value
    const matches=rows.filter(x=>(!filter||x.type===filter)&&[x.name,x.email,x.phone,x.organization,x.id].join(' ').toLowerCase().includes(q))
    $('#csv').onclick=()=>csv(matches)
    $('.leads').innerHTML=matches.length?matches.map(x=>`<details><summary><span>${esc(x.name)}</span><small>${name(x.type)} · ${x.created.slice(0,10)}</small>${icon('ChevronDown',18)}</summary>
      <div class="content"><p>${esc(x.organization)} · ${esc(x.role)} · ${esc(x.id.slice(0,8).toUpperCase())}</p><p><bdi>${esc(x.email)}</bdi> · <bdi>${esc(x.phone)}</bdi></p><p>${esc(x.message)}</p>
      <button class="control" data-remove="${Date.parse(x.created)}_${x.id}">${icon('Trash2',16)}${t('Delete record','حذف السجل')}</button></div></details>`).join(''):`<p class="muted">${t('No registrations to display.','لا توجد تسجيلات لعرضها.')}</p>`
    root.querySelectorAll('[data-remove]').forEach(btn=>btn.onclick=async()=>{
      if(!confirm(t('Permanently delete this registration?','هل تريد حذف هذا التسجيل نهائياً؟')))return
      try{await api('remove',{key:btn.dataset.remove});showAdmin('registrations')}
      catch{notify(t('Could not delete the record.','تعذر حذف السجل.'))}
    })
  }
  $('.filters input').oninput=render;$('.filters select').onchange=render;render()
}
