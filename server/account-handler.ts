import {createHash,createHmac,randomBytes,randomUUID,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {z} from 'zod'
import {ACCOUNT_PROGRESS_LIMIT,accountProgress,languageRule,passwordRule,progressRule,usernameRule} from '../src/account-progress.js'
import {createProfile} from '../src/bank.js'
import {initialTutorial,startTutorial} from '../src/tutorial.js'

export type Query=(sql:string,parameters?:unknown[])=>Promise<{rows:Record<string,unknown>[]}>
const derive=promisify(scrypt) as (password:string,salt:Buffer,size:number,options:{N:number;r:number;p:number;maxmem:number})=>Promise<Buffer>
const passwordOptions={N:2**17,r:8,p:1,maxmem:192*1024*1024}
const dummyHash=`${'0'.repeat(32)}:${'0'.repeat(128)}`
const sessionSeconds=14*24*60*60
const noStore={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
const credentials=z.object({username:usernameRule,password:passwordRule})
const options=z.object({language:languageRule,dark:z.boolean(),guestProgress:progressRule.optional()})
const change=z.object({accountId:z.uuid(),version:z.number().int().nonnegative(),progress:progressRule})
const identity=z.object({accountId:z.uuid()})
const publicAccount=(row:Record<string,unknown>)=>({id:row.id,username:row.username,version:row.version,progress:row.progress})
const reply=(status:number,payload:unknown,headers?:HeadersInit)=>Response.json(payload,{status,headers:{...noStore,...headers}})
const fail=(status:number,error:string)=>reply(status,{error})
const digest=(value:string)=>createHash('sha256').update(value).digest('hex')
const hashPassword=async(password:string,salt=randomBytes(16))=>`${salt.toString('hex')}:${(await derive(password,salt,64,passwordOptions)).toString('hex')}`
const secureCookie=(request:Request)=>new URL(request.url).protocol==='https:'
const cookieName=(request:Request)=>secureCookie(request)?'__Host-kidbank-session':'kidbank-session'

function cookie(request:Request,token:string,maxAge:number){
 return `${cookieName(request)}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secureCookie(request)?'; Secure':''}`
}

function sessionHash(request:Request){
 const token=request.headers.get('cookie')?.split(';').map(part=>part.trim()).find(part=>part.startsWith(`${cookieName(request)}=`))?.split('=')[1]
 return token&&/^[A-Za-z0-9_-]{43}$/.test(token)?digest(token):null
}

async function passwordMatches(password:string,stored:unknown){
 const hash=typeof stored==='string'?stored:dummyHash
 const salt=Buffer.from(hash.split(':')[0],'hex')
 const calculated=await hashPassword(password,salt)
 return timingSafeEqual(Buffer.from(calculated),Buffer.from(hash))&&typeof stored==='string'
}

async function readBody(request:Request){
 const reader=request.body?.getReader()
 if(!reader)return null
 const decoder=new TextDecoder('utf-8',{fatal:true})
 let length=0,body=''
 try{
  while(true){
   const {value,done}=await reader.read()
   if(done)break
   length+=value.byteLength
   if(length>ACCOUNT_PROGRESS_LIMIT){await reader.cancel();return null}
   body+=decoder.decode(value,{stream:true})
  }
  return JSON.parse(body+decoder.decode()) as unknown
 }catch{return null}
}

async function withinLimit(query:Query,secret:string,key:string,limit:number){
 const result=await query(`
  INSERT INTO kidbank_auth_limits (key,attempts,expires_at) VALUES ($1,1,now()+interval '10 minutes')
  ON CONFLICT (key) DO UPDATE SET
   attempts=CASE WHEN kidbank_auth_limits.expires_at<=now() THEN 1 ELSE kidbank_auth_limits.attempts+1 END,
   expires_at=CASE WHEN kidbank_auth_limits.expires_at<=now() THEN EXCLUDED.expires_at ELSE kidbank_auth_limits.expires_at END
  WHERE kidbank_auth_limits.expires_at<=now() OR kidbank_auth_limits.attempts<$2
  RETURNING attempts
 `,[createHmac('sha256',secret).update(key).digest('hex'),limit])
 return result.rows.length>0
}

export function accountHandler(query?:Query,rateSecret?:string){
 return async(request:Request):Promise<Response>=>{
  const enabled=Boolean(query&&rateSecret)
  const url=new URL(request.url)
  const action=url.searchParams.get('action')
  const tokenHash=sessionHash(request)
  try{
   if(request.method==='GET'){
    if(!query||!enabled||!tokenHash)return reply(200,{enabled,account:null})
    const current=await query(`
     SELECT users.id,users.username,users.version,users.progress
     FROM kidbank_users users JOIN kidbank_sessions sessions ON users.id=sessions.user_id
     WHERE sessions.token_hash=$1 AND sessions.expires_at>now()
    `,[tokenHash])
    return reply(200,{enabled,account:current.rows[0]?publicAccount(current.rows[0]):null})
   }
   if(!query||!rateSecret)return fail(503,'unavailable')
   if(!['POST','PUT','DELETE'].includes(request.method))return fail(405,'invalid')
   if(request.headers.get('origin')!==url.origin||request.headers.get('content-type')?.split(';')[0]!=='application/json')return fail(403,'invalid')
   const body=await readBody(request)
   const address=request.headers.get('x-vercel-forwarded-for')??'local'
   if(request.method==='POST'&&(action==='signup'||action==='login')){
    const auth=credentials.safeParse(body)
    if(!auth.success)return fail(400,'invalidCredentials')
    const {username,password}=auth.data
    await query('DELETE FROM kidbank_auth_limits WHERE expires_at<=now()')
    if(!await withinLimit(query,rateSecret,`${action}:client:${address}`,action==='signup'?8:30))return fail(429,'rateLimited')
    let account:Record<string,unknown>
    const token=randomBytes(32).toString('base64url')
    if(action==='signup'){
     const settings=options.safeParse(body)
     if(!settings.success)return fail(400,'invalid')
     const {language,dark,guestProgress}=settings.data
     const fresh=createProfile({nickname:username,language,ageGroup:'not-specified',avatar:'compass',difficulty:'standard'})
     fresh.settings.dark=dark
     const progress=guestProgress??accountProgress(fresh,startTutorial(initialTutorial()))
     const created=await query(`
      WITH account AS (
       INSERT INTO kidbank_users (id,username,password_hash,progress) VALUES ($1,$2,$3,$4)
       ON CONFLICT (username) DO NOTHING RETURNING id,username,version,progress
      ), session AS (
       INSERT INTO kidbank_sessions (token_hash,user_id) SELECT $5,id FROM account
      ) SELECT * FROM account
     `,[randomUUID(),username,await hashPassword(password),JSON.stringify(progress),digest(token)])
     if(!created.rows[0])return fail(409,'usernameTaken')
     account=created.rows[0]
    }else{
     if(!await withinLimit(query,rateSecret,`login:user:${username}`,10))return fail(429,'rateLimited')
     const found=await query('SELECT id,username,password_hash,version,progress FROM kidbank_users WHERE username=$1',[username])
     const user=found.rows[0]
     if(!await passwordMatches(password,user?.password_hash)||!user)return fail(401,'loginFailed')
     await query('INSERT INTO kidbank_sessions (token_hash,user_id) VALUES ($1,$2)',[digest(token),user.id])
     account=user
    }
    await query('DELETE FROM kidbank_sessions WHERE expires_at<=now() OR token_hash=$1',[tokenHash])
    return reply(200,{account:publicAccount(account)},{'Set-Cookie':cookie(request,token,sessionSeconds)})
   }
   if(!tokenHash)return fail(401,'sessionEnded')
   if(request.method==='POST'&&action==='logout'){
    const target=identity.safeParse(body)
    if(!target.success)return fail(400,'invalid')
    const ended=await query('DELETE FROM kidbank_sessions WHERE token_hash=$1 AND user_id=$2 RETURNING token_hash',[tokenHash,target.data.accountId])
    if(!ended.rows.length)return fail(401,'sessionEnded')
    return reply(200,{ok:true},{'Set-Cookie':cookie(request,'',0)})
   }
   if(request.method==='PUT'&&!action){
    const parsed=change.safeParse(body)
    if(!parsed.success)return fail(400,'invalidProgress')
    const {accountId,version,progress}=parsed.data
    const result=await query(`
     WITH session AS (
      SELECT user_id FROM kidbank_sessions WHERE token_hash=$1 AND user_id=$2 AND expires_at>now()
     ), updated AS (
      UPDATE kidbank_users SET progress=$4,version=version+1
      WHERE id=(SELECT user_id FROM session) AND version=$3 RETURNING version
     ) SELECT EXISTS(SELECT 1 FROM session) AS authorized,(SELECT version FROM updated) AS version
    `,[tokenHash,accountId,version,JSON.stringify(progress)])
    const outcome=result.rows[0]
    if(!outcome.authorized)return fail(401,'sessionEnded')
    return typeof outcome.version==='number'?reply(200,{version:outcome.version}):fail(409,'progressConflict')
   }
   if(request.method==='DELETE'&&!action){
    const target=identity.extend({password:passwordRule}).safeParse(body)
    if(!target.success)return fail(400,'invalid')
    const {accountId,password}=target.data
    if(!await withinLimit(query,rateSecret,`delete:client:${address}`,10))return fail(429,'rateLimited')
    const result=await query(`
     SELECT users.password_hash FROM kidbank_users users JOIN kidbank_sessions sessions ON users.id=sessions.user_id
     WHERE sessions.token_hash=$1 AND users.id=$2 AND sessions.expires_at>now()
    `,[tokenHash,accountId])
    if(!result.rows[0])return fail(401,'sessionEnded')
    if(!await passwordMatches(password,result.rows[0].password_hash))return fail(401,'wrongPassword')
    await query(`
     DELETE FROM kidbank_users WHERE id=$1 AND EXISTS(
      SELECT 1 FROM kidbank_sessions WHERE token_hash=$2 AND user_id=$1 AND expires_at>now()
     )
    `,[accountId,tokenHash])
    return reply(200,{ok:true},{'Set-Cookie':cookie(request,'',0)})
   }
   return fail(405,'invalid')
  }catch{
   console.error('KidBank account request failed.')
   return fail(503,'unavailable')
  }
 }
}
