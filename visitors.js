import {state,t,icon,esc,$,dialog,api,name} from './ui.js'
export function player(text,audio,title,poster=true){
  const url=new URL(text,location.origin)
  const host=url.hostname.replace(/^www\./,'')
  let embed
  if(['youtube.com','youtu.be','youtube-nocookie.com'].includes(host)){
    const slug=url.searchParams.get('v')||url.pathname.split('/').pop()
    if(/^[a-zA-Z0-9_-]{11}$/.test(slug))embed='https://www.youtube-nocookie.com/embed/'+slug
  }else if(['player.vimeo.com','vimeo.com'].includes(host)){
    const slug=url.pathname.split('/').pop()
    if(/^\d+$/.test(slug))embed='https://player.vimeo.com/video/'+slug
  }
  if(host==='drive.google.com'){
    const file=url.pathname.match(/^\/file\/d\/([a-zA-Z0-9_-]+)(?:\/|$)/)?.[1]||url.searchParams.get('id')
    if(file && /^[a-zA-Z0-9_-]+$/.test(file))embed='https://drive.google.com/file/d/'+file+'/preview'
  }
  const tag=audio||/\.(mp3|m4a|ogg|wav|aac)$/i.test(url.pathname)?'audio':'video'
  if(embed)return `<iframe class="movie" title="${title}" allow="autoplay; fullscreen; picture-in-picture" src="${embed}" allowfullscreen></iframe>`
  return `<${tag} ${poster&&tag==='video'?'poster="/helmet.webp"':''} class="${tag==='video'?'movie':'sound'}" controls playsinline preload="metadata" src="${esc(text)}"></${tag}>`
}
export function openMedia(id){
  const link=state.links[id]
  const story=id==='story'
  const label=story?t('Narrated by Aoun','بصوت عون'):name(id)
  dialog(name(id),`
    ${link?player(link,id==='anthem',label):`<img class="movie" src="/${story?'plaza':'helmet'}.webp" alt="">`}
    <div class="content">
    ${story?`<h3>${t('It started with a helmet','بدأت الحكاية بخوذة')}</h3>
    <p>${t('In Abu Dhabi, Husain Mohammed Alfardan saw a place for a community to grow. Where others saw empty spaces, he imagined riders meeting over coffee and local businesses opening their doors.','في أبوظبي، رأى حسين محمد الفردان في المساحات الفارغة فرصة لبناء مجتمع. تخيّل مكاناً يلتقي فيه الدراجون حول فنجان قهوة، وتفتح فيه المشاريع المحلية أبوابها.')}</p>
    <p>${t('The shape came from the riders themselves. A motorcycle helmet became the blueprint for a kiosk. Together, the kiosks form Helmet Zone.','استلهم الفكرة من الدراجين أنفسهم، فتحوّلت خوذة الدراجة النارية إلى تصميم لكشك. ومعاً تشكّل هذه الأكشاك هيلمت زون.')}</p>`:''}
    ${!link?`<p class="muted">${story?t('Aoun’s narration is coming soon.','قريباً بصوت عون.'):t('The Malath anthem has not been released here yet.','لم يُنشر نشيد ملاذ هنا بعد.')}</p>`:
    `<div class="bar"><span>${label}</span><a class="inline textlink" href="${esc(link)}" rel="noopener noreferrer" target="_blank">${t('Open media','فتح الوسائط')} ${icon('ExternalLink',16)}</a></div>`}
    </div>`,'cinema')
}
export function openForm(id,code) {
  const riders=id==='riders'
  const field=(key,label,type='text',required=true,extra='')=>`<label>${label}<input type="${type}" name="${key}" ${required?'required':''} ${extra}></label>`
  dialog(name(id),`<form id="join" class="content">
    <p class="muted">${riders&&!code?t('Meet the Helmet Zone community in Abu Dhabi.','تعرّف على مجتمع هيلمت زون في أبوظبي.'):t('Share your details with the Malath investment team.','شارك بياناتك مع فريق ملاذ للاستثمار.')}</p>
    ${riders?`<div class="choice"><label><input type="radio" name="role" value="rider" checked>${t('Individual rider','درّاج مستقل')}</label><label><input type="radio" name="role" value="club">${t('Motorcycle club','نادي دراجات نارية')}</label></div>`:'<input type="hidden" name="role" value="investor">'}
    ${field('name',t('Full name','الاسم الكامل'),'text',true,'minlength="2" maxlength="100" autocomplete="name" dir="auto"')}
    <div class="two">${field('email',t('Email','البريد الإلكتروني'),'email',true,'autocomplete="email" maxlength="180" dir="ltr"')}
    ${field('phone',t('Phone number','رقم الهاتف'),'tel',true,'autocomplete="tel" maxlength="24" placeholder="+971" dir="ltr"')}</div>
    <div id="organization" ${riders?'hidden':''}>${field('organization',riders?t('Club name','اسم النادي'):t('Company (optional)','الشركة (اختياري)'),'text',false,'maxlength="120" dir="auto"')}</div>
    <label>${t('Message (optional)','رسالة (اختياري)')}<textarea name="message" maxlength="700" rows="3" dir="auto"></textarea></label>
    <input name="fax" hidden aria-hidden="true" autocomplete="off">
    <label class="consent"><input type="checkbox" name="consent" required>${t('I agree that Malath may store my details and contact me about this registration.','أوافق على أن تحتفظ ملاذ ببياناتي وتتواصل معي بخصوص هذا التسجيل.')}</label>
    <p class="error" role="alert"></p>
    <button class="btn red wide">${t('Submit registration','إرسال التسجيل')} ${icon('ArrowRight',18)}</button>
  </form>`)
  const form=$('#join')
  if(riders)form.onchange=()=>{
    const club=form.elements.role.value==='club'
    $('#organization').hidden=!club
    form.elements.organization.required=club
    if(!club)form.elements.organization.value=''
  }
  form.onsubmit=async e=>{
    e.preventDefault()
    const btn=form.querySelector('button'),msg=form.querySelector('.error')
    btn.disabled=true
    msg.textContent=''
    const data=Object.fromEntries(new FormData(form))
    data.phone=data.phone.replace(/[٠-٩۰-۹]/g,digit=>String(digit.charCodeAt(0)%16))
    try{
      const {id:ref}=await api('register',{...data,code,type:id,source:state.source,consent:form.elements.consent.checked,locale:t('en','ar')})
      alertStaff(ref,data.role||(riders?'rider':'investor'))
      if(!form.isConnected)return
      dialog(t('Registration received','تم استلام التسجيل'),`<div class="content success">${icon('Check',36)}<h3>${t('Thank you,','شكراً لك،')} ${esc(data.name.trim())}</h3><p>${t('Your details have been saved for Malath’s team.','تم حفظ بياناتك لدى فريق ملاذ.')}</p><p class="muted">${t('Reference','المرجع')} <bdi>${ref.slice(0,8).toUpperCase()}</bdi></p><button class="btn outline" data-do="close">${t('Close','إغلاق')}</button></div>`)
    }catch(err){
      msg.textContent=err.message==='fields'?t('Check your name, email and phone number (7–15 digits).','تحقق من الاسم والبريد الإلكتروني ورقم الهاتف (من ٧ إلى ١٥ رقماً).'):err.message==='limit'?t('Please wait a minute before trying again.','يرجى الانتظار دقيقة قبل المحاولة مجدداً.'):t('Unable to confirm registration. Please check your connection and try again.','تعذر تأكيد التسجيل. تحقق من الاتصال ثم حاول مجدداً.')
    }finally{btn.disabled=false}
  }
}

// Email Malath that a registration is waiting. Personal details stay on this site.
function alertStaff(ref,role){
  if(location.hostname!=='connect.malathinvestment.com')return
  const code=ref.slice(0,8).toUpperCase()
  const type={investor:'Investor / مستثمر',rider:'Rider / درّاج',club:'Motorcycle club / نادي دراجات نارية'}[role]||role
  fetch('https://formsubmit.co/ajax/d8facaa99ae26ae92510a88f9764f11a',{
    method:'POST',keepalive:true,headers:{'Content-Type':'application/json','Accept':'application/json'},
    body:JSON.stringify({_subject:'Malath Connect • New registration • '+code,_template:'table',
      Type:type,Reference:code,'View details':location.origin+'/#admin'})
  }).then(r=>r.json()).then(r=>{if(String(r.success)!=='true')console.warn('Registration alert:',r.message)}).catch(()=>console.warn('Registration alert not sent'))
}
