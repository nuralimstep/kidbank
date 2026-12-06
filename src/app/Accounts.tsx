import {useCallback,useEffect,useRef,useState} from 'react'
import {App} from './App'
import {Auth} from '../pages/Auth'
import {loadState,type State,type Profile} from '../bank'
import {loadTutorial,type TutorialProgress} from '../tutorial'
import {accountProgress,progressRule,type Account,type AccountProgress} from '../account-progress'
import {accountError,authenticate,checkAccount,deleteAccount,endSession,saveProgress,type AccountError} from '../account-client'
import {translate} from '../translations'

function AccountApp({account,onEnd}:{account:Account;onEnd:()=>void}){
 const version=useRef(account.version)
 const latest=useRef<AccountProgress>(account.progress)
 const saved=useRef(JSON.stringify(account.progress))
 const running=useRef<Promise<boolean>|null>(null)
 const [status,setStatus]=useState<'saved'|'saving'|'error'>('saved')
 const [syncError,setSyncError]=useState<AccountError|null>(null)
 const [leaving,setLeaving]=useState(false)

 const flush=useCallback(()=>{
  if(running.current)return running.current
  const task=(async()=>{
   let snapshot=JSON.stringify(latest.current)
   if(snapshot===saved.current)return true
   setStatus('saving')
   setSyncError(null)
   try{
    while(snapshot!==saved.current){
     const next=await saveProgress(account.id,version.current,latest.current)
     version.current=next.version
     saved.current=snapshot
     snapshot=JSON.stringify(latest.current)
    }
    setStatus('saved')
    return true
   }catch(error){
    setStatus('error')
    setSyncError(accountError(error))
    return false
   }
  })()
  running.current=task
  void task.finally(()=>{running.current=null})
  return task
 },[account.id])

 const persist=useCallback((state:State,tutorial:TutorialProgress)=>{
  const progress=accountProgress(state,tutorial)
  if(!progress||JSON.stringify(progress)===JSON.stringify(latest.current))return
  latest.current=progress
  void flush()
 },[flush])

 useEffect(()=>{
  const warn=(event:BeforeUnloadEvent)=>{if(JSON.stringify(latest.current)!==saved.current){event.preventDefault();event.returnValue=''}}
  window.addEventListener('beforeunload',warn)
  return()=>window.removeEventListener('beforeunload',warn)
 },[])

 const signOut=async()=>{
  if(leaving)return
  setLeaving(true)
  if(!await flush()&&!window.confirm(translate('Your latest changes could not be saved. Log out anyway?',latest.current.state.profile.language))){
   setLeaving(false)
   return
  }
  try{await endSession(account.id);onEnd()}
  catch(error){
   const failure=accountError(error)
   if(failure.code==='sessionEnded'){onEnd();return}
   setSyncError(failure)
   setStatus('error')
   setLeaving(false)
  }
 }

 return <App account={{id:account.id,username:account.username,progress:account.progress,persist,status,syncError,leaving,
  signOut,retry:()=>{if(syncError?.code==='progressConflict')window.location.reload();else if(syncError?.code==='sessionEnded')void signOut();else void flush()},
  remove:async password=>{await deleteAccount(account.id,password);onEnd()},
 }}/>
}

type Session=Awaited<ReturnType<typeof checkAccount>>
type Entry='signup'|'login'|null
const currentEntry=():Entry=>location.hash==='#signup'?'signup':location.hash==='#login'?'login':null

export function Accounts(){
 const [session,setSession]=useState<Session|null>(null)
 const [entry,setEntry]=useState<Entry>(currentEntry)
 const [language,setLanguage]=useState<Profile['language']>(()=>{
  const saved=localStorage.getItem('kidbank-language-preference')
  return loadState().profile?.language||(saved==='ru'||saved==='kk'||saved==='en'?saved:'kk')
 })
 const [dark,setDark]=useState(()=>loadState().settings.dark)
 const [startupError,setStartupError]=useState(false)
 const retry=useCallback(()=>{
  setStartupError(false)
  void checkAccount().then(setSession,()=>setStartupError(true))
 },[])
 useEffect(retry,[retry])
 useEffect(()=>{localStorage.setItem('kidbank-language-preference',language)},[language])
 useEffect(()=>{
  const change=()=>setEntry(currentEntry())
  window.addEventListener('hashchange',change)
  return()=>window.removeEventListener('hashchange',change)
 },[])
 const clearRoute=(hash:string)=>{history.replaceState(null,'',hash);setEntry(null)}

 if(!session){
  const tr=(text:string)=>translate(text,language)
  return <main className="onboarding">
   <h1>{tr('kidbank')}</h1>
   {startupError?<><p role="alert">{tr('Could not check your session. Please try again.')}</p><div className="account-links">
    <button className="button dark" onClick={retry}>{tr('Retry')}</button>
    <button className="button outline" onClick={()=>{clearRoute('#');setSession({enabled:false,account:null})}}>{tr('Back to the local demo')}</button>
   </div></>:<p role="status">{tr('Loading…')}</p>}
  </main>
 }
 if(session.account)return <AccountApp key={session.account.id} account={session.account} onEnd={()=>{
  clearRoute('#login')
  setSession({...session,account:null})
  setEntry('login')
 }}/>
 if(entry)return <Auth key={entry} mode={entry} language={language} dark={dark} enabled={session.enabled} hasGuest={Boolean(loadState().profile)}
  onLanguage={setLanguage} onDark={setDark} onSubmit={async(username,password,importGuest)=>{
   const guest=importGuest?accountProgress(loadState(),loadTutorial()):null
   const progress=guest?progressRule.parse(guest):undefined
   const result=await authenticate(entry,{username,password,language,dark,guestProgress:progress})
   clearRoute('#dashboard')
   setSession({...session,account:result.account})
  }}/>
 return <App accountsEnabled={session.enabled} initialLanguage={language} initialDark={dark} onPreferences={(nextLanguage,nextDark)=>{setLanguage(nextLanguage);setDark(nextDark)}}/>
}
