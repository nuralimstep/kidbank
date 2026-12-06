import {useEffect,useRef,useState,type FormEvent} from 'react'
import type {Profile} from '../bank'
import {passwordRule,usernameRule} from '../account-progress'
import {accountError,AccountError} from '../account-client'
import {translate} from '../translations'
import {Brand} from '../components/AppShell'
import {PreferenceControls} from '../components/PreferenceControls'

interface AuthProps{
 mode:'login'|'signup'
 language:Profile['language']
 dark:boolean
 enabled:boolean
 hasGuest:boolean
 onLanguage:(language:Profile['language'])=>void
 onDark:(dark:boolean)=>void
 onSubmit:(username:string,password:string,importGuest:boolean)=>Promise<void>
}

export function Auth({mode,language,dark,enabled,hasGuest,onLanguage,onDark,onSubmit}:AuthProps){
 const tr=(text:string)=>translate(text,language)
 const signup=mode==='signup'
 const [username,setUsername]=useState('')
 const [password,setPassword]=useState('')
 const [importGuest,setImportGuest]=useState(false)
 const [pending,setPending]=useState(false)
 const [error,setError]=useState<AccountError|null>(null)
 const main=useRef<HTMLElement>(null)
 const title=signup?tr('Sign up'):tr('Log in')
 useEffect(()=>{
  window.scrollTo(0,0)
  main.current?.focus()
 },[mode])
 useEffect(()=>{
  document.title=title
  document.documentElement.lang=language
  document.documentElement.dataset.theme=dark?'dark':'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',dark?'#1d1d1f':'#f5f5f7')
 },[title,language,dark])

 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault()
  if(pending||!enabled)return
  const name=usernameRule.safeParse(username)
  if(!name.success||!passwordRule.safeParse(password).success){setError(new AccountError('invalidCredentials'));return}
  setPending(true)
  setError(null)
  try{await onSubmit(name.data,password,importGuest)}
  catch(error){setError(accountError(error));setPending(false)}
 }

 return <div className="welcome">
  <a className="skip-link" href="#account-main" onClick={event=>{event.preventDefault();main.current?.focus()}}>{tr('Skip to main content')}</a>
  <header className="topbar welcome-header">
   <div className="global-bar"><div className="global-bar-inner"><Brand language={language} href="#"/></div></div>
   <div className="sub-bar frosted-surface"><div className="sub-bar-inner"><span className="crumb">{title}</span>
    <PreferenceControls language={language} dark={dark} onLanguage={onLanguage} onDark={onDark}/>
   </div></div>
  </header>
  <main id="account-main" className="onboarding" tabIndex={-1} ref={main}>
   <h1>{title}</h1>
   <p>{signup?tr('Save your learning progress with a made-up username. No email or real name is needed.'):tr('Log in to continue where you left off.')}</p>
   {!enabled?<p className="error" role="alert">{tr('Accounts are unavailable right now. Try again later or use the local demo.')}</p>:<form onSubmit={submit}>
    <label>{tr('Username')}<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required maxLength={20}
     value={username} onChange={event=>{setUsername(event.target.value);setError(null)}} aria-describedby={signup?'username-hint':undefined}/></label>
    {signup&&<p id="username-hint" className="field-hint">{tr('Use 3–20 letters, numbers, underscores or hyphens.')}</p>}
    <label>{tr('Password')}<input type="password" name="password" autoComplete={signup?'new-password':'current-password'} required minLength={signup?15:undefined} maxLength={128}
     value={password} onChange={event=>{setPassword(event.target.value);setError(null)}} aria-describedby={signup?'password-hint':undefined}/></label>
    {signup&&<p id="password-hint" className="field-hint">{tr('Use at least 15 characters and a password you don’t use elsewhere. There is no password reset by email.')}</p>}
    {signup&&hasGuest&&<label className="account-import"><input type="checkbox" checked={importGuest} onChange={event=>setImportGuest(event.target.checked)}/>{tr('Copy my guest progress from this browser (not my private notes).')}</label>}
    {error&&<p className="error" role="alert">{tr(error.message)}</p>}
    <div className="onboard-bottom"><button type="submit" className="button dark" disabled={pending}>{pending?tr('Please wait…'):title}</button></div>
   </form>}
   <div className="account-links">
    <a href={signup?'#login':'#signup'}>{signup?tr('Already have an account? Log in'):tr('New here? Sign up')}</a>
    <a href="#">{tr('Back to the local demo')}</a>
   </div>
  </main>
 </div>
}
