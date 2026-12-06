import {useState,type FormEvent,type ReactNode} from 'react'
import {accountError} from '../account-client'
import {useTranslate} from '../i18n-react'
import {Confirm,Info,Title} from '../components/ui'

interface PrivacyProps{
 setModal:(content:ReactNode)=>void
 onReset:()=>void
 onDeleteGuest:()=>void
 onDeleteAccount?:(password:string)=>Promise<void>
}

function DeleteAccount({onCancel,onConfirm}:{onCancel:()=>void;onConfirm:(password:string)=>Promise<void>}){
 const tr=useTranslate()
 const [password,setPassword]=useState('')
 const [error,setError]=useState('')
 const [pending,setPending]=useState(false)
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault()
  if(pending)return
  setPending(true)
  setError('')
  try{await onConfirm(password)}
  catch(error){setError(accountError(error).message);setPending(false)}
 }
 return <form onSubmit={submit}>
  <h2>{tr('Delete your account?')}</h2>
  <p>{tr('Your login and all synced progress will be permanently deleted. Enter your password to confirm.')}</p>
  <label>{tr('Password')}<input name="confirm-password" type="password" autoComplete="current-password" value={password} onChange={event=>setPassword(event.target.value)} required maxLength={128}/></label>
  {error&&<p className="error" role="alert">{tr(error)}</p>}
  <div className="modal-actions equal-actions">
   <button className="button outline" type="button" autoFocus onClick={onCancel}>{tr('Keep my data')}</button>
   <button className="button outline" type="submit" disabled={pending}>{tr('Delete account')}</button>
  </div>
 </form>
}

export function Privacy({setModal,onReset,onDeleteGuest,onDeleteAccount}:PrivacyProps){
 const tr=useTranslate()
 const close=()=>setModal(null)
 return <>
  <Title title={tr('Your privacy matters')} sub={onDeleteAccount?tr('See what your account saves and what stays in this browser.'):tr('A clear view of what this local demo remembers.')}/>
  <div className="cards two">
   <Info title={tr('What is stored?')} icon="data">{onDeleteAccount?tr('We save your username, a password hash, nickname, preferences and virtual learning progress. Private notes stay in this browser.'):tr('Your nickname, optional age group, avatar, preferences, virtual balances, transactions, goals, lesson progress, badges, private notes, and active session minutes.')}</Info>
   <Info title={tr('Why and where?')} icon="home">{onDeleteAccount?tr('Your account saves progress across devices. Keep real information out of nicknames and goal names.'):tr('These details make the demo work after a reload. They stay in this browser’s local storage. No account or server is used.')}</Info>
   <Info title={tr('What is never collected?')} icon="shield">{tr('We do not ask for a real name, address, phone number, payment details, location, camera, or microphone. There are no ads or trackers. Use a made-up nickname.')}</Info>
   <Info title={tr('Your control')} icon="settings">{onDeleteAccount?tr('You can reset your learning progress or permanently delete your account. Log out on shared devices.'):tr('You can reset or delete this demo at any time. Closing the browser does not erase local progress automatically.')}</Info>
  </div>
  <section className="panel danger-panel">
   <h2>{onDeleteAccount?tr('Manage account data'):tr('Delete your demo data')}</h2>
   <p>{onDeleteAccount?tr('Reset keeps your username, nickname, preferences and private notes. Deleting the account removes synced progress and this browser’s private notes.'):tr('Reset clears coins, goals, history, and lessons while keeping your nickname, preferences, and private notes. Delete removes all KidBank data from this browser.')}</p>
   <button className="button outline" onClick={()=>setModal(<Confirm title={tr('Reset this demo?')} text={tr('Keep your nickname, preferences, and private notes. Clear goals, purchases, and progress, and start again with 10,000 KC.')} action={tr('Reset demo')} onCancel={close} onConfirm={onReset}/>)}>{onDeleteAccount?tr('Reset progress'):tr('Reset demo account')}</button>{' '}
   {onDeleteAccount?<button className="button outline" onClick={()=>setModal(<DeleteAccount onCancel={close} onConfirm={onDeleteAccount}/>)}>{tr('Delete account')}</button>:<button className="button danger" onClick={()=>setModal(<Confirm title={tr('Delete local demo data?')} text={tr('Remove your profile, preferences, private notes, coins, and progress from this browser. This cannot be undone.')} action={tr('Delete data')} onCancel={close} onConfirm={onDeleteGuest}/>)}>{tr('Delete local data')}</button>}
  </section>
 </>
}
