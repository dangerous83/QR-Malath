import {randomBytes} from 'node:crypto'
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createServer} from 'node:net'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {homedir} from 'node:os'

// This launcher intentionally has its own local data and staff key.
// A review session never writes to the campaign's hosted store.
const base=fileURLToPath(new URL('.',import.meta.url))
const folder=join(homedir(),'.malath-helmet-zone')
mkdirSync(folder,{mode:0o700,recursive:true})
const path=join(folder,'local-staff-key.txt')
try {writeFileSync(path,randomBytes(32).toString('base64url'),{flag:'wx',mode:0o600})}
catch(e){if(e.code!=='EEXIST')throw e}
const probe=createServer()
probe.listen(0,'127.0.0.1')
await once(probe,'listening')
const port=String(probe.address().port)
await new Promise(resolve=>probe.close(resolve))
const env={...process.env,HOST:'127.0.0.1',PORT:port,ADMIN_KEY:readFileSync(path,'utf8').trim(),DATA_DIR:join(folder,'records')}
for(const k of ['VERCEL','VERCEL_ENV','BLOB_STORE_ID','BLOB_READ_WRITE_TOKEN','PUBLIC_ORIGIN'])delete env[k]
const child=spawn(process.execPath,['server.js'],{cwd:base,env,stdio:['inherit','pipe','inherit']})
child.on('exit',code=>{process.exitCode=code??0})
child.stdout.once('data',()=>{
  const url='http://127.0.0.1:'+port+'/'
  console.log('Open Helmet Zone on this computer at',url)
  console.log('Staff access is in the footer. Your private local key is stored at',path)
  console.log('Keep this window open. Press Ctrl+C to stop the server.')
  if(process.platform==='win32')spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{stdio:'ignore'}).unref()
})
process.on('SIGINT',()=>child.kill())
process.on('SIGTERM',()=>child.kill())
