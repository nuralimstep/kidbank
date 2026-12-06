import {useState,type Dispatch,type FormEvent,type ReactNode,type SetStateAction} from 'react'
import {nicknameValue,type State,type Profile} from '../bank'
import {copy} from '../i18n'
import {useTranslate} from '../i18n-react'
import {Icon,IconPicker} from '../icons'
import {nav} from '../app/navigation'
import {Title,Toggle} from '../components/ui'
interface SettingsProps{
 s:State
 setS:Dispatch<SetStateAction<State>>
 onSettings:(part:Partial<State['settings']>)=>void
 accountPanel?:ReactNode
 showAccountLinks?:boolean
}

export function Settings({s,setS,onSettings,accountPanel,showAccountLinks}:SettingsProps){
 const tr=useTranslate()
 const [nickname,setNickname]=useState(s.profile?.nickname||'')
 const [nicknameStatus,setNicknameStatus]=useState<'saved'|'invalid'|null>(null)
 if(!s.profile)return null
 const ui=copy[s.profile.language]
 function updateProfile(part:Partial<Profile>){
  setS(value=>value.profile?{...value,profile:{...value.profile,...part}}:value)
 }
 function rename(event:FormEvent<HTMLFormElement>){
  event.preventDefault()
  try{
   const name=nicknameValue(nickname)
   updateProfile({nickname:name})
   setNickname(name)
   setNicknameStatus('saved')
  }catch{setNicknameStatus('invalid')}
 }
 return <>
  <Title title={tr('Settings')} sub={tr('Make KidBank comfortable for you.')}/>
  <div className="settings-grid">
   <section className="settings-panel panel">
    <h2>{tr('Your profile')}</h2>
    <form className="nickname-form" onSubmit={rename}>
     <label>{tr('Nickname')}<input name="nickname" autoComplete="off" spellCheck={false} maxLength={20} value={nickname}
      onChange={event=>{setNickname(event.target.value);setNicknameStatus(null)}} aria-describedby="nickname-help" aria-invalid={nicknameStatus==='invalid'}/></label>
     <p id="nickname-help" className="field-hint">{tr('Use a made-up nickname. Changing it does not change how you log in.')}</p>
     <button className="button outline" disabled={nickname.trim()===s.profile.nickname}>{tr('Save nickname')}</button>
     {nicknameStatus==='saved'&&<p className="field-hint" role="status">{tr('Nickname updated.')}</p>}
     {nicknameStatus==='invalid'&&<p className="field-error" role="alert">{tr('Choose a nickname to continue.')}</p>}
    </form>
    {!accountPanel&&<label>{tr('Age group (optional) ')}<select name="settings-age-group" autoComplete="off" value={s.profile.ageGroup==='8–10'?'9–12':s.profile.ageGroup==='11–14'?'13–16':s.profile.ageGroup} onChange={event=>updateProfile({ageGroup:event.target.value as Profile['ageGroup']})}><option value="not-specified">{tr('Prefer not to say')}</option><option value="5–8">{tr('5–8 years')}</option><option value="9–12">{tr('9–12 years')}</option><option value="13–16">{tr('13–16 years')}</option></select></label>}
    <IconPicker kind="avatar" value={s.profile.avatar} onChange={avatar=>updateProfile({avatar})}/>
    <label>{tr('Learning pace ')}<select name="settings-learning-pace" autoComplete="off" value={s.profile.difficulty} onChange={event=>updateProfile({difficulty:event.target.value==='gentle'?'gentle':'standard'})}><option value="standard">{tr('Standard')}</option><option value="gentle">{tr('Gentle')}</option></select></label>
   </section>
   <section className="settings-panel panel">
    <h2>{tr('Accessibility')}</h2>
    <label>{tr('Text size ')}<input name="text-size" autoComplete="off" type="range" min="90" max="200" step="5" value={s.settings.textSize} onChange={event=>onSettings({textSize:Number(event.target.value)})}/><span>{s.settings.textSize}%</span></label>
    <Toggle label={tr('Reduce motion')} value={s.settings.reducedMotion} onChange={reducedMotion=>onSettings({reducedMotion})}/>
    <Toggle label={tr('Hide achievements')} value={s.settings.hideAchievements} onChange={hideAchievements=>onSettings({hideAchievements})}/>
    <Toggle label={tr('Break reminders')} value={s.settings.breakReminders} onChange={breakReminders=>onSettings({breakReminders})}/>
   </section>
   {(accountPanel||showAccountLinks)&&<section className="panel settings-navigation">
    <h2>{tr('Account')}</h2>
    {accountPanel??<><p>{tr('You’re using the local demo. Sign up or log in to save progress across devices.')}</p><div className="account-links"><a className="button dark" href="#signup">{tr('Sign up')}</a><a className="button outline" href="#login">{tr('Log in')}</a></div></>}
   </section>}
   <section className="panel settings-navigation"><h2>{tr('Explore all pages')}</h2><div className="more-links">{nav.map(([id,label])=><a key={id} href={`#${id}`}>{ui.nav[id]||tr(label)} <Icon name="forward"/></a>)}</div></section>
  </div>
 </>
}
