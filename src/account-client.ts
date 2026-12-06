import {z} from 'zod'
import {accountRule,type AccountProgress} from './account-progress'

export const accountErrors={
 invalid:'Something went wrong. Please try again.',
 invalidCredentials:'Use a valid username and a password with at least 15 characters.',
 usernameTaken:'That username is already taken. Try a different one.',
 loginFailed:'The username or password is incorrect.',
 rateLimited:'Too many attempts. Wait a few minutes before trying again.',
 unavailable:'Accounts are unavailable right now. Try again later or use the local demo.',
 sessionEnded:'Your session ended. Sign in again to save more progress.',
 progressConflict:'Progress changed on another device. Reload to see the saved version.',
 invalidProgress:'This progress could not be saved.',
 wrongPassword:'That password is incorrect.',
} as const

export class AccountError extends Error{
 constructor(readonly code:keyof typeof accountErrors){super(accountErrors[code])}
}

export function accountError(error:unknown):AccountError{
 return error instanceof AccountError?error:new AccountError('unavailable')
}

const sessionRule=z.object({enabled:z.boolean(),account:accountRule.nullable()})
const signedInRule=z.object({account:accountRule})
const successRule=z.object({ok:z.literal(true)})
const versionRule=z.object({version:z.number().int().nonnegative()})
const errorRule=z.object({error:z.string()})
const api='/api/account'

async function request<Output>(rule:z.ZodType<Output>,path:string=api,method='GET',body?:unknown):Promise<Output>{
 try{
  const response=await fetch(path,{method,credentials:'same-origin',cache:'no-store',
   headers:body?{'Content-Type':'application/json'}:undefined,
   body:body?JSON.stringify(body):undefined,
  })
  if(method==='GET'&&path===api&&(response.status===404||(response.ok&&!response.headers.get('content-type')?.includes('json')))){
   return rule.parse({enabled:false,account:null})
  }
  const payload:unknown=await response.json()
  if(!response.ok){
   const result=errorRule.safeParse(payload)
   const code=result.success?result.data.error:'unavailable'
   throw new AccountError(Object.prototype.hasOwnProperty.call(accountErrors,code)?code as keyof typeof accountErrors:'unavailable')
  }
  return rule.parse(payload)
 }catch(error){throw accountError(error)}
}

export const checkAccount=()=>request(sessionRule)
export const authenticate=(mode:'signup'|'login',body:unknown)=>request(signedInRule,`${api}?action=${mode}`,'POST',body)
export const saveProgress=(accountId:string,version:number,progress:AccountProgress)=>request(versionRule,api,'PUT',{accountId,version,progress})
export const endSession=(accountId:string)=>request(successRule,`${api}?action=logout`,'POST',{accountId})
export const deleteAccount=(accountId:string,password:string)=>request(successRule,api,'DELETE',{accountId,password})

const notesKey=(accountId:string)=>`kidbank-private-notes-v1:${accountId}`
const notesRule=z.array(z.string().max(500))
export function localNotes(accountId:string):string[]{
 try{return notesRule.parse(JSON.parse(localStorage.getItem(notesKey(accountId))||'[]'))}
 catch{return []}
}
export function saveLocalNotes(accountId:string,notes:string[]){
 try{if(notes.length)localStorage.setItem(notesKey(accountId),JSON.stringify(notes));else localStorage.removeItem(notesKey(accountId))}
 catch{return}
}
