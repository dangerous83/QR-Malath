import {state,t,esc,icon,dialog,sheet,name,address,download,notify,$} from './ui.js'
import {codes,catalog} from './catalog.js'
const labels={master:'Helmet Zone',video:'Project film',story:'Malath story',investors:'Investors',riders:'Riders and clubs',website:'Malath website',instagram:'Instagram',anthem:'Malath anthem',whatsapp:'WhatsApp'}
const cache=new Map()
async function matrix(id){
  const url=address(id)
  if(cache.has(url))return cache.get(url)
  const QR=(await import('qrcode')).default
  const {modules}=QR.create(url,{errorCorrectionLevel:'Q'})
  const n=modules.size+8
  const runs=[]
  for(let y=0;y<modules.size;y++){
    let x=0
    while(x<modules.size){
      if(!modules.get(y,x)){x++;continue}
      const start=x
      while(x<modules.size&&modules.get(y,x))x++
      runs.push([start+4,y+4,x-start])
    }
  }
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${n*60}" height="${n*60}" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path fill="black" d="${runs.map(([x,y,w])=>`M${x} ${y}h${w}v1h-${w}z`).join('')}"/></svg>`
  const result={runs,n,svg}
  cache.set(url,result)
  return result
}
export async function drawQR(node,id){
  const {svg}=await matrix(id)
  node.innerHTML=svg
}
async function generate(id,format){
  const {runs,n,svg}=await matrix(id)
  if(format==='svg')return new Blob([svg],{type:'image/svg+xml'})
  if(format==='png'){
    const canvas=document.createElement('canvas')
    const u=Math.ceil(2400/n)
    canvas.width=canvas.height=n*u
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='white';ctx.fillRect(0,0,n*u,n*u);ctx.fillStyle='black'
    for(const [x,y,w] of runs)ctx.fillRect(x*u,y*u,w*u,u)
    return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG')),'image/png'))
  }
  const {PDFDocument,StandardFonts,rgb}=await import('pdf-lib')
  const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.HelveticaBold)
  const page=pdf.addPage([420,595])
  const center=(text,y,size,color=rgb(.07,.07,.07))=>page.drawText(text,{font,size,x:(420-font.widthOfTextAtSize(text,size))/2,y,color})
  center('MALATH    /    HELMET ZONE',528,12,rgb(.85,.05,.09))
  center(labels[id],475,23)
  const u=300/n
  for(const [x,y,w] of runs)page.drawRectangle({x:60+x*u,y:441-(y+1)*u,width:w*u,height:u,color:rgb(0,0,0)})
  center(address(id),104,Math.min(10,350/font.widthOfTextAtSize(address(id),1)))
  if(!state.origin||state.preview)center('TEST ONLY  /  DOMAIN NOT CONFIRMED',52,10,rgb(.85,.05,.09))
  return new Blob([await pdf.save()],{type:'application/pdf'})
}
const filename=(id,ext)=>'Malath-'+id+(!state.origin||state.preview?'-TEST':'')+'.'+ext
export async function zipAll(button){
  const original=button.innerHTML
  button.disabled=true
  try{
    const {zipSync}=await import('fflate')
    const files={}
    for(const [i,id] of codes.entries()){
      button.textContent=`${i+1} / 9`
      for(const ext of ['svg','png','pdf'])files[filename(id,ext)]=new Uint8Array(await (await generate(id,ext)).arrayBuffer())
    }
    download(new Blob([zipSync(files,{level:2})],{type:'application/zip'}),filename('Helmet-Zone','zip'))
  }catch{notify(t('Download failed. Try again.','تعذر التنزيل. حاول مجدداً.'))}
  finally{button.disabled=false;button.innerHTML=original}
}
export function printNote(){
  return !state.origin||state.preview?`<p class="notice">${t('Test links only. Confirm the permanent domain before printing.','روابط للاختبار فقط. ثبّت النطاق الدائم قبل الطباعة.')}</p>`:''
}
export async function share(id){
  const url=address(id)
  dialog(t('Share QR','مشاركة الرمز'),`<div class="content centered">
    <label class="picker"><select aria-label="${t('QR destination','وجهة الرمز')}">${codes.map(k=>`<option value="${k}" ${k===id?'selected':''}>${name(k)}${k==='master'?t(' • All options',' • كل الخيارات'):''}</option>`).join('')}</select></label>
    <div class="qr" id="bigqr" role="img" aria-label="${esc(name(id))}"></div>
    <div class="short-url" dir="ltr">${esc(url)}</div>
    <div class="row centered"><button class="control" id="copy">${icon('Copy',16)} ${t('Copy link','نسخ الرابط')}</button>
    ${navigator.share?`<button class="control" id="native">${icon('Share2',16)} ${t('Share','مشاركة')}</button>`:''}</div>
    <div class="formats">${['PNG','SVG','PDF'].map(type=>`<button class="control" data-format="${type.toLowerCase()}">${icon('Download',16)} ${type}</button>`).join('')}</div>
    ${printNote()}</div>`,'share-sheet')
  $('.picker select').onchange=e=>share(e.target.value)
  $('#copy').onclick=async e=>{
    const btn=e.currentTarget
    try{await navigator.clipboard.writeText(url);btn.textContent=t('Copied','تم النسخ')}
    catch{const range=document.createRange();range.selectNodeContents($('.short-url'));getSelection().removeAllRanges();getSelection().addRange(range)}
  }
  if($('#native'))$('#native').onclick=()=>navigator.share({title:catalog[id][0],url}).catch(()=>{})
  sheet.querySelectorAll('[data-format]').forEach(button=>button.onclick=async()=>{
    button.disabled=true
    try{const f=button.dataset.format;download(await generate(id,f),filename(id,f))}
    catch{notify(t('Could not download. Try again.','تعذر التنزيل. حاول مرة أخرى.'))}
    finally{button.disabled=false}
  })
  await drawQR($('#bigqr'),id)
}
