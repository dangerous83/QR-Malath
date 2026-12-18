// IDs are part of printed URLs. Never rename, recycle or remove them.
export const catalog = {
  master: ['Helmet Zone', 'هيلمت زون'],
  video: ['Project film', 'فيلم المشروع'],
  story: ['Malath’s story', 'قصة ملاذ'],
  investors: ['Investor registration', 'تسجيل المستثمرين'],
  riders: ['Riders & motorcycle clubs', 'الدراجون ونوادي الدراجات النارية'],
  website: ['Malath website', 'موقع ملاذ'],
  instagram: ['Instagram', 'إنستغرام'],
  anthem: ['Malath anthem', 'نشيد ملاذ'],
  whatsapp: ['WhatsApp', 'واتساب']
}
export const codes = Object.keys(catalog)
export const media = ['video','story','anthem']
export const external = ['website','instagram','whatsapp']
export const defaults = Object.freeze({
  master: '', video: 'https://malathinvestment.com/assets/kiosk-helmet-video-DIrWpbFR.mp4',
  story: 'https://drive.google.com/file/d/16kTvt4WJGwD8iPvkH94aXEaIittSfNQf/view', investors: '', riders: '',
  website: 'https://malathinvestment.com/',
  instagram: 'https://www.instagram.com/malath1_uae/',
  whatsapp: 'https://wa.me/971506414156',
  anthem: '/Malath-Anthem.mp3'
})
export function offsite(id, value) {
  return !!value && !media.includes(id)
}
export const builtIn = id => id === 'master' ? '/menu' : '/#'+id
export function supportedUrl(id, text) {
  if (!text) return !external.includes(id)
  try {
    const url = new URL(text)
    return text.length <= 1800 && url.protocol === 'https:' && !url.username && !url.password &&
      !/[\r\n]/.test(text) && !url.pathname.startsWith('/q/') && !url.pathname.startsWith('/api/')
  } catch {return false}
}

// The original printed paths remain valid across the corporate migration.
export const corporate = {
  hub:['Malath Connect','ملاذ كونكت'],
  profile:['Corporate profile','الملف التعريفي للشركة']
}
export const helmet = {
  id:'master',en:'Helmet Zone',ar:'هيلمت زون',cover:'/helmet.webp',
  description:'A meeting place for riders and local businesses at helmet-shaped coffee kiosks in Abu Dhabi.',
  arabic:'وجهة تجمع الدرّاجين وأصحاب المشاريع المحلية حول أكشاك القهوة المصمّمة على شكل خوذة في أبوظبي.'
}
export const types = {
  pdf:'application/pdf', jpg:'image/jpeg',png:'image/png',webp:'image/webp',
  mp4:'video/mp4', webm:'video/webm', mp3:'audio/mpeg', wav:'audio/wav',m4a:'audio/mp4',ogg:'audio/ogg'
}
export const maxFile=250*1024*1024
export const isImage=file=>/\.(jpg|webp|png)$/.test(file)
export const fileUrl=file=>'/api/campaign?op=file&key='+file
export const customPath=item=>item.kind==='link'?item.value:item.kind==='project'?'/projects/'+item.id:'/view/'+item.id
export const available=(db,item)=>!!item&&!item.paused&&(!item.project||item.project==='hub'||db.projects.some(p=>p.id===item.project&&!p.paused))

