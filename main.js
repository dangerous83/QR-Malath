import '@fontsource/anton/latin.css'
import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource/tajawal/arabic-400.css'
import '@fontsource/tajawal/arabic-700.css'
import './style.css'
import './panels.css'
import {defaults,codes,offsite,media} from './catalog.js'
import {state,t,icon,esc,$,sheet,dialog,notify,api,name,languages,logo} from './ui.js'
import {openMedia,openForm} from './visitors.js'
import {showAdmin} from './office.js'
import {share} from './print.js'

let slide=0
let slideTimer
let slidePaused=matchMedia('(prefers-reduced-motion: reduce)').matches
let hoverHero=false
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
    if(hero && !slidePaused && !hoverHero && !document.hidden && !sheet.open && (!hero.contains(document.activeElement)||document.activeElement?.matches('[data-do=autoplay]')) && hero.getBoundingClientRect().bottom>80)drawSlide(1)
    scheduleSlide()
  },5000)
}
document.addEventListener('visibilitychange',scheduleSlide)
const slides=[
  ['helmet','Helmet Zone','هيلمت زون','A red and black helmet-shaped coffee kiosk serving customers','كشك قهوة أحمر وأسود على شكل خوذة يخدم الزبائن'],
  ['plaza','The destination','الوجهة','Helmet kiosks illuminated at night','أكشاك على شكل خوذات مضاءة ليلاً'],
  ['coffee','Inside the kiosk','داخل الكشك','Coffee service at a helmet kiosk','تقديم القهوة في كشك على شكل خوذة']
]
const nav=[['discover','Discover','اكتشف'],['register','Register','التسجيل'],['connect','Connect','تواصل']]
function visitor(){
  clearTimeout(slideTimer)
  hoverHero=false
  const links=id=>offsite(id,state.links[id])?`href="${esc(state.links[id])}" target="_blank" rel="noopener noreferrer"`:`href="#${id}"`
  $('#app').innerHTML=`
    <header><div class="wrap top">${logo()}
      <nav>${nav.map(([id,en,ar],i)=>`<a href="/${id}" class="${!i?'active':''}">${t(en,ar)}</a>`).join('')}</nav>
      <div class="head-actions">${languages()}<span class="divider"></span>
      <button class="share" data-do="share" aria-label="${t('Share QR','مشاركة الرمز')}">${icon('QrCode',19)}<span>${t('Share QR','مشاركة الرمز')}</span></button>
      <button class="mobile-menu" aria-expanded="false" aria-label="${t('Navigation','القائمة')}" data-do="menu">${icon('Menu',23)}</button></div>
    </div></header>
    <main>
    <section id="experience" class="hero">
      <div class="gallery" dir="ltr">${slides.map(([key,,,en,ar],i)=>`<img class="${slide===i?'current':''}" fetchpriority="${i?'low':'high'}" src="/${key}.webp" alt="${t(en,ar)}" aria-hidden="${i!==slide}">`).join('')}</div>
      <div class="wrap inside">
        <div class="intro">
          <div class="eyebrow"><i class="stripes"></i>${t('A Malath project','مشروع من ملاذ')}</div>
          <h1>${t('HELMET <em>ZONE</em>','هيلمت <em>زون</em>')}</h1>
          <p>${t('Coffee, community and opportunity. Discover Malath’s helmet-shaped coffee kiosks in Abu Dhabi.','قهوة ومجتمع وفرص. اكتشف أكشاك القهوة من ملاذ بتصميم مستوحى من الخوذة في أبوظبي.')}</p>
          <div class="cta"><a class="btn red" ${links('video')} data-item="video">${icon('Play',18)}${t('Watch project film','شاهد فيلم المشروع')}</a>
          <a class="btn outline" ${links('story')} data-item="story">${icon('Headphones',19)}${t('Malath’s story','قصة ملاذ')}</a></div>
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
    <div class="wrap lower">
    <section id="register">
      <h2 class="title"><i class="stripes"></i>${t('Get involved','انضم إلينا')}</h2>
      <div class="register-grid">${[
        ['investors','invest','TrendingUp','Investors','المستثمرون','Register your interest','سجّل اهتمامك'],
        ['riders','riders','Motorbike','Riders & clubs','الدراجون والنوادي','Join the community','انضم إلى مجتمعنا']
      ].map(([id,image,glyph,en,ar,action,actionAr])=>`<a class="feature" ${links(id)} data-item="${id}">
        <img src="/${image}.webp" alt=""><div class="f-text"><span class="symbol">${icon(glyph,27)}</span>
        <h3>${t(en,ar)}</h3><div>${t(action,actionAr)} ${icon('ArrowRight',18)}</div></div></a>`).join('')}</div>
    </section>
    <section id="connect">
      <h2 class="title"><i class="stripes"></i>${t('Connect with Malath','تواصل مع ملاذ')}</h2>
      <div class="connect-grid">${[['anthem','Music2'],['website','Globe'],['instagram','instagram'],['whatsapp','whatsapp']].map(([id,i])=>`<a class="channel" ${links(id)} data-item="${id}">${icon(i,23)}<span>${name(id)}</span>${icon(id==='anthem'?'Play':'ArrowUpRight',17)}</a>`).join('')}</div>
    </section>
    </div></main>
    <footer><div class="wrap foot">${logo()}<span>© ${new Date().getFullYear()} ${t('Malath Investment','ملاذ للاستثمار')}</span>
    <a href="#admin">${icon('LockKeyhole',15)} ${t('Staff access','دخول الموظفين')}</a></div></footer>`
  const page=location.pathname.replace(/\/$/,'')
  if(page==='/discover'){
    document.querySelector('.lower').remove()
  }else if(page==='/register'||page==='/connect'){
    document.querySelector('.hero').remove()
    document.querySelector(page==='/register'?'#connect':'#register').remove()
    document.querySelector('.lower').classList.add('standalone')
    const section=document.querySelector('.lower section')
    const intro=document.createElement('p')
    intro.className='page-intro'
    intro.textContent=page==='/register'?t('Be part of Helmet Zone. Register as an investor, an individual rider or a motorcycle club.','كن جزءاً من هيلمت زون. سجّل كمستثمر أو درّاج مستقل أو نادي دراجات نارية.'):t('Listen, explore and keep in touch with Malath.','استمع واكتشف وابق على تواصل مع ملاذ.')
    section.querySelector('.title').after(intro)
  }
  const label=nav.find(([id])=>page==='/'+id)
  if(label)document.title=t(label[1],label[2])+' | '+t('Helmet Zone by Malath','هيلمت زون من ملاذ')
  drawSlide()
  autoplayButton()
  const hero=$('.hero')
  if(hero){
    hero.onpointerenter=e=>{if(e.pointerType==='mouse')hoverHero=true}
    hero.onpointerleave=()=>{hoverHero=false;scheduleSlide()}
  }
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
    const active=a.pathname===location.pathname||location.pathname==='/'&&a.pathname==='/discover'
    a.classList.toggle('active',active)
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
  document.title=t('Helmet Zone by Malath','هيلمت زون من ملاذ')
}
async function route(reset=false){
  const id=location.hash.slice(1)
  clearSheet()
  language()
  if(id==='admin'||id.startsWith('admin/'))return showAdmin(id.split('/')[1])
  if(reset||!$('.hero'))visitor()
  if(nav.some(row=>row[0]===id) && $('#'+id)){
    $('header').classList.remove('expanded')
    $('.mobile-menu').setAttribute('aria-expanded','false')
    $('#'+id).scrollIntoView()
    return
  }
  if(!codes.includes(id)||id==='master')return
  if(offsite(id,state.links[id]))return location.replace(state.links[id])
  if(media.includes(id))openMedia(id)
  else if(['investors','riders'].includes(id))openForm(id)
}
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
    case 'menu':btn.setAttribute('aria-expanded',$('header').classList.toggle('expanded'));break
    case 'language':state.ar=!state.ar;localStorage.setItem('hz-lang',t('en','ar'));route(true);break
    case 'share':await share('master');break
  }
})
sheet.addEventListener('cancel',e=>{e.preventDefault();home()})
sheet.addEventListener('click',e=>{
  if(e.target!==sheet)return
  const r=sheet.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)home()
})
state.links={...defaults}
if(!location.hash.startsWith('#admin')){language();visitor()}
try {Object.assign(state,await api('info'))}
catch {notify(t('Connection unavailable. Please reload.','تعذر الاتصال، يرجى تحديث الصفحة.'))}
window.addEventListener('hashchange',()=>route())
route(true)
