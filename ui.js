import {createElement,Globe,ArrowUpRight,ArrowRight,Play,QrCode,ChevronRight,ChevronLeft,LockKeyhole,Users,Headphones,Music2,Share2,Copy,Download,X,Check,LogOut,Link2,ChartColumn,Settings2,Search,RefreshCw,TrendingUp,MapPin,ArrowLeft,Menu,UserRound,Mail,Clapperboard,BookOpen,ExternalLink,Building2,Motorbike,Trash2,Pencil,FileDown,CircleAlert,ChevronDown,LayoutDashboard,Volume2,ShieldCheck} from 'lucide'
import {siInstagram,siWhatsapp} from 'simple-icons'
import {catalog} from './catalog.js'
const icons={Globe,ArrowUpRight,ArrowRight,Play,QrCode,ChevronRight,ChevronLeft,LockKeyhole,Users,Headphones,Music2,Share2,Copy,Download,X,Check,LogOut,Link2,ChartColumn,Settings2,Search,RefreshCw,TrendingUp,MapPin,ArrowLeft,Menu,UserRound,Mail,Clapperboard,BookOpen,ExternalLink,Building2,Motorbike,Trash2,Pencil,FileDown,CircleAlert,ChevronDown,LayoutDashboard,Volume2,ShieldCheck}
export function icon(key,size=20){
  if(key==='instagram'||key==='whatsapp')return `<svg width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" d="${(key==='instagram'?siInstagram:siWhatsapp).path}"/></svg>`
  return createElement(icons[key],{width:size,height:size,'stroke-width':1.75,'aria-hidden':'true',class:'ic-'+key}).outerHTML
}
export const state={ar:localStorage.getItem('hz-lang')==='ar'||(!localStorage.getItem('hz-lang')&&navigator.language.startsWith('ar')),connected:false,admin:false,links:{},source:location.search.includes('from=qr')?'qr':'direct'}
export const t=(en,ar)=>state.ar?ar:en
export const name=id=>catalog[id][Number(state.ar)]
export const esc=v=>String(v??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))
export const $=s=>document.querySelector(s)
export const sheet=$('#sheet')
export function dialog(title,html,mode=''){
  if(sheet.querySelector('#feedback'))document.body.append($('#feedback'))
  sheet.className=mode
  sheet.innerHTML=`<div class="dialog-head"><h2 id="sheet-title">${title}</h2><button class="circle" data-do="close" aria-label="${t('Close','إغلاق')}">${icon('X')}</button></div>${html}`
  if(!sheet.open)sheet.showModal()
  sheet.scrollTop=0
}
let timer
export function notify(msg){
  const f=$('#feedback')
  f.textContent=msg;f.classList.add('show');clearTimeout(timer)
  if(sheet.open)sheet.append(f);else document.body.append(f)
  timer=setTimeout(()=>f.classList.remove('show'),3200)
}
export async function api(op,data,keepalive=false){
  const response=await fetch('/api/campaign?op='+op,data?{method:'POST',headers:{'Content-Type':'application/json','X-Helmet-Zone':'1'},body:JSON.stringify(data),keepalive}:{cache:'no-store'})
  const obj=await response.json()
  if(!response.ok)throw Error(obj.error||'offline')
  return obj
}
export const address=id=>(state.origin||location.origin)+'/q/'+id
export function download(blob,file) {
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob);link.download=file;link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),20000)
}
export const languages=()=>`<button class="lang" data-do="language" lang="${t('ar','en')}">${icon('Globe',17)} ${t('العربية','English')}</button>`
export const logo=()=>`<a class="brand" href="/" aria-label="${t('Malath home','ملاذ')}"><img width="78" height="37" src="/malath.webp" alt="ملاذ"><span>MALATH</span></a>`
