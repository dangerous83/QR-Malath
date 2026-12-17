import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
import {defaults} from '../catalog.js'

for(const k of ['BLOB_READ_WRITE_TOKEN','BLOB_STORE_ID','VERCEL','PUBLIC_ORIGIN'])delete process.env[k]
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
