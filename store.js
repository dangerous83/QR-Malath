import { mkdir, readFile, writeFile, rename, readdir, unlink } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { randomUUID } from 'node:crypto'
import { get, put, list, del } from '@vercel/blob'

// The serverless store is private. Never fall back to temporary files on serverless hosts.
const cloud = Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)
const root = process.env.DATA_DIR || '.data'
const prefix = process.env.VERCEL_ENV === 'preview' ? 'preview/' : 'campaign/'
const path = key => prefix + key + '.json'
export const connected = cloud || !process.env.VERCEL
export async function read(key) {
  if (!connected) throw new Error('Storage not connected')
  if (cloud) {
    const item = await get(path(key), {access:'private',useCache:false})
    if (!item) return null
    if (item.statusCode !== 200) throw Error('Read failed')
    return new Response(item.stream).json()
  }
  try { return JSON.parse(await readFile(join(root,path(key)), 'utf8')) }
  catch (e) { if (e.code !== 'ENOENT') throw e; return null }
}
export async function save(key, value) {
  if (!connected) throw new Error('Storage not connected')
  const data = JSON.stringify(value)
  if (cloud) return put(path(key), data, {access:'private',contentType:'application/json',allowOverwrite:true,addRandomSuffix:false})
  const target = join(root,path(key))
  await mkdir(dirname(target),{recursive:true,mode:0o700})
  const temp = target + '.' + randomUUID()
  await writeFile(temp,data,{mode:0o600})
  await rename(temp,target)
}
export async function remove(key) {
  if (cloud) return del(path(key))
  return unlink(join(root,path(key)))
}
export async function keys(dir) {
  if (!connected) throw new Error('Storage not connected')
  const start = prefix + dir + '/'
  if (cloud) {
    let cursor
    const names = []
    do {
      const page = await list({prefix:start,cursor,limit:1000})
      for (const item of page.blobs) names.push(item.pathname.slice(start.length,-5))
      cursor = page.hasMore ? page.cursor : undefined
    } while (cursor)
    return names
  }
  try {return (await readdir(join(root,start))).filter(s=>s.endsWith('.json')).map(s=>s.slice(0,-5))}
  catch(e){if(e.code !== 'ENOENT')throw e;return []}
}
