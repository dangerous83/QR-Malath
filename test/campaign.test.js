import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
import {defaults} from '../catalog.js'

for(const k of ['BLOB_READ_WRITE_TOKEN','BLOB_STORE_ID','VERCEL','VERCEL_ENV','PUBLIC_ORIGIN','MAIL_FROM','RESEND_API_KEY','SMTP_HOST','SMTP_PORT','SMTP_USER','SMTP_PASS'])delete process.env[k]
process.env.DATA_DIR=await mkdtemp(join(tmpdir(),'hz-test-'))
process.env.ADMIN_KEY=randomBytes(32).toString('hex')
const handler=(await import('../api/campaign.js')).default
const server=createServer(handler)
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const base='http://127.0.0.1:'+server.address().port
after(async()=>{server.close();await rm(process.env.DATA_DIR,{recursive:true})})
const action=(op,body,cookie='')=>fetch(base+'/api/campaign?op='+op,{
  method:body?'POST':'GET',headers:{cookie,'X-Helmet-Zone':'1','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined
})
const admin=async()=>(await action('login',{key:process.env.ADMIN_KEY})).headers.get('set-cookie').split(';')[0]
const scan=code=>fetch(base+'/q/'+code,{redirect:'manual'})
test('All codes redirect. Changing the website destination preserves its printed path and scan history',async()=>{
  for(const [k,v] of Object.entries(defaults)){
    const res=await scan(k)
    assert.equal(res.status,302)
    assert.match(res.headers.get('cache-control'),/no-store/)
    assert.equal(res.headers.get('location'), ['website','instagram','whatsapp'].includes(k)?v:k==='master'?'/menu?from=qr':'/?from=qr#'+k)
  }
  const cookie=await admin()
  const update={id:'website',previous:defaults.website,value:'https://malathinvestment.com/helmet-system'}
  assert.equal((await action('edit',update)).status,401)
  assert.equal((await action('edit',{...update,value:'javascript:void(0)'},cookie)).status,422)
  assert.equal((await action('edit',update,cookie)).status,200)
  assert.equal((await scan('website')).headers.get('location'),update.value)
  assert.equal((await action('edit',update,cookie)).status,409)
  await action('click',{id:'website'})
  const stats=Object.values(await (await action('stats',null,cookie)).json())
  assert.equal(stats.reduce((s,d)=>s+(d.scan.website||0),0),2)
  assert.equal(stats.reduce((s,d)=>s+(d.menu.website||0),0),1)
})
test('Consent and club details are required. Only signed-in staff can see or remove leads',async()=>{
  const row={name:'Test Rider',email:'test@example.org',phone:'+971500000000',type:'riders',role:'club',source:'menu',locale:'ar'}
  assert.equal((await action('register',row)).status,422)
  assert.equal((await action('register',{...row,consent:true})).status,422)
  assert.equal((await action('register',{...row,consent:true,organization:'Test Club'})).status,201)
  assert.equal((await action('register',{...row,consent:true,type:'investors',role:'investor'})).status,201)
  assert.equal((await action('leads')).status,401)
  assert.equal((await action('stats')).status,401)
  const cookie=await admin()
  const data=await (await action('leads',null,cookie)).json()
  assert.equal(data.total,2)
  assert.ok(data.rows.some(r=>r.organization==='Test Club'))
  const record=data.rows[0]
  const key=Date.parse(record.created)+'_'+record.id
  assert.equal((await action('remove',{key})).status,401)
  assert.equal((await action('remove',{key},cookie)).status,200)
  assert.equal((await (await action('leads',null,cookie)).json()).total,1)
  assert.equal((await action('leads',null,cookie+'x')).status,401)
})

test('Project pages and codes keep their address, respect pause, and attribute registrations',async()=>{
  const cookie=await admin()
  const change=async (op,body)=>{
    const {revision}=await (await action('info',null,cookie)).json()
    const response=await action(op,{...body,revision},cookie)
    assert.equal(response.status,200)
    return response.json()
  }
  assert.equal((await scan('hub')).headers.get('location'),'/?from=qr')
  assert.equal((await scan('profile')).headers.get('location'),'/profile?from=qr')
  const title={en:'Abu Dhabi',ar:'أبوظبي'}
  assert.equal((await action('project',title)).status,401)
  const p=(await change('project',title)).projects.at(-1)
  assert.equal((await scan(p.id)).headers.get('location'),'/projects/'+p.id+'?from=qr')
  const item=(await change('item',{...title,project:p.id,kind:'link',value:'https://example.com/one'})).items.at(-1)
  assert.equal((await scan(item.id)).headers.get('location'),item.value)
  await change('item',{...item,value:'https://example.com/two'})
  assert.equal((await scan(item.id)).headers.get('location'),'https://example.com/two')
  assert.equal((await action('item',{...item,revision:0},cookie)).status,409)
  await change('item',{...item,kind:'investors'})
  const data={type:'investors',role:'investor',code:item.id,name:'Test Visitor',email:'qa@example.com',phone:'0501234567',source:'qr',locale:'en',consent:true}
  const result=await action('register',data)
  const {id}=await result.json()
  const lead=(await (await action('leads',null,cookie)).json()).rows.find(x=>x.id===id)
  assert.equal(lead.project,p.id)
  await change('project',{...p,paused:true})
  assert.equal((await scan(item.id)).status,404)
  assert.equal((await action('register',data)).status,422)
  await change('project',p)
  assert.equal((await scan(item.id)).status,302)
})
test('Only a published, validated PDF can be served as the profile, with byte range support',async()=>{
  const cookie=await admin()
  const publish=async bytes=>{
    const {file}=await (await action('start',{type:'application/pdf',size:bytes.length},cookie)).json()
    const r=await fetch(base+'/api/campaign?op=upload&key='+file,{method:'POST',body:bytes,headers:{cookie,'X-Helmet-Zone':'1'}})
    assert.equal(r.status,201)
    const url=base+'/api/campaign?op=file&key='+file
    assert.equal((await fetch(url)).status,404)
    const {revision}=await (await action('info')).json()
    const result=await action('profile',{revision,file},cookie)
    return {url,status:result.status}
  }
  assert.equal((await action('start',{type:'application/pdf',size:5})).status,401)
  assert.equal((await action('start',{type:'text/html',size:1},cookie)).status,422)
  assert.equal((await publish('<html>')).status,422)
  const data=await import('node:fs/promises').then(fs=>fs.readFile('public/Malath-Overview.pdf'))
  const {url,status}=await publish(data)
  assert.equal(status,200)
  const res=await fetch(url,{headers:{Range:'bytes=0-4'}})
  assert.equal(res.status,206)
  assert.equal(await res.text(),'%PDF-')
  await publish(data)
  assert.equal((await fetch(url)).status,404)
  assert.equal((await scan('profile')).headers.get('location'),'/profile?from=qr')
})
test('Password rotation invalidates the prior shared session',async()=>{
  const cookie=await admin()
  const next=randomBytes(24).toString('hex')
  assert.equal((await action('password',{current:process.env.ADMIN_KEY,next},cookie)).status,200)
  assert.equal((await action('stats',null,cookie)).status,401)
  assert.equal((await action('login',{key:next})).status,200)
})
