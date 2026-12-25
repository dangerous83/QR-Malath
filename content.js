import {randomUUID} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {mkdir,stat} from 'node:fs/promises'
import {createWriteStream} from 'node:fs'
import {pipeline} from 'node:stream/promises'
import {Readable} from 'node:stream'
import {join} from 'node:path'
import {get} from '@vercel/blob'
import {generateClientTokenFromReadWriteToken} from '@vercel/blob/client'
import {cloud,prefix,root,read,transaction} from './store.js'
import {codes,defaults,helmet,types,maxFile,media,supportedUrl,isImage,fileUrl,available} from './catalog.js'

// Saved settings may still hold the previous film address.
const film=link=>link===undefined||link==='https://malathinvestment.com/assets/kiosk-helmet-video-DIrWpbFR.mp4'?defaults.video:link
export const initial=raw=>raw?.revision?{...raw,links:{...raw.links,anthem:raw.links?.anthem||defaults.anthem,video:film(raw.links?.video)}}:{revision:0,projects:[helmet],items:[],links:{...defaults,...raw,anthem:raw?.anthem||defaults.anthem,video:film(raw?.video)},profile:'',files:{}}
export const config=async()=>initial(await read('settings/links'))
export function published(db){
  return {...db,projects:db.projects.filter(p=>!p.paused),items:db.items.filter(i=>available(db,i))}
}
const validFile=/^[0-9a-f-]{36}\.[a-z0-9]{3,4}$/
const mime=file=>types[file.split('.').pop()]
const path=file=>prefix+'media/'+file
function check(valid){if(!valid)throw Error('fields')}
export async function startUpload({type,size}){
  const ext=Object.keys(types).find(k=>types[k]===type)
  check(ext&&Number.isInteger(size)&&size>0&&size<=maxFile)
  const file=randomUUID()+'.'+ext
  if(!cloud)return {file}
  const token=await generateClientTokenFromReadWriteToken({pathname:path(file),allowedContentTypes:[type],maximumSizeInBytes:size,allowOverwrite:false,addRandomSuffix:false,validUntil:Date.now()+45*60*1000})
  return {file,token,pathname:path(file)}
}
export async function localUpload(req,file){
  check(!cloud&&validFile.test(file)&&mime(file)&&Number(req.headers['content-length'])<=maxFile)
  const dir=join(root,prefix,'media')
  await mkdir(dir,{recursive:true,mode:0o700})
  await pipeline(req,createWriteStream(join(dir,file),{flags:'wx',mode:0o600}))
}
async function binary(file,range){
  check(validFile.test(file)&&mime(file))
  if(cloud){
    const item=await get(path(file),{access:'private',useCache:false,headers:range?{Range:range}:{}})
    check(item?.stream)
    return {stream:Readable.fromWeb(item.stream),length:item.blob.size,partial:item.headers.get('content-range')}
  }
  const src=join(root,path(file))
  const {size}=await stat(src)
  if(!range)return {stream:createReadStream(src),length:size}
  const [a,b]=range.slice(6).split('-')
  const start=a?Number(a):Math.max(0,size-Number(b)),end=a&&b?Math.min(Number(b),size-1):size-1
  check(start<=end)
  return {stream:createReadStream(src,{start,end}),length:end-start+1,partial:`bytes ${start}-${end}/${size}`}
}
async function validateFile(file){
  const {stream}=await binary(file,'bytes=0-63')
  const chunks=[]
  for await(const buf of stream){chunks.push(buf);if(buf.length>=64)break}
  const bytes=Buffer.concat(chunks),head=bytes.toString('latin1'),hex=bytes.toString('hex')
  check(({pdf:head.startsWith('%PDF-'),png:hex.startsWith('89504e470d0a1a0a'),jpg:hex.startsWith('ffd8ff'),
    webp:head.startsWith('RIFF')&&head.slice(8,12)==='WEBP',mp4:head.slice(4,8)==='ftyp',m4a:head.slice(4,8)==='ftyp',
    webm:hex.startsWith('1a45dfa3'),mp3:head.startsWith('ID3')||/^ff[ef]/.test(hex),
    wav:head.startsWith('RIFF')&&head.slice(8,12)==='WAVE',ogg:head.startsWith('OggS')
  })[file.split('.').pop()])
}
export async function serveFile(req,res,q,db){
  const file=q.get('key')
  if(!file||![db.profile,...Object.values(db.files),...db.items.filter(i=>i.kind==='file').map(i=>i.value),...db.projects.map(p=>p.cover)].includes(file)){
    res.statusCode=404;return res.end()
  }
  const range=req.headers.range
  if(range&&!/^bytes=(?:\d+-\d*|-\d+)$/.test(range)){res.statusCode=416;return res.end()}
  const {stream,length,partial}=await binary(file,range)
  res.setHeader('Content-Type',mime(file))
  res.setHeader('Content-Length',length)
  res.setHeader('Accept-Ranges','bytes')
  res.setHeader('Content-Disposition',(q.has('download')?'attachment':'inline')+'; filename="Malath-'+(file===db.profile?'Profile.pdf':file)+'"')
  if(partial){res.statusCode=206;res.setHeader('Content-Range',partial)}
  if(req.method==='HEAD'){stream.destroy();return res.end()}
  await pipeline(stream,res)
}
const text=(v,n=85)=>typeof v==='string'?v.trim().slice(0,n):''
export function update(op,b){
  return transaction(async raw=>{
    const db=initial(raw),{id}=b
    if(b.revision!==db.revision&&!(op==='edit'&&b.revision===undefined&&codes.includes(id)))throw Error('conflict')
    if(op==='edit'){
      check(codes.includes(id)&&typeof b.value==='string')
      if(db.links[id]!==b.previous)throw Error('conflict')
      if(b.file){
        check(media.includes(id)&&(id==='anthem'?/\.(mp3|wav|ogg|m4a)$/:/\.(mp4|webm)$/).test(b.file))
        await validateFile(b.file)
        db.files[id]=b.file
        db.links[id]=fileUrl(b.file)
      }else{
        if(!supportedUrl(id,b.value.trim()))throw Error('url')
        db.links[id]=b.value.trim()
        delete db.files[id]
      }
    }else if(op==='profile'){
      check(typeof b.file==='string'&&b.file.endsWith('.pdf'))
      await validateFile(b.file)
      db.profile=b.file
    }else{
      const project=op==='project'
      const list=project?db.projects:db.items
      const old=list.find(x=>x.id===id)
      check(!id||old)
      const item={id:old?.id||(project?'p-':'c-')+randomUUID().replaceAll('-','').slice(0,16),en:text(b.en),ar:text(b.ar),paused:b.paused===true,kind:project?'project':b.kind}
      check(item.en&&item.ar)
      if(project){
        item.description=text(b.description,500)
        item.arabic=text(b.arabic,500)
        item.cover=b.file||old?.cover||'/city.webp'
        if(id==='master')item.paused=false
        if(b.file){check(isImage(b.file));await validateFile(b.file)}
      }else{
        item.project=b.project
        check(b.project==='hub'||db.projects.some(p=>p.id===b.project))
        check(['file','link','investors','riders'].includes(b.kind))
        if(b.kind==='file'){
          item.value=b.file||(old?.kind==='file'&&old.value)
          check(item.value)
          await validateFile(item.value)
        }else if(b.kind==='link'){
          item.value=text(b.value,1801)
          check(item.value&&supportedUrl('website',item.value))
        }
      }
      if(old)list[list.indexOf(old)]=item
      else list.push(item)
    }
    db.revision++
    return db
  })
}
