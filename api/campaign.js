import {registerLead,mailReady,retryMail,recipient} from '../notifications.js'
import { randomUUID, createHash, createHmac, timingSafeEqual, scryptSync } from 'node:crypto'
import { codes, builtIn, offsite, customPath, available } from '../catalog.js'
import { read, save, keys, remove, connected } from '../store.js'

import { config, published, initial, startUpload, localUpload, serveFile, update } from '../content.js'
const secret = process.env.ADMIN_KEY || ''
const hasKey = secret.length >= 24
const fallbackHash = process.env.ADMIN_PASSWORD_HASH || ''
function verifyPassword(value,passwordHash) {
  if (!passwordHash) return equal(value, secret)
  const [kind, salt, hash] = passwordHash.split(':')
  if (kind !== 'scrypt' || !/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{128}$/.test(hash)) return false
  return equal(scryptSync(value, salt, 64).toString('hex'), hash)
}
const origin = process.env.PUBLIC_ORIGIN?.replace(/\/$/, '') || ''
const limited = new Map()
function limit(req, group, count) {
  const ip = (process.env.VERCEL ? req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] : req.socket?.remoteAddress) || 'unknown'
  const k = group + ':' + ip.split(',')[0]
  const now = Date.now()
  if(limited.size>5000) for (const [key,v] of limited) if (v.until<=now) limited.delete(key)
  if (!limited.has(k) || limited.get(k).until<=now) limited.set(k,{until:now+60000,n:0})
  return ++limited.get(k).n > count
}
function equal(a,b) {
  const digest = s=>createHash('sha256').update(s).digest()
  return timingSafeEqual(digest(a),digest(b))
}
const sign = (x,passwordHash) => createHmac('sha256',secret).update('login:'+passwordHash+':'+x).digest('hex')
function signedIn(req,passwordHash) {
  const value = req.headers.cookie?.match(/(?:^|;\s*)hz_admin=(\d+)\.([a-f0-9]{64})(?:;|$)/)
  return !!(hasKey && value && Number(value[1])>Date.now() && equal(sign(value[1],passwordHash),value[2]))
}
const clean = v => typeof v==='string' ? v.trim().replace(/[\u0000-\u001f]/g,' ') : ''
function registration(body) {
  const entry = Object.fromEntries(['type','name','email','phone','organization','role','message','locale','source'].map(k=>[k,clean(body[k])]))
  const {type,name,email,phone,organization,role,message,locale,source} = entry
  if (body.consent !== true || body.fax || !['investors','riders'].includes(type)
    || !['en','ar'].includes(locale) || !['direct','menu','qr'].includes(source)
    || name.length<2 || name.length>100 || organization.length>120 || message.length>700
    || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length>180
    || !/^\+?[0-9 ()-]{7,24}$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g,''))
    || (type==='riders' ? !['rider','club'].includes(role) || (role==='club'&&!organization) : role!=='investor')
  ) return null
  return {...entry,consent:true,created:new Date().toISOString(),id:randomUUID()}
}
async function jsonBody(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  let s=''
  for await(const chunk of req) { s+=chunk; if(s.length>16000) throw Error('Large body') }
  return JSON.parse(s)
}
// Only identifiers and timestamps are stored for analytics. Leads are separate.
const event = (type,id) => save('events/'+[Date.now(),type,id,randomUUID()].join('_'),{})
const allIds=db=>[...codes,'hub','profile',...db.items.map(i=>i.id),...db.projects.map(p=>p.id)]
export default async function campaign(req,res) {
  res.setHeader('Cache-Control','private, no-store, max-age=0')
  res.setHeader('X-Robots-Tag','noindex, nofollow')
  res.setHeader('X-Content-Type-Options','nosniff')
  function send(status,payload){
    res.statusCode=status
    res.setHeader('Content-Type','application/json; charset=utf-8')
    res.end(JSON.stringify(payload))
  }
  const error=(status,code)=>send(status,{error:code})
  try {
    const url = new URL(req.url,'https://local.invalid')
    const q = url.searchParams
    const scan = url.pathname.match(/^\/q\/([a-z0-9-]+)$/)?.[1] || req.query?.scan || q.get('scan')
    const op = q.get('op')
    const passwordHash=connected&&(op==='login'||req.headers.cookie?.includes('hz_admin='))?(await read('settings/security'))?.hash||fallbackHash:fallbackHash
    const admin = signedIn(req,passwordHash)
    const getDb=async()=>connected?await config():initial()
    if(op==='file'&&['GET','HEAD'].includes(req.method))return await serveFile(req,res,q,published(await getDb()))
    if(op==='upload'&&req.method==='POST'){
      if(!admin||req.headers['x-helmet-zone']!=='1'||req.headers['sec-fetch-site']==='cross-site')return error(403,'login')
      await localUpload(req,q.get('key'))
      return send(201,{ok:true})
    }
    if (scan) {
      if(!['HEAD','GET'].includes(req.method)) return error(404,'code')
      const db=published(await getDb())
      if(!allIds(db).includes(scan))return error(404,'code')
      const {links}=db
      const item=[...db.projects,...db.items].find(i=>i.id===scan&&i.id!=='master')
      if (connected && req.method==='GET' && !/bot|crawler|spider|preview|facebookexternalhit/i.test(req.headers['user-agent']||'') && !/prefetch/i.test(req.headers.purpose || req.headers['sec-purpose'] || '')) {
        await event('scan',scan).catch(()=>console.warn('Analytics write failed'))
      }
      res.statusCode=302
      const custom = item?item.kind==='link':offsite(scan,links[scan])
      const target = new URL(item?customPath(item):scan==='profile'?'/profile':scan==='hub'?'/':custom ? links[scan] : builtIn(scan),url)
      if(!custom)target.searchParams.set('from','qr')
      res.setHeader('Location',custom ? target.href : target.pathname+target.search+target.hash)
      return res.end()
    }
    if (req.method==='GET') {
      if(op==='info'){
        const db=await getDb()
        const official=req.headers.host==='connect.malathinvestment.com'&&process.env.VERCEL_ENV==='production'
        return send(200,{...(admin?db:published(db)),connected,admin,origin:origin||(official?'https://connect.malathinvestment.com':''),preview:process.env.VERCEL_ENV==='preview',hasKey})
      }
      if(!admin)return error(401,'login')
      if(op==='stats'){
        const summary={}
        for(const key of await keys('events')){
          const [stamp,kind,id] = key.split('_')
          const day = new Date(Number(stamp)+4*3600000).toISOString().slice(0,10)
          const row = (summary[day] ||= {scan:{},menu:{},signup:{}})
          row[kind][id] = (row[kind][id] || 0) + 1
        }
        return send(200,summary)
      }
      if(op==='leads'){
        const names=(await keys('leads')).sort().reverse()
        const offset=Math.max(0,Number(q.get('offset'))||0)
        const rows=await Promise.all(names.slice(offset,offset+40).map(key=>read('leads/'+key)))
        return send(200,{rows:rows.filter(Boolean),total:names.length,mail:{recipient,ready:mailReady()}})
      }
      return error(404,'route')
    }
    if(req.method!=='POST')return error(405,'method')
    if(!req.headers['content-type']?.startsWith('application/json') || req.headers['x-helmet-zone']!=='1' || req.headers['sec-fetch-site']==='cross-site')return error(403,'origin')
    if(Number(req.headers['content-length'])>16000)return error(413,'size')
    let body
    try {body=await jsonBody(req)}catch{return error(400,'body')}
    if(!body || typeof body!=='object')return error(400,'body')
    if(op==='login' || op==='logout'){
      if(op==='login' && (limit(req,'login',10) || !hasKey || !verifyPassword(clean(body.key),passwordHash)))return error(401,'login')
      const expires=String(Date.now()+8*3600000)
      const cookie=op==='logout'?'':expires+'.'+sign(expires,passwordHash)
      res.setHeader('Set-Cookie','hz_admin='+cookie+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(cookie?28800:0)+(process.env.VERCEL || origin.startsWith('https:') || req.headers['x-forwarded-proto']==='https'?'; Secure':''))
      return send(200,{ok:true})
    }
    if(!connected)return error(503,'offline')
    if(op==='click' && !limit(req,'click',90) && allIds(published(await getDb())).includes(body.id)){
      await event('menu',body.id)
      return send(200,{ok:true})
    }
    if(op==='register'){
      if(limit(req,'submit',12))return error(429,'limit')
      const row=registration(body)
      if(!row)return error(422,'fields')
      if(body.code){
        const db=await getDb()
        const item=db.items.find(i=>i.id===body.code&&i.kind===row.type)
        if(!available(db,item))return error(422,'fields')
        row.code=item.id
        row.project=item.project
        const project=db.projects.find(p=>p.id===item.project)
        row.projectName=project?project.ar+' / '+project.en:'Malath Connect'
      }else row.project='master'
      if(!row.projectName)row.projectName='هيلمت زون / Helmet Zone'
      await registerLead(row)
      await event('signup',row.code||row.type).catch(()=>console.warn('Registration metric failed'))
      return send(201,{id:row.id})
    }
    if(!admin)return error(401,'login')
    if(op==='password'){
      const key=clean(body.next)
      if(!verifyPassword(clean(body.current),passwordHash)||key.length<14||key.length>128)return error(422,'fields')
      const salt=randomUUID().replaceAll('-','')
      await save('settings/security',{hash:'scrypt:'+salt+':'+scryptSync(key,salt,64).toString('hex')})
      res.setHeader('Set-Cookie','hz_admin=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0')
      return send(200,{ok:true})
    }
    if(op==='start')return send(200,await startUpload(body))
    if(['project','item','profile','edit'].includes(op))return send(200,await update(op,body))
    if(op==='retry-mail' && /^\d{13}_[\da-f-]{36}$/.test(body.key)){
      if(limit(req,'mail-retry',20))return error(429,'limit')
      const status=await retryMail(body.key)
      return send(200,{status})
    }
    if(op==='remove' && /^\d{13}_[\da-f-]{36}$/.test(body.key)){
      await remove('leads/'+body.key)
      return send(200,{ok:true})
    }
    return error(404,'route')
  } catch(e) {
    if(!res.headersSent&&['fields','url','conflict'].includes(e.message))return error(e.message==='conflict'?409:422,e.message)
    console.error('Campaign request failed',e.name,e.code || e.status || '')
    if(!res.headersSent)return error(503,'offline')
    res.end()
  }
}
