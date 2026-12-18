import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource/tajawal/arabic-400.css'
import '@fontsource/tajawal/arabic-700.css'
import './style.css'
import './panels.css'
import './connect.css'
import {corporatePage,corporateName,brand,path,current,contextId,extras} from './corporate.js'
import {defaults,codes,offsite,media,available,fileUrl} from './catalog.js'
import {state,t,icon,esc,$,sheet,dialog,notify,api,name,languages,logo,entry} from './ui.js'
import {openMedia,openForm} from './visitors.js'
import {showAdmin} from './office.js'
import {share} from './print.js'

let slide=0
let slideTimer
let slidePaused=matchMedia('(prefers-reduced-motion: reduce)').matches
function autoplayButton(){
  const button=$('[data-do="autoplay"]')
  if(!button)return
  button.innerHTML=slidePaused?icon('Play',15):'Ⅱ'
  button.setAttribute('aria-label',slidePaused?t('Play slideshow','تشغيل عرض الصور'):t('Pause slideshow','إيقاف عرض الصور مؤقتاً'))
  button.setAttribute('aria-pressed',String(slidePaused))
  $('.counter').setAttribute('aria-live',slidePaused?'polite':'off')
}
function scheduleSlide(){
  clearTimeout(slideTimer)
  if(!$('.hero'))return
  slideTimer=setTimeout(()=>{
    const hero=$('.hero')
    if(hero && !slidePaused && !document.hidden && !sheet.open && !hero.querySelector(':focus-visible:not([data-do=autoplay])') && hero.getBoundingClientRect().bottom>80)drawSlide(1)
    scheduleSlide()
  },5000)
}
document.addEventListener('visibilitychange',scheduleSlide)
const slides=[
  ['helmet','Helmet Zone','هيلمت زون','A motorcyclist pulls up to the helmet-shaped coffee kiosk at night','درّاج يصل ليلاً إلى كشك القهوة المصمم على شكل خوذة'],
  ['plaza','The destination','الوجهة','Two riders chatting over coffee beside a motorcycle at the kiosk','درّاجان يتبادلان الحديث بجوار دراجة نارية أمام كشك القهوة'],
  ['coffee','Inside the kiosk','داخل الكشك','A barista pours milk into a latte for a rider','باريستا يصب الحليب في قهوة أحد الدرّاجين']
]
const nav=[['','Home','الرئيسية'],['projects','Projects','المشاريع'],['profile','Corporate profile','الملف التعريفي'],['register','Register','التسجيل'],['connect','Contact','تواصل']]
function visitor(){
  clearTimeout(slideTimer)
  const links=id=>offsite(id,state.links[id])?`href="${esc(state.links[id])}" target="_blank" rel="noopener noreferrer"`:`href="#${id}"`
  const page=path()
  const corporate=corporatePage()
  const first=entry('master')
  slides[0][0]=first.cover.startsWith('/')?first.cover:fileUrl(first.cover)
  const channels=[['anthem','Music2'],['website','Globe'],['instagram','instagram'],['whatsapp','whatsapp']]
  const allOptions=[['video','Clapperboard'],['story','Headphones'],['investors','TrendingUp'],['riders','Motorbike'],...channels]
  const menu=page==='/menu'
  const register=page==='/register'
  const title=menu?name('master'):register?t('Get involved','انضم إلينا'):t('Connect with Malath','تواصل مع ملاذ')
  const description=register?t('Be part of Helmet Zone. Register as an investor, an individual rider or a motorcycle club.','كن جزءاً من هيلمت زون. سجّل كمستثمر أو درّاج مستقل أو نادي دراجات نارية.'):t('Listen, explore and keep in touch with Malath.','استمع واكتشف وابق على تواصل مع ملاذ.')
  $('#app').innerHTML=`
    <header><div class="wrap top">${logo()}
      <nav id="primary-nav" aria-label="${t('Main navigation','القائمة الرئيسية')}"><div class="menu-heading">${t('Explore Malath Connect','اكتشف ملاذ كونكت')}</div>${nav.map(([id,en,ar],i)=>`<a href="/${id}" class="${!i?'active':''}"><span>${t(en,ar)}</span>${icon('ArrowRight',19)}</a>`).join('')}</nav>
      <div class="head-actions">${languages()}<span class="divider"></span>
      <button class="share" data-do="share" aria-label="${t('Share QR','مشاركة الرمز')}">${icon('QrCode',19)}<span>${t('Share QR','مشاركة الرمز')}</span></button>
      <button class="mobile-menu" aria-controls="primary-nav" aria-expanded="false" aria-label="${t('Navigation','القائمة')}" data-do="menu">${icon('Menu',23)}</button></div>
    </div></header><button class="menu-shade" data-do="dismiss-menu" tabindex="-1" aria-label="${t('Close navigation','إغلاق القائمة')}" hidden></button>
    <main>
    ${corporate|| (page==='/discover'?`
    <section id="experience" class="hero">
      <div class="gallery" dir="ltr">${slides.map(([key,,,en,ar],i)=>`<img class="${slide===i?'current':''}" fetchpriority="${i?'low':'high'}" src="${esc(i?'/'+key+'.webp':key)}" alt="${t(en,ar)}" aria-hidden="${i!==slide}">`).join('')}</div>
      <div class="wrap inside">
        <div class="intro">
          <a class="eyebrow" href="/projects">${icon('ArrowLeft',16)} ${t('All projects','كل المشاريع')}</a>
          <h1>${first.en==='Helmet Zone'&&first.ar==='هيلمت زون'?t('Helmet <em>Zone</em>','هيلمت <em>زون</em>'):name('master')}</h1>
          <p>${esc(t(first.description,first.arabic))}</p>
          <div class="cta"><a class="btn red" ${links('video')} data-item="video">${icon('Play',18)}${t('Watch project film','شاهد فيلم المشروع')}</a>
          <a class="btn outline" ${links('story')} data-item="story">${icon('Headphones',19)}${t('Malath’s story','قصة ملاذ')}</a></div><a class="all-options inline" href="/menu">${icon('Layers',17)} ${t('All project options','جميع خيارات المشروع')} ${icon('ArrowRight',16)}</a>
        </div>
        <div class="hero-foot">
          <div class="place">${icon('MapPin',16)}${t('Abu Dhabi, UAE','أبوظبي، الإمارات')}</div>
          <div class="carousel" dir="ltr" role="group" aria-label="${t('Slideshow controls','أدوات عرض الصور')}">
            <button class="circle" data-do="autoplay" aria-label="${t('Pause slideshow','إيقاف عرض الصور مؤقتاً')}">Ⅱ</button>
            <div class="counter" aria-live="polite"><b>0${slide+1}</b><span class="track"><i></i></span>03</div>
            <button class="circle" data-do="prev" aria-label="${t('Previous image','الصورة السابقة')}">${icon('ChevronLeft',18)}</button><button class="circle" data-do="next" aria-label="${t('Next image','الصورة التالية')}">${icon('ChevronRight',18)}</button>
          </div>
        </div>
      </div>
    </section>
    `:`
    <div class="wrap lower standalone">
    <section id="${page.slice(1)}">
      <h1 class="title"><i class="stripes"></i>${title}</h1>
      ${menu?'':`<p class="page-intro">${description}</p>`}
      ${register?`
      <div class="register-grid">${[
        ['investors','invest','TrendingUp','Investors','المستثمرون','Register your interest','سجّل اهتمامك'],
        ['riders','riders','Motorbike','Riders & clubs','الدراجون والنوادي','Join the community','انضم إلى مجتمعنا']
      ].map(([id,image,glyph,en,ar,action,actionAr])=>`<a class="feature" ${links(id)} data-item="${id}">
        <img src="/${image}.webp" alt=""><div class="f-text"><span class="symbol">${icon(glyph,27)}</span>
        <h3>${t(en,ar)}</h3><div>${t(action,actionAr)} ${icon('ArrowRight',18)}</div></div></a>`).join('')}</div>
      `:`
      <div class="connect-grid">${(menu?allOptions:channels).map(([id,i])=>`<a class="channel" ${links(id)} data-item="${id}">${icon(i,23)}<span>${name(id)}</span>${icon(offsite(id,state.links[id])?'ArrowUpRight':media.includes(id)?'Play':'ArrowRight',17)}</a>`).join('')}${menu?extras('master'):''}</div>
      `}
    </section>
    </div>`)}</main>
    <footer><div class="wrap foot">${logo()}<span>© ${new Date().getFullYear()} ${corporateName()}</span>
    <a href="/#admin">${icon('LockKeyhole',15)} ${t('Staff access','دخول الموظفين')}</a></div></footer>`
  const label=nav.find(([id])=>page==='/'+id)
  document.title=(page==='/'?'':(label?t(label[1],label[2]):name(contextId()))+' | ')+brand()
  drawSlide()
  autoplayButton()
  const hero=$('.hero')
  let start
  if(hero)hero.ontouchstart=e=>{start=e.touches[0].clientX}
  if(hero)hero.ontouchend=e=>{const delta=start-e.changedTouches[0].clientX;if(Math.abs(delta)>64)drawSlide(delta>0?1:-1)}
  updateNav()
}
function drawSlide(by=0){
  if(!$('.hero'))return
  slide=(slide+by+slides.length)%slides.length
  document.querySelectorAll('.gallery img').forEach((img,i)=>{img.classList.toggle('current',i===slide);img.setAttribute('aria-hidden',i!==slide)})
  $('.hero').classList.toggle('scenic',slide!==0)
  $('.counter b').textContent='0'+(slide+1)
  $('.track i').style.transform=`translateX(${slide*100}%)`
  scheduleSlide()
}
function updateNav(){
  document.querySelectorAll('nav a').forEach(a=>{
    const active=a.pathname===path()||a.pathname==='/projects'&&(['/discover','/menu'].includes(path())||current())
    a.classList.toggle('active',!!active)
    if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
  })
}
function clearSheet(){
  if(sheet.open)sheet.close()
  if(sheet.querySelector('#feedback'))document.body.append($('#feedback'))
  sheet.replaceChildren()
}
function home(){
  clearSheet()
  if(!location.hash.startsWith('#admin'))history.replaceState({},'',location.pathname)
}
function language(){
  document.documentElement.dir=state.ar?'rtl':'ltr'
  document.documentElement.lang=state.ar?'ar':'en'
  document.title=brand()
}
async function route(reset=false){
  const id=location.hash.slice(1)
  if(sheet.open&&sheet.classList.contains('share-sheet')&&reset&&!id)return
  clearSheet()
  language()
  if(id==='admin'||id.startsWith('admin/'))return showAdmin(id.split('/')[1])
  if(reset||!$('header nav'))visitor()
  if(id&&nav.some(row=>row[0]===id) && location.pathname!=='/'+id)return location.replace('/'+id)
  if(id&&nav.some(row=>row[0]===id) && $('#'+id)){
    $('header').classList.remove('expanded')
    $('.mobile-menu').setAttribute('aria-expanded','false')
    $('#'+id).scrollIntoView()
    return
  }
  const item=entry(current())
  if(available(state,item)&&['riders','investors'].includes(item.kind)&&(!id||id===item.kind))return openForm(item.kind,item.id)
  if(!codes.includes(id)||id==='master')return
  if(offsite(id,state.links[id]))return location.replace(state.links[id])
  if(media.includes(id))openMedia(id)
  else if(['investors','riders'].includes(id))openForm(id)
}
function toggleMenu(force){
  const header=$('header'),button=$('.mobile-menu')
  if(!button)return
  const open=force??!header.classList.contains('expanded')
  header.classList.toggle('expanded',open)
  button.setAttribute('aria-expanded',String(open))
  button.setAttribute('aria-label',open?t('Close navigation','إغلاق القائمة'):t('Navigation','القائمة'))
  button.innerHTML=icon(open?'X':'Menu',23)
  const shade=$('.menu-shade')
  if(shade){shade.hidden=!open;shade.style.setProperty('--nav-top',header.getBoundingClientRect().bottom+'px')}
  $('main').inert=open
  if($('footer'))$('footer').inert=open
  if(open)$('#primary-nav a').focus({preventScroll:true})
  else button.focus({preventScroll:true})
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('header.expanded')){e.preventDefault();toggleMenu(false)}
})
matchMedia('(min-width:931px)').addEventListener('change',e=>{if(e.matches&&$('header.expanded'))toggleMenu(false)})
document.addEventListener('click',async e=>{
  const item=e.target.closest('[data-item]')
  if(item){
    state.source='menu'
    api('click',{id:item.dataset.item},true).catch(()=>{})
  }
  const btn=e.target.closest('[data-do]')
  if(!btn)return
  switch(btn.dataset.do){
    case 'close':home();break
    case 'autoplay':slidePaused=!slidePaused;autoplayButton();scheduleSlide();break
    case 'next':drawSlide(1);break
    case 'prev':drawSlide(-1);break
    case 'menu':toggleMenu();break
    case 'dismiss-menu':toggleMenu(false);break
    case 'language':state.ar=!state.ar;localStorage.setItem('hz-lang',t('en','ar'));route(true);break
    case 'share':await ready.catch(()=>{});await share(contextId());break
  }
})
sheet.addEventListener('cancel',e=>{e.preventDefault();home()})
sheet.addEventListener('click',e=>{
  if(e.target!==sheet)return
  const r=sheet.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)home()
})
state.links={...defaults}
language()
if(!location.hash.startsWith('#admin')&&!current()&&path()!=='/profile')visitor()
else $('#app').innerHTML=`<div class="boot" role="status">${logo()}<span>${t('Loading Malath Connect…','جار تحميل ملاذ كونكت…')}</span></div>`
const ready=api('info')
try {Object.assign(state,await ready)}
catch {notify(t('Connection unavailable. Please reload.','تعذر الاتصال، يرجى تحديث الصفحة.'))}
window.addEventListener('hashchange',()=>route())
// Preserve the first paint and its animation while the public catalogue loads.
const featured=$('.landing .spotlight')
if(featured&&!location.hash){
  const project=entry('master')
  featured.querySelector('strong').textContent=t(project.en,project.ar)
  featured.querySelector('img').src=project.cover.startsWith('/')?project.cover:fileUrl(project.cover)
}else route(true)
