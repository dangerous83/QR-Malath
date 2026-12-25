import {state,t,icon,esc,name,entry} from './ui.js'
import {available,isImage,fileUrl,customPath} from './catalog.js'
import {player} from './visitors.js'

export const corporateName=()=>t('Malath Real Estate Investment','ملاذ للاستثمار العقاري')
export const brand=()=>t('Malath Connect','ملاذ كونكت')
const profileUrl=()=>state.profile?fileUrl(state.profile):'/Malath-Overview.pdf?v=021e9687'
export const path=()=>location.pathname.replace(/\/$/,'')||'/'
export const current=()=>path().split('/')[2]
export const contextId=()=>current()&&available(state,entry(current()))?current():({'/profile':'profile','/discover':'master','/menu':'master','/register':'master'})[path()]||'hub'
const cover=p=>p.cover.startsWith('/')?p.cover:fileUrl(p.cover)
const locationLabel=()=>`<span class="place">${icon('MapPin',17)} ${t('Abu Dhabi, UAE','أبوظبي، الإمارات')}</span>`
const caption=label=>`<div class="eyebrow"><i class="stripes"></i>${label}</div>`
const back=()=>`<a class="inline textlink" href="/projects">${icon('ArrowLeft',17)} ${t('Projects','المشاريع')}</a>`
export function extras(project){
  return state.items.filter(i=>i.project===project&&available(state,i)).map(i=>`<a class="channel" data-item="${i.id}" href="${esc(customPath(i))}" ${i.kind==='link'?'target="_blank" rel="noopener noreferrer"':''}>${icon(i.kind==='link'?'Link2':i.kind==='file'?'FileText':'Users',22)}<span>${name(i.id)}</span>${icon(i.kind==='link'?'ArrowUpRight':'ArrowRight',17)}</a>`).join('')
}
function landing(){
  const first=entry('master')
  return `<section class="landing">
    <div class="waterfront">
      <div class="scene">
        <img width="1536" height="1024" fetchpriority="high" src="/corniche.webp?v=etihad"
          srcset="/corniche-small.webp?v=etihad 840w, /corniche.webp?v=etihad 1536w" sizes="(max-width: 930px) 120vw, 72vw"
          alt="${t('Helmet Zone concept with two riders at a helmet-shaped coffee kiosk on the Abu Dhabi waterfront, with Etihad Towers in the distance','تصوّر لمشروع هيلمت زون مع درّاجين عند كشك قهوة على شكل خوذة على كورنيش أبوظبي وأبراج الاتحاد في الأفق')}">
        <i class="glint" aria-hidden="true"></i>
      </div>
    </div>
    <div class="wrap landing-body">
      <div class="welcome">
        ${caption(corporateName())}
        <h1>${t('Malath <em>Connect</em>','ملاذ <em>كونكت</em>')}</h1>
        <p>${t('Explore Malath’s projects and investment opportunities in Abu Dhabi, starting with Helmet Zone.','تعرّف على مشاريع ملاذ وفرص الاستثمار في أبوظبي، بدءاً من مشروع «هيلمت زون».')}</p>
        <div class="cta"><a class="btn red" href="/projects">${t('Explore projects','تصفّح المشاريع')} ${icon('ArrowRight',18)}</a>
        <a class="btn outline" data-item="profile" href="/profile">${icon('FileText',18)} ${name('profile')}</a></div>
      </div>
      <div class="landing-foot">${locationLabel()}
        <a class="spotlight" href="/discover" data-item="master">
          <span class="spot-art"><img src="${esc(cover(first))}" alt=""></span>
          <span><small>${t('Featured project','المشروع المميّز')}</small><strong>${name('master')}</strong></span>
          <span class="circle">${icon('ArrowRight',19)}</span>
        </a>
      </div>
    </div></section>`
}
function profile(){
  const pdf=esc(profileUrl())
  return `<section class="company wrap">
    <div class="copy">${caption(brand())}<h1>${name('profile')}</h1>
    <h2>${corporateName()}</h2>
    <p>${t('Malath develops modular retail spaces in Abu Dhabi. Our first project on Malath Connect, Helmet Zone, brings riders, café operators and investors together around a motorcycle helmet-inspired kiosk.','تطوّر ملاذ مساحات تجارية معيارية في أبوظبي. ويجمع «هيلمت زون»، أول مشاريعنا على ملاذ كونكت، الدرّاجين وأصحاب المقاهي والمستثمرين حول أكشاك مستوحاة من خوذة الدرّاجة النارية.')}</p>
    ${state.profile?'':`<p class="muted">${t('Arabic and English · 17 pages · PDF (15.5 MB)','العربية والإنجليزية · ١٧ صفحة · ملف PDF بحجم ١٥٫٥ ميغابايت')}</p>`}
    <div class="cta"><a class="btn red" href="${pdf}" target="_blank" rel="noopener">${icon('BookOpen',18)} ${t('View PDF','عرض الملف')}</a>
    <a class="btn outline" href="${pdf}${state.profile?'&amp;download=1':''}" download="Malath-Profile.pdf">${icon('Download',18)} ${t('Download PDF','تنزيل الملف')}</a></div></div>
    <a class="folio${state.profile?'':' profile-cover'}" href="${pdf}" target="_blank" rel="noopener" aria-label="${t('View corporate profile PDF','عرض الملف التعريفي للشركة')}">
      ${state.profile?`<img src="/malath.webp" alt=""><small>${corporateName()}</small><strong>${name('profile')}</strong><span>PDF ${icon('ArrowUpRight')}</span>`:'<img src="/profile-cover.webp" alt="">'}
    </a>
  </section>`
}
function projects(){
  const list=state.projects.filter(p=>!p.paused)
  return `<div class="wrap lower standalone"><section>${caption(corporateName())}
    <h1 class="heading">${t('Our projects','مشاريعنا')}</h1>
    <div class="portfolio ${list.length===1?'one':''}">${list.map(p=>`<article class="portfolio-card">
     <a class="photo" data-item="${p.id}" href="${p.id==='master'?'/discover':customPath(p)}"><img src="${esc(cover(p))}" alt="${name(p.id)}"></a>
     <div class="project-info">${p.id==='master'?locationLabel():''}
       <h2>${name(p.id)}</h2><p>${esc(t(p.description,p.arabic))}</p>
       <div class="row"><a class="btn red" data-item="${p.id}" href="${p.id==='master'?'/discover':customPath(p)}">${t('Explore project','اكتشف المشروع')} ${icon('ArrowRight',17)}</a>
       ${p.id==='master'?`<a class="control" href="/menu">${icon('Layers',16)}${t('All options','كل الخيارات')}</a>`:''}</div>
     </div></article>`).join('')}</div>
     ${extras('hub')?`<h2 class="resources">${t('Company resources','موارد الشركة')}</h2><div class="connect-grid">${extras('hub')}</div>`:''}
    </section></div>`
}
function resource(){
  const i=entry(current())
  let body=''
  if(!available(state,i)||i.id==='master')body=`<h1 class="heading">${t('This page is unavailable','هذه الصفحة غير متاحة')}</h1>`
  else if(i.kind==='project'){
    body=`<div class="project-banner"><img src="${esc(cover(i))}" alt=""><div><h1>${name(i.id)}</h1><p>${esc(t(i.description,i.arabic))}</p></div></div>
    <div class="connect-grid">${extras(i.id)}<a class="channel" href="/connect">${icon('Mail')}<span>${t('Contact Malath','تواصل مع ملاذ')}</span>${icon('ArrowRight')}</a></div>`
  }else{
    const f=i.value
    const src=i.kind==='file'?fileUrl(f):''
    body=`<h1 class="heading">${name(i.id)}</h1>`
    if(src){
      if(isImage(f))body+=`<img class="asset-img" src="${esc(src)}" alt="${name(i.id)}">`
      else if(!f.endsWith('.pdf'))body+=player(src,/\.(mp3|m4a|ogg|wav)$/.test(f),name(i.id),false)
      body+=`<div class="cta"><a class="btn red" target="_blank" rel="noopener" href="${esc(src)}">${icon('ExternalLink',17)} ${t('View file','عرض الملف')}</a><a class="control" href="${esc(src)}&amp;download=1" download>${icon('Download',17)} ${t('Download','تنزيل')}</a></div>`
    }else if(i.kind==='link')body+=`<a class="btn red" rel="noopener" href="${esc(i.value)}">${t('Open link','فتح الرابط')} ${icon('ExternalLink',17)}</a>`
    else body+=`<a class="btn red" href="#${i.kind}">${name(i.kind)} ${icon('ArrowRight',16)}</a>`
  }
  return `<div class="wrap lower standalone"><section>${back()}${body}</section></div>`
}
export function corporatePage(){
  if(path()==='/')return landing()
  if(path()==='/profile')return profile()
  if(path()==='/projects')return projects()
  if(current())return resource()
  return ''
}
