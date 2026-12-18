import {state,t,name,ids,entry,esc,$,icon,api,dialog,sheet,address,notify,download} from './ui.js'
import {codes,media,defaults,builtIn,external,types,maxFile,fileUrl,available,customPath} from './catalog.js'
import {drawQR,share,zipAll,printNote} from './print.js'

const doc=()=>state.profile?fileUrl(state.profile):'/Malath-Overview.pdf'
const active=id=>available(state,entry(id))||!entry(id)
const owner=id=>entry(id)?.project||(['profile','hub','website','instagram','whatsapp','anthem'].includes(id)?'hub':entry(id)?.id||'master')
const options=(selected,all=false)=>(all?`<option value="">${t('All projects','كل المشاريع')}</option>`:'')+['hub',...state.projects.map(x=>x.id)].map(id=>`<option value="${id}" ${selected===id?'selected':''}>${name(id)}</option>`).join('')
const field=(key,label,value='',dir='auto')=>`<label>${label}<input name="${key}" value="${esc(value)}" dir="${dir}" maxlength="85" required></label>`
const upload=(label,accept=Object.values(types),required=false)=>`<label class="drop">${icon('UploadCloud',21)} ${label}<input type="file" name="attachment" accept="${accept.join(',')}" ${required?'required':''}><small class="muted" dir="ltr">${Object.keys(types).filter(k=>accept.includes(types[k])).join(' · ').toUpperCase()} · 250 MB</small></label>`
const destination=id=>id==='hub'?'/':id==='profile'?'/profile':state.links[id]|| (codes.includes(id)?builtIn(id):customPath(entry(id)))
const txt={save:()=>t('Save changes','حفظ التغييرات'),create:()=>t('Create QR code','إنشاء رمز QR'),project:()=>t('New project','مشروع جديد'),paused:()=>t('Paused','متوقف'),edit:()=>t('Edit','تعديل'),export:()=>t('Export','تصدير')}
async function sendFile(file,progress){
  const type=({'audio/x-wav':'audio/wav','audio/x-m4a':'audio/mp4','audio/mp3':'audio/mpeg'})[file.type]||file.type||types[file.name.split('.').pop().toLowerCase()]
  if(file.size>maxFile||!Object.values(types).includes(type))throw Error('type')
  const slot=await api('start',{size:file.size,type})
  if(slot.token){
    const {put}=await import('@vercel/blob/client')
    await put(slot.pathname,file,{access:'private',token:slot.token,contentType:type,multipart:file.size>5*1024*1024,onUploadProgress:e=>progress(Math.round(e.percentage))})
  }else{
    const res=await fetch('/api/campaign?op=upload&key='+slot.file,{method:'POST',body:file,headers:{'X-Helmet-Zone':'1'}})
    if(!res.ok)throw Error('upload')
  }
  return slot.file
}
function editor(title,html,op,payload,done,submit=txt.save()){
  const revision=state.revision
  dialog(title,`<form id="edit" class="content">${html}<p role="alert" class="error"></p><button class="btn red" type="submit">${submit}</button></form>`)
  const form=$('#edit')
  form.onsubmit=async e=>{
    e.preventDefault()
    const button=form.querySelector('[type=submit]'),error=form.querySelector('.error')
    button.disabled=true
    error.textContent=''
    button.textContent=t('Saving…','جار الحفظ…')
    try{
      const fields=Object.fromEntries(new FormData(form))
      const data=payload(fields)
      if(fields.attachment?.size){
        data.file=await sendFile(fields.attachment,n=>button.textContent=t('Uploading ','جار الرفع ')+n+'%')
      }
      const result=await api(op,{...data,revision})
      if(op==='password')return location.reload()
      Object.assign(state,result)
      if(form.isConnected){
        sheet.close();sheet.replaceChildren()
        await done()
        notify(t('Saved successfully','تم الحفظ بنجاح'))
      }
    }catch(e){
      error.textContent=({
        conflict:t('Another change was saved. Reload before editing.','تم حفظ تغيير آخر. حدّث الصفحة قبل التعديل.'),
        login:t('Please sign in again.','يرجى تسجيل الدخول مجدداً.'),
        type:t('Unsupported file or larger than 250 MB.','صيغة غير مدعومة أو حجم الملف يتجاوز ٢٥٠ ميغابايت.'),
        fields:op==='password'?t('Check the current password and the new password length.','تحقق من كلمة المرور الحالية وطول كلمة المرور الجديدة.'):t('Check the fields, secure link and file format.','تحقق من الحقول والرابط الآمن وصيغة الملف.'),
        url:t('Use a valid HTTPS link.','أدخل رابط HTTPS صالحاً.')
      })[e.message]||t('Could not save. Check your connection and try again.','تعذر الحفظ. تحقق من اتصالك وحاول مجدداً.')
    }finally{button.disabled=false;button.textContent=submit}
  }
  return form
}
const names=i=>`<div class="two">${field('en',t('English name','الاسم بالإنجليزية'),i?.en,'ltr')}${field('ar',t('Arabic name','الاسم بالعربية'),i?.ar,'rtl')}</div>`
const pause=i=>i&&i.id!=='master'?`<label class="consent"><input type="checkbox" name="paused" ${i.paused?'checked':''}>${t('Pause public access and keep the QR address','إيقاف الوصول العام مع الاحتفاظ بعنوان الرمز')}</label>`:''
const urlInput=(value,required=true)=>`<label>${t('Destination link','رابط الوجهة')}<input type="url" name="value" dir="ltr" value="${esc(value)}" maxlength="1800" placeholder="https://" ${required?'required':''}></label>`
function projectEditor(i,refresh){
  editor(i?name(i.id):txt.project(),names(i)+`
    <label>${t('English introduction','نبذة بالإنجليزية')}<textarea dir="ltr" name="description" maxlength="500" rows="2">${esc(i?.description)}</textarea></label>
    <label>${t('Arabic introduction','نبذة بالعربية')}<textarea dir="rtl" name="arabic" maxlength="500" rows="2">${esc(i?.arabic)}</textarea></label>
    ${upload(t('Cover image (optional)','صورة الغلاف (اختياري)'),[types.jpg,types.png,types.webp])}${pause(i)}
    <p class="muted">${t('The project page and its QR code are published together.','تُنشر صفحة المشروع ورمزها معاً.')}</p>`,'project',
    ({en,ar,description,arabic,paused})=>({id:i?.id,en,ar,description,arabic,paused:!!paused}),refresh,i?txt.save():t('Publish project','نشر المشروع'))
}
function itemEditor(i,refresh,project){
  const kind=i?.kind||'link'
  const form=editor(i?name(i.id):txt.create(),names(i)+`
    <label>${t('Project','المشروع')}<select name="project">${options(i?.project||project)}</select></label>
    <label>${t('Destination type','نوع الوجهة')}<select name="kind">${[['link',t('Web link','رابط إلكتروني')],['file',t('PDF, video, audio or image','ملف PDF أو فيديو أو صوت أو صورة')],['investors',name('investors')],['riders',name('riders')]].map(([v,label])=>`<option value="${v}" ${kind===v?'selected':''}>${label}</option>`).join('')}</select></label>
    <div id="target"></div>${pause(i)}
    <p class="muted">${t('Visitors will see this destination on the selected project page.','تظهر الوجهة للزوار ضمن المشروع المحدد.')}</p>`,
    'item',({en,ar,project,kind,value,paused})=>({id:i?.id,en,ar,project,kind,value,paused:!!paused}),refresh,i?txt.save():txt.create())
  const target=()=>$('#target').innerHTML=form.elements.kind.value==='link'?urlInput(i?.kind==='link'?i.value:''):form.elements.kind.value==='file'?upload(i?.kind==='file'?t('Replace file (optional)','استبدال الملف (اختياري)'):t('Choose file','اختر الملف'),undefined,i?.kind!=='file'):''
  form.elements.kind.onchange=target;target()
}
function editLink(id,refresh){
  const value=state.links[id]
  const audio=id==='anthem'
  const form=editor(name(id),`<div class="short-url" dir="ltr">${esc(address(id))}</div>
    ${urlInput(state.files[id]?'':value,external.includes(id))}
    ${media.includes(id)?upload(t('Or upload a replacement','أو ارفع ملفاً بديلاً'),audio?[types.mp3,types.wav,types.m4a,types.ogg]:[types.mp4,types.webm]):''}
    <p class="muted">${external.includes(id)?t('Use the official HTTPS address.','استخدم العنوان الرسمي الآمن.'):media.includes(id)?t('An upload takes priority over the link.','يُستخدم الملف المرفوع بدلاً من الرابط.'):t('Leave blank to use the built-in page.','اتركه فارغاً لاستخدام الصفحة المدمجة.')}</p>
    <button type="button" class="control" id="restore">${t('Restore default','استعادة الأصل')}</button>`,'edit',f=>{
      if(state.files[id]&&!f.attachment?.size&&!f.value&&!form.dataset.reset)throw Error('fields')
      return {id,value:f.value,previous:value}
    },refresh)
  $('#restore').onclick=()=>{form.dataset.reset='1';form.elements.value.value=defaults[id];if(form.elements.attachment)form.elements.attachment.value=''}
}
function profileEditor(refresh){
  editor(name('profile'),`<div class="short-url" dir="ltr">${esc(address('profile'))}</div>${upload(t('Latest corporate PDF','أحدث ملف تعريفي للشركة'),[types.pdf],true)}
    <p class="muted">${t('Replaces the public document immediately. The same QR opens the new version.','يُستبدل الملف العام فوراً ويفتح الرمز نفسه النسخة الجديدة.')}</p>`,'profile',()=>({}),refresh,t('Publish PDF','نشر الملف'))
}
const controls=id=>`<div class="row">${id!=='hub'?`<button class="control" data-edit="${id}">${icon('Pencil',15)} ${txt.edit()}</button>`:''}
  ${active(id)?`<button class="control" data-share="${id}">${icon('QrCode',16)} ${txt.export()}</button>`:''}</div>`
