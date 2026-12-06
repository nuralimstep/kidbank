import {useEffect, useRef, useState, type FormEvent} from 'react'
import {type Profile, format} from '../bank'
import {copy} from '../i18n'
import {translate} from '../translations'
import {LanguageProvider} from '../i18n-react'
import {Icon, IconPicker} from '../icons'
import {Brand} from '../components/AppShell'
import {PreferenceControls} from '../components/PreferenceControls'
import {TownImage} from '../components/TownImage'

interface WelcomeProps {
 onStart?: (profile: Profile, dark: boolean) => void
 error?: string
 returning?: boolean
 onReturn?: () => void
 initialLanguage?: Profile['language']
 initialDark?: boolean
 existingBalance?: number
 onPreferences?: (language: Profile['language'], dark: boolean) => void
 showAccountLinks?: boolean
}

export function Welcome({onStart, error, returning, onReturn, initialLanguage = 'en', initialDark = false, existingBalance, onPreferences, showAccountLinks}: WelcomeProps) {
 const [creating, setCreating] = useState(false)
 const [name, setName] = useState('')
 const [age, setAge] = useState<Profile['ageGroup']>('not-specified')
 const [avatar, setAvatar] = useState('compass')
 const [language, setLanguage] = useState<Profile['language']>(initialLanguage)
 const [difficulty, setDifficulty] = useState<Profile['difficulty']>('standard')
 const [dark, setDark] = useState(initialDark)
 const [invalidName, setInvalidName] = useState(false)
 const nameRef = useRef<HTMLInputElement>(null)
 const mainRef = useRef<HTMLElement>(null)
 const w = copy[language].welcome
 const tr = (text: string) => translate(text, language)

 useEffect(() => {
  window.scrollTo({top: 0, behavior: 'instant'})
  if (creating) mainRef.current?.focus({preventScroll: true})
 }, [creating])
 useEffect(() => {
  document.documentElement.lang = language
  document.title = w.title
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1d1d1f' : '#f5f5f7')
 }, [language, dark, w.title])

 function submit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  if (!name.trim()) {
   setInvalidName(true)
   nameRef.current?.focus()
   return
  }
  setInvalidName(false)
  onStart?.({nickname: name, ageGroup: age, avatar, language, difficulty}, dark)
 }

 return <div className="welcome">
  <a className="skip-link" href="#welcome-main">{tr('Skip to main content')}</a>
  <header className="topbar welcome-header">
   <div className="global-bar"><div className="global-bar-inner"><Brand language={language}/></div></div>
   <div className="sub-bar frosted-surface"><div className="sub-bar-inner">
    <span className="crumb">{creating ? w.create : w.safety}</span>
    <PreferenceControls language={language} dark={dark}
     onLanguage={value => {setLanguage(value); onPreferences?.(value, dark)}}
     onDark={value => {setDark(value); onPreferences?.(language, value)}}/>
   </div></div>
  </header>
  {!creating ? <main id="welcome-main" className="welcome-landing" tabIndex={-1}>
   <section className="welcome-grid">
    <div className="welcome-copy">
     <h1>{w.title}</h1>
     <p className="welcome-lead">{w.lead}</p>
     <p>{w.intro}</p>
     <div className="welcome-buttons">
      <button className="button dark" onClick={() => returning ? onReturn?.() : setCreating(true)}>{returning ? copy[language].nav.dashboard : w.start} <Icon name="forward"/></button>
      <button className="button outline" type="button" onClick={() => {
       const section = document.getElementById('how')
       section?.focus({preventScroll: true})
       section?.scrollIntoView()
      }}>{w.how} <Icon name="arrowDown"/></button>
     </div>
     {showAccountLinks&&<div className="account-links welcome-account-links">
      <a className="button dark" href="#signup">{tr('Sign up')}</a>
      <a className="button outline" href="#login">{tr('Log in')}</a>
     </div>}
     <p className="safety-strip"><Icon name="shield"/> {w.tagline}</p>
    </div>
    <figure className="welcome-art">
     <TownImage sizes="(min-width: 1440px) 1440px, 100vw"/>
     <figcaption><small>{tr('VIRTUAL COINS')}</small><strong>{format(returning ? existingBalance ?? 0 : 10000,language)}</strong></figcaption>
    </figure>
   </section>
   <section id="how" className="how dark-tile" tabIndex={-1}>
    <div><h2>{w.explore}</h2><p>{w.exploreHelp}</p></div>
    <div><h2>{w.practice}</h2><p>{w.practiceHelp}</p></div>
    <div><h2>{w.grow}</h2><p>{w.growHelp}</p></div>
   </section>
  </main> : <main id="welcome-main" className="onboarding" tabIndex={-1} ref={mainRef}>
   <h1>{w.create}</h1>
   <p>{w.required}</p>
   <form onSubmit={submit}>
    <label>{w.nickname}<input ref={nameRef} name="nickname" autoComplete="off" spellCheck={false} value={name} maxLength={20}
     aria-invalid={invalidName} aria-describedby={invalidName ? 'nickname-error' : undefined}
     onChange={e => {setName(e.target.value); setInvalidName(false)}} placeholder={`${w.nicknamePlaceholder}…`}/></label>
    {invalidName && <span id="nickname-error" className="field-error" role="alert">{w.nicknameError}</span>}
    <fieldset><legend>{w.age}</legend><p className="muted">{w.ageHelp}</p>
     <div className="choice-row">{(['not-specified', '5–8', '9–12', '13–16'] as const).map(value => <button type="button" aria-pressed={age === value} className={age === value ? 'selected' : ''} onClick={() => setAge(value)} key={value}>{value === 'not-specified' ? w.noAge : `${value} ${w.years}`}</button>)}</div>
    </fieldset>
    <LanguageProvider language={language}><IconPicker kind="avatar" value={avatar} onChange={setAvatar}/></LanguageProvider>
    <label>{w.pace}<select name="learning-pace" autoComplete="off" value={difficulty} onChange={e => setDifficulty(e.target.value === 'gentle' ? 'gentle' : 'standard')}><option value="standard">{w.standard}</option><option value="gentle">{w.gentle}</option></select></label>
    {error && <div className="error" role="alert">{tr(error)}</div>}
    <div className="onboard-bottom">
     <button type="button" className="button outline" onClick={() => setCreating(false)}>{w.back}</button>
     <button type="submit" className="button dark">{w.enter} <Icon name="forward"/></button>
    </div>
    <p className="privacy-preview">{w.storage} {w.starting}</p>
   </form>
  </main>}
 </div>
}
