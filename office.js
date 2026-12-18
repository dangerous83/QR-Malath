import {state,t,name,ids,esc,$,icon,api,dialog,sheet,languages,logo,address,notify,download} from './ui.js'
import {library,profile,projects,settings} from './manage.js'
import {brand} from './corporate.js'
const pages=['projects','codes','profile','analytics','registrations','settings']
const labels=()=>[t('Projects','المشاريع'),t('QR library','مكتبة الرموز'),t('Corporate profile','ملف الشركة'),t('Analytics','التحليلات'),t('Registrations','التسجيلات'),t('Settings','الإعدادات')]
function login(){
  $('#office').innerHTML=`<form class="login content"><span class="symbol">${icon('LockKeyhole',30)}</span>
    <h2>${t('Staff sign in','دخول الموظفين')}</h2>
    <p class="muted">${t('Manage Malath Connect projects, QR codes and registrations.','إدارة مشاريع ملاذ كونكت ورموز الاستجابة السريعة والتسجيلات.')}</p>
    <input hidden name="username" value="Malath" autocomplete="username">
    <label>${t('Password','كلمة المرور')}<input name="key" type="password" autocomplete="current-password" required dir="ltr"></label>
    <p class="error" role="alert"></p>
    <button class="btn red wide">${t('Sign in','تسجيل الدخول')}</button></form>`
  $('.login').onsubmit=async e=>{
    e.preventDefault()
    try{
      await api('login',{key:e.target.elements.key.value})
      Object.assign(state,await api('info'))
      await showAdmin(location.hash.split('/')[1])
    }catch{$('.login .error').textContent=t('Unable to sign in. Check the password or try again later.','تعذر تسجيل الدخول. تحقق من كلمة المرور أو حاول لاحقاً.')}
  }
}
export async function showAdmin(page='projects'){
  if(!pages.includes(page))page='projects'
  $('#app').innerHTML=`<header><div class="wrap top">${logo()}<a href="/" class="inline back">${icon('ArrowLeft',16)} ${brand()}</a><div class="head-actions">${languages()}${state.admin?`<button class="control" id="logout" aria-label="${t('Sign out','تسجيل الخروج')}">${icon('LogOut',17)}</button>`:''}</div></div></header><main id="office" class="wrap"></main>`
  if(!state.admin)return login()
  $('#logout').onclick=async()=>{
    try{await api('logout',{});state.admin=false;location.replace('/')}catch{notify(t('Sign out failed','تعذّر تسجيل الخروج'))}
  }
  $('#office').innerHTML=`<div class="eyebrow"><i class="stripes"></i>${t('Malath Connect • Administration','ملاذ كونكت • الإدارة')}</div><div class="tabs">${pages.map((id,i)=>`<a href="#admin/${id}" class="inline ${page===id?'active':''}">${icon(['Layers','QrCode','FileText','ChartColumn','Users','Settings2'][i],18)}${labels()[i]}</a>`).join('')}</div><section id="screen"></section>`
  const root=$('#screen')
  root.innerHTML=`<p class="muted" role="status">${t('Loading…','جار التحميل…')}</p>`
  try{
    if(page==='projects')projects(root)
    if(page==='profile')profile(root)
    if(page==='settings')settings(root)
    if(page==='codes')library(root)
    if(page==='analytics')await analytics(root)
    if(page==='registrations')await leads(root)
  }catch(e){
    if(e.message==='login'){state.admin=false;return showAdmin()}
    root.innerHTML=`<p class="error">${t('Could not load this section.','تعذّر تحميل هذا القسم.')}</p><button class="control retry">${t('Retry','إعادة المحاولة')}</button>`
    root.querySelector('.retry').onclick=()=>showAdmin(page)
  }
}
async function analytics(root){
  const codes=ids(true)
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
  const cols=['id','created','project','code','type','role','name','email','phone','organization','message','locale','source','consent']
  const data=[cols.join(','),...rows.map(row=>cols.map(k=>cell(row[k])).join(','))].join('\r\n')
  download(new Blob(['\ufeff',data],{type:'text/csv;charset=utf-8'}),'Malath-registrations.csv')
}
async function leads(root){
  const rows=[]
  let total=0,mail
  do{
    const page=await api('leads&offset='+rows.length)
    mail=page.mail;total=page.total;rows.push(...page.rows)
    if(!page.rows.length || !root.isConnected)break
  }while(rows.length<total)
  if(!root.isConnected)return
  root.innerHTML=`<div class="bar"><h2>${labels()[4]} (${rows.length})</h2><button class="control" id="csv">${icon('Download',16)} CSV</button></div><div class="two filters"><input type="search" aria-label="${t('Search','بحث')}" placeholder="${t('Search by name, email or phone','ابحث بالاسم أو البريد أو الهاتف')}"><select aria-label="${t('Registration type','نوع التسجيل')}"><option value="">${t('All registrations','كل التسجيلات')}</option><option value="investors">${name('investors')}</option><option value="riders">${name('riders')}</option></select></div><div class="leads"></div>`
  const delivery=x=>x.mail?.status==='sending'&&Date.now()-x.mail.started>=120000?'unknown':x.mail?.status
  const labelsByStatus={
    accepted:t('Accepted by mail provider','قبِل مزوّد البريد الرسالة'),
    pending:t('Email pending','بانتظار الإرسال'),
    sending:t('Sending email…','جارٍ إرسال البريد…'),
    unknown:t('Check inbox before retrying','تحقّق من صندوق الوارد قبل إعادة المحاولة'),
    failed:t('Email unconfirmed','لم يتأكد إرسال البريد')
  }
  if(mail){
    const message=mail.ready?t('Registration emails go to','تُرسل التسجيلات إلى'):t('Email setup pending. Registrations are saved here until the sender is connected.','بانتظار ربط خدمة البريد. تُحفظ التسجيلات هنا إلى حين تفعيل الإرسال.')
    root.querySelector('.filters').insertAdjacentHTML('beforebegin',`<p class="notice">${message} <bdi>${esc(mail.recipient)}</bdi></p>`)
  }
  function mailStatus(x){
    const status=delivery(x)
    if(!status)return ''
    return `<p>${labelsByStatus[status]||''}</p>${mail?.ready&&['pending','failed','unknown'].includes(status)?
      `<button class="control" data-send="${Date.parse(x.created)}_${x.id}">${icon('Mail',16)} ${t('Send to Malath','إرسال إلى ملاذ')}</button>`:''}`
  }
  function render(){
    const q=$('.filters input').value.trim().toLowerCase(),filter=$('.filters select').value
    const matches=rows.filter(x=>(!filter||x.type===filter)&&[x.name,x.email,x.phone,x.organization,x.id,name(x.project||'master')].join(' ').toLowerCase().includes(q))
    $('#csv').onclick=()=>csv(matches)
    $('.leads').innerHTML=matches.length?matches.map(x=>`<details><summary><span>${esc(x.name)}</span><small>${name(x.project||'master')} · ${name(x.type)} · ${x.created.slice(0,10)}</small>${icon('ChevronDown',18)}</summary>
      <div class="content"><p>${esc(x.organization)} · ${esc(x.role)} · ${esc(x.id.slice(0,8).toUpperCase())}</p><p><bdi>${esc(x.email)}</bdi> · <bdi>${esc(x.phone)}</bdi></p><p>${esc(x.message)}</p>
      ${mailStatus(x)}<button class="control" data-remove="${Date.parse(x.created)}_${x.id}">${icon('Trash2',16)}${t('Delete record','حذف السجل')}</button></div></details>`).join(''):`<p class="muted">${t('No registrations to display.','لا توجد تسجيلات لعرضها.')}</p>`
    root.querySelectorAll('[data-send]').forEach(btn=>btn.onclick=async()=>{
      btn.disabled=true
      try{
        const reply=await api('retry-mail',{key:btn.dataset.send})
        notify(reply.status==='accepted'?labelsByStatus.accepted:labelsByStatus.failed)
        await showAdmin('registrations')
      }catch{notify(labelsByStatus.unknown);btn.disabled=false}
    })
    root.querySelectorAll('[data-remove]').forEach(btn=>btn.onclick=async()=>{
      if(!confirm(t('Permanently delete this registration?','هل تريد حذف هذا التسجيل نهائياً؟')))return
      try{await api('remove',{key:btn.dataset.remove});showAdmin('registrations')}
      catch{notify(t('Could not delete the record.','تعذر حذف السجل.'))}
    })
  }
  $('.filters input').oninput=render;$('.filters select').onchange=render;render()
}
