import nodemailer from 'nodemailer'
import {save,updateLead} from './store.js'

// Only the server selects the destination. Never take headers or addresses from form data.
export const recipient='contact@malathinvestment.com'
function sender(){
  const env=process.env
  if(env.VERCEL_ENV && env.VERCEL_ENV!=='production')return null
  // Without a mail account, alert through FormSubmit. It never receives personal details.
  const relay=env.VERCEL_ENV==='production'?{relay:true}:null
  if(!env.RESEND_API_KEY&&!env.SMTP_HOST)return relay
  const from=env.MAIL_FROM?.trim()
  if(!from||!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(from))return null
  if(env.RESEND_API_KEY)return {from,token:env.RESEND_API_KEY}
  const port=Number(env.SMTP_PORT||587)
  if(!env.SMTP_HOST||!env.SMTP_USER||!env.SMTP_PASS||![465,587].includes(port))return null
  return {from,options:{host:env.SMTP_HOST,port,secure:port===465,requireTLS:true,
    auth:{user:env.SMTP_USER,pass:env.SMTP_PASS},connectionTimeout:5000,greetingTimeout:5000,
    socketTimeout:10000,disableUrlAccess:true,disableFileAccess:true}}
}
export const mailReady=()=>Boolean(sender())

function compose(row){
  const role={investor:'Investor / مستثمر',rider:'Rider / درّاج',club:'Motorcycle club / نادي دراجات نارية'}[row.role]
  const ref=row.id.slice(0,8).toUpperCase()
  const subject='Malath Connect • '+role+' • '+ref
  const text=[
    'طلب تسجيل جديد | New registration',
    'نوع التسجيل / Type — '+role,
    'المشروع / Project — '+(row.projectName||row.project),
    row.code&&'رمز التسجيل / QR — '+row.code,
    'الاسم / Name — '+row.name,
    'البريد الإلكتروني / Email — '+row.email,
    'الهاتف / Phone — '+row.phone,
    row.organization&&'الجهة / Company or club — '+row.organization,
    row.message&&'الرسالة / Message — '+row.message,
    '', 'المرجع / Reference — '+row.id,
    'وقت التسجيل / Registered (UTC) — '+row.created,
    'المصدر / Source — '+row.source+' • '+row.locale
  ].filter(v=>typeof v==='string'&&v.length).join('\n')
  return {subject,text}
}
async function alertStaff(row){
  const site='https://connect.malathinvestment.com'
  const response=await fetch('https://formsubmit.co/ajax/'+recipient,{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(9000),
    headers:{'Content-Type':'application/json','Accept':'application/json','Origin':site,'Referer':site+'/register'},
    body:JSON.stringify({
      _subject:compose(row).subject,_template:'table',_captcha:'false',
      'New registration':'طلب تسجيل جديد',
      'Reference':row.id.slice(0,8).toUpperCase(),
      'Registered (UTC)':row.created,
      'View details':site+'/#admin'
    })
  })
  const result=await response.json().catch(()=>({}))
  if(!response.ok||String(result.success)!=='true'){
    console.warn('Registration alert not accepted',response.status,String(result.message||'').slice(0,200))
    throw Error('Alert submission failed')
  }
}
async function send(row,config){
  if(config.relay)return alertStaff(row)
  const from='Malath Connect <'+config.from+'>'
  const message=compose(row)
  if(config.token){
    const response=await fetch('https://api.resend.com/emails',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(9000),
      headers:{'Authorization':'Bearer '+config.token,'Content-Type':'application/json','Idempotency-Key':'registration/'+row.id},
      body:JSON.stringify({...message,from,to:[recipient]})
    })
    if(!response.ok||!(await response.json()).id)throw Error('Mail submission failed')
  }else{
    const client=nodemailer.createTransport(config.options)
    try{
      const result=await client.sendMail({...message,from,to:recipient,
        messageId:'<'+row.id+'@'+config.from.split('@')[1]+'>'})
      if(!result.accepted?.includes(recipient))throw Error('SMTP recipient rejected')
    }finally{client.close()}
  }
}

async function deliver(key,row,config){
  let status='accepted'
  try{await send(row,config)}catch{status='failed'}
  // Never recreate a deleted registration or overwrite a more recent attempt.
  await updateLead(key,current=>current.mail?.started===row.mail.started&&current.mail.status==='sending'?
    {...current,mail:{status,updated:Date.now()}}:null)
  return status
}
export async function registerLead(row){
  const key=Date.parse(row.created)+'_'+row.id
  const config=sender()
  row.mail=config?{status:'sending',started:Date.now()}:{status:'pending'}
  await save('leads/'+key,row)
  if(config){
    // A stored registration is successful even during provider outages.
    try{await deliver(key,row,config)}catch{console.warn('Unable to record registration email status')}
  }
}
export async function retryMail(key){
  const config=sender()
  if(!config)return 'pending'
  const claimed=await updateLead(key,row=>{
    if(!row.mail||row.mail.status==='accepted'||(row.mail.status==='sending'&&Date.now()-row.mail.started<120000))return null
    return {...row,mail:{status:'sending',started:Date.now()}}
  })
  return claimed?deliver(key,claimed,config):'unavailable'
}
