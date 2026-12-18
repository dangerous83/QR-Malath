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
test('All new registrations notify the fixed Malath inbox. Provider failures keep the lead and staff can retry once',async t=>{
  const request=globalThis.fetch
  const inbox='contact@malathinvestment.com'
  const sent=[]
  let outage=false
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    if(String(url).startsWith(base+'/'))return request(url,options)
    assert.equal(url,'https://api.resend.com/emails')
    sent.push({body:JSON.parse(options.body),key:options.headers['Idempotency-Key']})
    return outage?new Response('',{status:503}):Response.json({id:'test-id'})
  })
  process.env.MAIL_FROM='alerts@example.org'
  process.env.RESEND_API_KEY='test-only'
  t.after(()=>{delete process.env.RESEND_API_KEY;delete process.env.MAIL_FROM})
  const cookie=await admin()
  const row={name:'Test name',organization:'Test team',phone:'+971500000000',email:'test@example.org',
    consent:true,locale:'ar',message:'أهلا',source:'qr',to:'unexpected@example.org'}
  const info=await (await action('info')).json()
  const change=await action('item',{revision:info.revision,project:'master',kind:'investors',en:'Registration',ar:'تسجيل'},cookie)
  const item=(await change.json()).items.at(-1)
  const rows=[['investors','investor'],['riders','rider'],['riders','club'],['investors','investor',item.id]]
  for(const [type,role,code] of rows){
    const res=await action('register',{...row,type,role,code})
    assert.equal(res.status,201)
    const {id}=await res.json()
    assert.equal(sent.at(-1).key,'registration/'+id)
    assert.deepEqual(sent.at(-1).body.to,[inbox])
    assert.ok(sent.at(-1).body.text.includes(row.message))
    assert.ok(!JSON.stringify(sent.at(-1)).includes('unexpected@'))
  }
  assert.equal(sent.length,4)
  assert.ok(sent.at(-1).body.text.includes(item.id))
  assert.equal((await action('register',{...row,type:'riders',role:'club',consent:false})).status,422)
  assert.equal(sent.length,4)
  outage=true
  const failed=await action('register',{...row,type:'riders',role:'rider'})
  assert.equal(failed.status,201)
  const {id}=await failed.json()
  const leads=async()=> (await (await action('leads',null,cookie)).json()).rows
  const saved=(await leads()).find(x=>x.id===id)
  assert.equal(saved.mail.status,'failed')
  const key=Date.parse(saved.created)+'_'+id
  assert.equal((await action('retry-mail',{key})).status,401)
  outage=false
  await Promise.all([action('retry-mail',{key},cookie),action('retry-mail',{key},cookie)])
  assert.equal((await leads()).find(x=>x.id===id).mail.status,'accepted')
  assert.equal(sent.length,6)
  assert.equal(sent[4].key,sent[5].key)
  await action('retry-mail',{key},cookie)
  assert.equal(sent.length,6)
})

test('SMTP requires TLS, sends to Malath only and is inactive on previews',async t=>{
  const mailer=(await import('nodemailer')).default
  const attempts=[]
  t.mock.method(mailer,'createTransport',opts=>({sendMail:async msg=>{
    attempts.push({opts,msg})
    return {accepted:[msg.to]}
  },close:()=>{}}))
  const vars={MAIL_FROM:'alerts@example.org',SMTP_HOST:'smtp.example.org',SMTP_USER:'test',SMTP_PASS:'test-only'}
  Object.assign(process.env,vars)
  t.after(()=>{for(const name of [...Object.keys(vars),'VERCEL_ENV'])delete process.env[name]})
  const row={type:'riders',role:'club',name:'Test name',organization:'Club',phone:'+971500000000',email:'test@example.org',consent:true,locale:'en',source:'menu'}
  const res=await action('register',row)
  assert.equal(res.status,201)
  assert.equal(attempts.length,1)
  assert.equal(attempts[0].opts.requireTLS,true)
  assert.equal(attempts[0].msg.to,'contact@malathinvestment.com')
  assert.ok(attempts[0].msg.text.includes('Motorcycle club'))
  process.env.VERCEL_ENV='preview'
  await action('register',row)
  assert.equal(attempts.length,1)
})
