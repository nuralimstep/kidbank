import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'
import {afterAll,beforeAll,describe,expect,it} from 'vitest'
import {accountHandler} from './account-handler'
import {accountProgress,accountRule,progressRule} from '../src/account-progress'
import {createProfile} from '../src/bank'
import {initialTutorial} from '../src/tutorial'

const origin='https://kidbank.example'
const password='a long test-only password'
const database=new PGlite()
const handle=accountHandler((sql,parameters)=>database.query(sql,parameters),'test-only-rate-secret')
const call=(method:string,action?:string,body?:unknown,cookie?:string,requestOrigin=origin)=>handle(new Request(`${origin}/api/account${action?`?action=${action}`:''}`,{
 method,
 headers:{'Content-Type':'application/json',Origin:requestOrigin,...(cookie?{Cookie:cookie}:{})},
 body:body?JSON.stringify(body):undefined,
}))
const signup=(username:string)=>call('POST','signup',{username,password,language:'en',dark:false})

beforeAll(async()=>{await database.exec(await readFile(new URL('./accounts.sql',import.meta.url),'utf8'))})
afterAll(async()=>{await database.close()})

describe('account API',()=>{
 it('stores progress across sessions, isolates accounts, and deletes all sessions with an account',async()=>{
  const created=await signup('Moon_Explorer')
  expect(created.status).toBe(200)
  const cookie=created.headers.get('set-cookie')||''
  expect(cookie).toMatch(/^__Host-kidbank-session=.+; Path=\/; HttpOnly; SameSite=Lax; Max-Age=\d+; Secure$/)
  expect(created.headers.get('cache-control')).toBe('no-store')
  const response=await created.json()
  const first=accountRule.parse(response.account)
  expect(first.username).toBe('moon_explorer')
  expect(first.progress.state.available).toBe(10000)
  expect(JSON.stringify(response)).not.toContain('password_hash')
  expect((await signup('moon_explorer')).status).toBe(409)
  const firstSession=cookie.split(';')[0]
  const {rows}=await database.query('SELECT password_hash FROM kidbank_users WHERE id=$1',[first.id])
  expect(rows[0]).not.toEqual({password_hash:password})

  const otherResponse=await signup('Another_Explorer')
  const other=accountRule.parse((await otherResponse.json()).account)
  const otherSession=(otherResponse.headers.get('set-cookie')||'').split(';')[0]
  const progress={...first.progress,state:{...first.progress.state,profile:{...first.progress.state.profile,nickname:'Comet'},lessonAnswers:{money:2}}}
  const update={accountId:first.id,version:first.version,progress}
  expect((await call('PUT',undefined,update)).status).toBe(401)
  expect((await call('PUT',undefined,update,otherSession)).status).toBe(401)
  expect((await call('PUT',undefined,update,firstSession,'https://other.example')).status).toBe(403)
  expect(await (await call('PUT',undefined,update,firstSession)).json()).toEqual({version:1})
  expect((await call('PUT',undefined,update,firstSession)).status).toBe(409)
  const otherReload=accountRule.parse((await (await call('GET',undefined,undefined,otherSession)).json()).account)
  expect(otherReload).toEqual(other)

  expect((await call('POST','logout',{accountId:first.id},firstSession)).status).toBe(200)
  expect((await (await call('GET',undefined,undefined,firstSession)).json()).account).toBeNull()
  expect((await call('POST','login',{username:first.username,password:'this is the wrong password'})).status).toBe(401)
  const login=await call('POST','login',{username:first.username,password})
  expect(login.status).toBe(200)
  const loginCookie=(login.headers.get('set-cookie')||'').split(';')[0]
  const restored=accountRule.parse((await login.json()).account)
  expect(restored.progress).toEqual(progress)
  expect((await call('DELETE',undefined,{accountId:first.id,password:'this is the wrong password'},loginCookie)).status).toBe(401)
  expect((await call('DELETE',undefined,{accountId:first.id,password},loginCookie)).status).toBe(200)
  expect((await (await call('GET',undefined,undefined,loginCookie)).json()).account).toBeNull()
  expect((await call('POST','login',{username:first.username,password})).status).toBe(401)
 },15000)

 it('excludes notes, age group and active minutes from account progress',()=>{
  const state=createProfile({nickname:'Comet',language:'en',avatar:'compass',ageGroup:'11–14',difficulty:'standard'})
  state.feedback=['This must stay local']
  state.activeMinutes=31
  const progress=progressRule.parse(accountProgress(state,initialTutorial()))
  expect(progress.state).not.toHaveProperty('feedback')
  expect(progress.state).not.toHaveProperty('activeMinutes')
  expect(progress.state.profile).not.toHaveProperty('ageGroup')
 })

 it('rate-limits authentication and reports missing storage without accepting credentials',async()=>{
  const blockedAddress='192.0.2.8'
  await database.query("INSERT INTO kidbank_auth_limits (key,attempts,expires_at) VALUES ($1,30,now()+interval '10 minutes')",[
   (await import('node:crypto')).createHmac('sha256','test-only-rate-secret').update(`login:client:${blockedAddress}`).digest('hex'),
  ])
  const request=new Request(`${origin}/api/account?action=login`,{
   method:'POST',headers:{'Content-Type':'application/json',Origin:origin,'x-vercel-forwarded-for':blockedAddress},
   body:JSON.stringify({username:'missing_user',password}),
  })
  expect((await handle(request)).status).toBe(429)
  const disabled=accountHandler()
  expect(await (await disabled(new Request(`${origin}/api/account`))).json()).toEqual({enabled:false,account:null})
 })
})