function wire(root,refresh){
  root.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.edit
    if(id==='profile')return profileEditor(refresh)
    if(codes.includes(id))return editLink(id,refresh)
    if(entry(id).kind==='project')return projectEditor(entry(id),refresh)
    itemEditor(entry(id),refresh)
  })
  root.querySelectorAll('[data-share]').forEach(b=>b.onclick=()=>share(b.dataset.share))
  root.querySelectorAll('[data-qr]').forEach(n=>drawQR(n,n.dataset.qr))
}
export function projects(root){
  const refresh=()=>projects(root)
  root.innerHTML=`<div class="bar"><h2>${t('Projects','المشاريع')} · ${state.projects.length}</h2><button class="btn red" id="newProject">${icon('Plus',18)} ${txt.project()}</button></div>
  <div class="managed">${state.projects.map(i=>`<article>
    <img src="${esc(i.cover.startsWith('/')?i.cover:fileUrl(i.cover))}" alt=""><div>
    <div class="bar"><h3>${name(i.id)}</h3><span class="pill">${i.paused?txt.paused():t('Published','منشور')}</span></div>
    <p class="muted">${esc(t(i.description,i.arabic))}</p>
    <div class="row"><button class="control" data-project="${i.id}">${icon('Pencil',16)} ${txt.edit()}</button><button class="control" data-new="${i.id}">${icon('Plus',16)} ${txt.create()}</button>
    ${!i.paused?`<button class="control" data-share="${i.id}">${icon('QrCode',16)} ${txt.export()}</button>
    <a class="inline textlink" href="${i.id==='master'?'/discover':customPath(i)}" target="_blank">${t('View','عرض')} ${icon('ExternalLink',15)}</a>`:''}</div></div>
    </article>`).join('')}</div>`
  $('#newProject').onclick=()=>projectEditor(null,refresh)
  root.querySelectorAll('[data-project]').forEach(b=>b.onclick=()=>projectEditor(entry(b.dataset.project),refresh))
  root.querySelectorAll('[data-new]').forEach(b=>b.onclick=()=>itemEditor(null,()=>location.hash='admin/codes',b.dataset.new))
  wire(root,refresh)
}
export function library(root){
  root.innerHTML=`<div class="bar"><h2>${t('QR library','مكتبة الرموز')} · ${ids(true).length}</h2><div class="row"><button class="control" id="zip">${icon('Download',16)} ${t('All active · ZIP','الرموز النشطة · ZIP')}</button><button class="btn red" id="newCode">${icon('Plus',18)} ${txt.create()}</button></div></div>
  <div class="two filters"><input id="search" type="search" placeholder="${t('Search by name or QR path','ابحث بالاسم أو رابط الرمز')}"><select id="filter" aria-label="${t('Project','المشروع')}">${options('',true)}</select></div>
  ${printNote()}<div class="codes"></div><button class="control" id="more" hidden>${t('Show more','عرض المزيد')}</button>`
  let limit=18
  const refresh=()=>library(root)
  function render(){
    const found=ids(true).filter(id=>(!$('#filter').value||owner(id)===$('#filter').value)&&[id,name(id),entry(id)?.ar,entry(id)?.en].join(' ').toLowerCase().includes($('#search').value.toLowerCase()))
    $('.codes').innerHTML=found.slice(0,limit).map(id=>`<article class="codebox"><div class="bar">
    <div class="qr thumb" data-qr="${id}"></div><span class="pill">${!active(id)?txt.paused():media.includes(id)&&!state.links[id]?t('Awaiting media','بانتظار الوسائط'):id==='profile'&&!state.profile?t('Preview','معاينة'):name(owner(id))}</span></div>
    <h3>${name(id)}</h3><div class="muted" dir="ltr">/q/${id}</div><div class="dest" dir="ltr">${esc(destination(id))}</div>${controls(id)}</article>`).join('')||`<p>${t('No matching codes','لا توجد رموز مطابقة')}</p>`
    $('#more').hidden=found.length<=limit
    wire($('.codes'),refresh)
  }
  $('#filter').onchange=$('#search').oninput=()=>{limit=18;render()}
  $('#more').onclick=()=>{limit+=18;render()}
  $('#zip').onclick=e=>zipAll(e.currentTarget)
  $('#newCode').onclick=()=>itemEditor(null,refresh,$('#filter').value||'hub')
  render()
}
export function profile(root){
  root.innerHTML=`<div class="bar"><h2>${name('profile')}</h2></div>
    <div class="codebox content"><div class="qr thumb" data-qr="profile"></div>
    <h3>${state.profile?t('Published PDF','الملف المنشور'):t('Preview · Awaiting approved PDF','معاينة · بانتظار الملف المعتمد')}</h3>
    <div dir="ltr" class="short-url">${esc(address('profile'))}</div>
    <div class="row"><button id="publish" class="btn red">${icon('UploadCloud')} ${t('Upload new PDF','رفع ملف جديد')}</button>
    <a class="control" href="${esc(doc())}" target="_blank">${t('View PDF','عرض الملف')}</a><button class="control" data-share="profile">${icon('QrCode',16)} ${txt.export()}</button></div>${printNote()}</div>`
  $('#publish').onclick=()=>profileEditor(()=>profile(root))
  wire(root,()=>profile(root))
}

