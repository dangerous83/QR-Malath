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
  anthem: ''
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
