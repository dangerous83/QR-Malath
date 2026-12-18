import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import campaign from './api/campaign.js'
const dev=process.argv.includes('--dev')
const vite=dev ? await (await import('vite')).createServer({server:{middlewareMode:true,fs:{deny:['.env*','**/.data/**','**/*.pem','**/*.key']}}}) : null
const types={'.mp3':'audio/mpeg','.jpg':'image/jpeg','.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.pdf':'application/pdf','.svg':'image/svg+xml'}
const server=createServer(async(req,res)=>{
  const url = new URL(req.url,'http://localhost')
  const path = ['/','/discover','/menu','/register','/connect','/projects','/profile'].includes(url.pathname.replace(/\/$/,'')||'/')||/^\/(projects|view)\/[a-z0-9-]+$/.test(url.pathname)?'/index.html':url.pathname
  if(path==='/api/campaign'||path.startsWith('/q/'))return campaign(req,res)
  if(vite) return vite.middlewares(req,res)
  try{
    if(!/^\/[a-zA-Z0-9._/-]+$/.test(path) || path.includes('..') || !types[extname(path)])throw Error()
    const bytes=await readFile('dist'+path)
    res.setHeader('Content-Type',types[extname(path)])
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','strict-origin-when-cross-origin')
    res.setHeader('X-Frame-Options','SAMEORIGIN')
    res.end(bytes)
  }catch{res.writeHead(404);res.end('Not found')}
})
server.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>console.log('Malath Connect listening on port',server.address().port))
