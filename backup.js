// Run from a trusted operator's machine, outside the web root.
import {list,get,put} from '@vercel/blob'
import {createReadStream,createWriteStream} from 'node:fs'
import {mkdir,writeFile,readFile,lstat} from 'node:fs/promises'
import {resolve,dirname,join,sep} from 'node:path'
import {createHash} from 'node:crypto'
import {pipeline} from 'node:stream/promises'

const [mode,target]=process.argv.slice(2)
if(!target||!['export','restore-empty'].includes(mode)||!process.env.BLOB_READ_WRITE_TOKEN)throw Error('Usage: node backup.js export|restore-empty /private/path (requires BLOB_READ_WRITE_TOKEN)')
const dir=resolve(target)
if(dir.startsWith(process.cwd()+sep)||dir===process.cwd())throw Error('Choose a private directory outside the project')
const prefix='campaign/'
const digest=async path=>{
  const hash=createHash('sha256')
  for await(const chunk of createReadStream(path))hash.update(chunk)
  return hash.digest('hex')
}
function local(key){
  if(!/^campaign\/(?:events|leads|settings|history|media)\/[a-zA-Z0-9_.-]+$/.test(key)||key.includes('..'))throw Error('Unexpected object path')
  return join(dir,key)
}
const index=join(dir,'index.json')
if(mode==='export'){
  await mkdir(dir,{mode:0o700})
  const records=[]
  let cursor
  do{
    const page=await list({prefix,cursor,limit:1000})
    for(const blob of page.blobs){
      const key=blob.pathname,path=local(key)
      const item=await get(key,{access:'private',useCache:false})
      if(!item?.stream)throw Error('Missing object during backup')
      await mkdir(dirname(path),{recursive:true,mode:0o700})
      await pipeline(item.stream,createWriteStream(path,{flags:'wx',mode:0o600}))
      records.push({key,type:item.blob.contentType,sha256:await digest(path)})
    }
    cursor=page.hasMore?page.cursor:undefined
  }while(cursor)
  await writeFile(index,JSON.stringify(records),{mode:0o600,flag:'wx'})
  console.log('Exported',records.length,'objects. Encrypt the directory before moving it.')
}else{
  if((await list({prefix,limit:1})).blobs.length)throw Error('Target is not empty')
  const records=JSON.parse(await readFile(index,'utf8'))
  for(const r of records){
    const path=local(r.key)
    if(!(await lstat(path)).isFile()||await digest(path)!==r.sha256)throw Error('Backup verification failed')
  }
  for(const r of records)await put(r.key,createReadStream(local(r.key)),{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:r.type})
  console.log('Restored',records.length,'objects. Rotate credentials and verify in isolation before switching traffic.')
}