export function settings(root){
  root.innerHTML=`<div class="bar"><h2>${t('Access & backups','الدخول والنسخ الاحتياطية')}</h2></div><div class="cards">
  <div class="codebox content">${icon('ShieldCheck',26)}<h3>${t('Staff access','دخول الموظفين')}</h3>
  <p>${t('Changing the password signs out all staff sessions. Use a unique password before collecting personal information.','يؤدي تغيير كلمة المرور إلى إنهاء جميع الجلسات. استخدم كلمة مرور فريدة قبل جمع البيانات الشخصية.')}</p>
  <button class="control" id="password">${icon('KeyRound',16)} ${t('Change password','تغيير كلمة المرور')}</button></div>
  <div class="codebox content">${icon('Download',26)}<h3>${t('Configuration backup','نسخة من الإعدادات')}</h3>
  <p>${t('Download project settings, QR destinations, file references and analytics. Export registrations separately as CSV. Keep original media and copies in secure storage.','نزّل إعدادات المشاريع ووجهات الرموز ومراجع الملفات والتحليلات. صدّر التسجيلات بشكل مستقل بصيغة CSV. احفظ الملفات الأصلية والنسخ في مكان آمن.')}</p>
  <button class="control" id="backup">${t('Download ZIP','تنزيل ZIP')}</button></div>
  <div class="codebox content">${icon('Globe',26)}<h3>${t('QR domain','نطاق الرموز')}</h3><bdi class="short-url">${esc(state.origin||location.origin)}</bdi>${printNote()}</div></div>`
  $('#password').onclick=()=>editor(t('Change password','تغيير كلمة المرور'),`<label>${t('Current password','كلمة المرور الحالية')}<input type="password" name="current" autocomplete="current-password" required></label>
  <label>${t('New password · 14 characters or more','كلمة المرور الجديدة · ١٤ حرفاً على الأقل')}<input type="password" name="next" minlength="14" maxlength="128" autocomplete="new-password" required></label>`,'password',f=>f)
  $('#backup').onclick=async e=>{
    const button=e.currentTarget
    button.disabled=true
    try{
      const {zipSync,strToU8}=await import('fflate')
      const {links,projects,items,files,profile,revision,admin}=await api('info')
      if(!admin)throw Error()
      const pack=zipSync({'settings.json':strToU8(JSON.stringify({links,projects,items,files,profile,revision})),'analytics.json':strToU8(JSON.stringify(await api('stats')))})
      download(new Blob([pack],{type:'application/zip'}),'Malath-Connect-'+new Date().toISOString().slice(0,10)+'.zip')
    }catch{notify(t('Export failed. Sign in again.','تعذر التصدير. سجل الدخول مجدداً.'))}
    finally{button.disabled=false}
  }
}
