import {History} from '../pages/History'
import {Savings} from '../pages/Savings'
import {Market} from '../pages/Market'
import {Academy} from '../pages/Academy'
import {Budget} from '../pages/Budget'
import {Games} from '../pages/Games'
import {Feedback} from '../pages/Feedback'
import {Privacy} from '../pages/Privacy'
import React,{useEffect,useRef,useState} from 'react'
import {State,initialState,loadState,saveState,deleteState,createProfile,total,format,type Profile} from '../bank'
import {restoreState,type AccountProgress} from '../account-progress'
import {localNotes,saveLocalNotes,type AccountError} from '../account-client'
import {lessons,products,cityPlaces} from '../content'
import {copy} from '../i18n'
import {translate} from '../translations'
import {LanguageProvider} from '../i18n-react'
import {initialTutorial,loadTutorial,saveTutorial,deleteTutorial,startTutorial,exitTutorial,evaluateTutorial,tutorialPage,TUTORIAL_LENGTH,TutorialEvent,TutorialProgress,TutorialResult,TutorialPage} from '../tutorial'
import {tutorialCopy} from '../tutorial-copy'
import {TutorialPanel,LearningPath} from '../tutorial-ui'
import {Icon,goalIcon,IconName} from '../icons'
import {nav,pageTitle,type Page} from '../app/navigation'
import {AppHeader} from '../components/AppShell'
import {Modal,Title,Info,Stat} from '../components/ui'
import {Welcome} from '../pages/Welcome'
import {Settings} from '../pages/Settings'
import {TownImage} from '../components/TownImage'
import {StatusDock} from '../components/StatusDock'

interface AppProps{
 accountsEnabled?:boolean
 initialLanguage?:Profile['language']
 initialDark?:boolean
 onPreferences?:(language:Profile['language'],dark:boolean)=>void
 account?:{
  id:string
  username:string
  progress:AccountProgress
  persist:(state:State,tutorial:TutorialProgress)=>void
  status:'saved'|'saving'|'error'
  syncError:AccountError|null
  leaving:boolean
  signOut:()=>void
  retry:()=>void
  remove:(password:string)=>Promise<void>
 }
}

export function App({account,accountsEnabled,initialLanguage,initialDark,onPreferences}:AppProps){
 const[s,setS]=useState<State>(()=>account?restoreState(account.progress.state,localNotes(account.id)):loadState()),[page,setPage]=useState<Page>(()=>{const p=location.hash.slice(1);return nav.some(([id])=>id===p)?p as Page:'dashboard'}),[notice,setNotice]=useState(''),[error,setError]=useState(''),[modal,setModal]=useState<React.ReactNode>(null),[paused,setPaused]=useState(false),[breakDismissed,setBreakDismissed]=useState(false),[canGoBack,setCanGoBack]=useState(false),[showIntro,setShowIntro]=useState(false),[tutorial,setTutorial]=useState<TutorialProgress>(()=>account?.progress.tutorial??loadTutorial()),[tutorialFeedback,setTutorialFeedback]=useState<TutorialResult['reason']|null>(null),[tutorialHint,setTutorialHint]=useState(false),[tutorialSuccess,setTutorialSuccess]=useState(false)
 const ui=copy[s.profile?.language||'en'],t=ui.home,tr=(text:string)=>translate(text,s.profile?.language||'en')
 const pageRef=useRef(page),navigationHistory=useRef<Page[]>([]),tutorialReady=useRef(false)
 const hasProfile=Boolean(s.profile)
 useEffect(()=>{
  window.scrollTo({top:0,behavior:'instant'})
  document.getElementById('main-content')?.focus({preventScroll:true})
 },[page,hasProfile,showIntro])
 const persist=account?.persist,accountId=account?.id
 useEffect(()=>{
  if(persist){persist(s,tutorial);return}
  try{if(s.profile){saveState(s);saveTutorial(tutorial)}else{deleteState();deleteTutorial()}}
  catch{return}
 },[s,tutorial,persist])
 useEffect(()=>{if(accountId)saveLocalNotes(accountId,s.feedback)},[accountId,s.feedback])
 useEffect(()=>{if(s.profile&&!accountId)onPreferences?.(s.profile.language,s.settings.dark)},[s.profile?.language,s.settings.dark,accountId])
 useEffect(()=>{if(s.profile)document.documentElement.lang=s.profile.language},[s.profile?.language])
 useEffect(()=>{if(s.profile)document.title=`${tr('kidbank')} · ${ui.nav[page]||tr(pageTitle[page])}`},[page,s.profile?.language])
 useEffect(()=>{if(s.profile){document.documentElement.dataset.theme=s.settings.dark?'dark':'light';document.querySelector('meta[name="theme-color"]')?.setAttribute('content',s.settings.dark?'#1d1d1f':'#f5f5f7')}document.documentElement.style.fontSize=`${s.settings.textSize}%`;document.documentElement.classList.toggle('reduce-motion',s.settings.reducedMotion);return()=>{document.documentElement.style.removeProperty('font-size');document.documentElement.classList.remove('reduce-motion')}},[s.settings,hasProfile])
 useEffect(()=>{const id=window.setInterval(()=>setS(prev=>prev.profile&&!paused&&document.visibilityState==='visible'?{...prev,activeMinutes:prev.activeMinutes+1}:prev),60000);return()=>clearInterval(id)},[paused])
 useEffect(()=>{const handler=()=>{const p=location.hash.slice(1);if(nav.some(([id])=>id===p)){const next=p as Page;if(next!==pageRef.current){if(navigationHistory.current[navigationHistory.current.length-1]===next)navigationHistory.current.pop();else navigationHistory.current.push(pageRef.current);pageRef.current=next;setCanGoBack(navigationHistory.current.length>0);setPage(next);setNotice('');setError('');setModal(null)}}};window.addEventListener('hashchange',handler);return()=>window.removeEventListener('hashchange',handler)},[])
 const go=(p:Page)=>{if(p!==pageRef.current){navigationHistory.current.push(pageRef.current);pageRef.current=p;setCanGoBack(true)}location.hash=p;setPage(p);setNotice('');setError('');setModal(null)}
 const goBack=()=>{if(canGoBack)window.history.back();else setShowIntro(true)}
 const apply=(fn:(v:State)=>State,success:string):State|null=>{try{const next=fn(s);setS(next);setError('');setNotice(success);setModal(null);return next}catch(e){setError((e as Error).message);return null}}
 const reset=()=>{setTutorial(initialTutorial());setS(initialState());setPaused(false);setBreakDismissed(false);setShowIntro(false);navigationHistory.current=[];pageRef.current='dashboard';setCanGoBack(false);setModal(null);go('dashboard');setNotice('Demo data deleted. You can start again anytime.')}
 const resetDemo=()=>{const fresh=createProfile(s.profile!);const first=startTutorial(initialTutorial());setTutorial(first);setS({...fresh,settings:s.settings,feedback:s.feedback});setModal(null);go('dashboard');setNotice('Goals, purchases, and progress reset. Your notes and preferences remain.')}
 const settings=(part:Partial<State['settings']>)=>setS(v=>({...v,settings:{...v.settings,...part}}))
 const recent=s.transactions.slice(0,4)
 const language=s.profile?.language||'en'
 const tutorialText=tutorialCopy[language]
 const beginTutorial=()=>{const next=startTutorial(tutorial);setTutorial(next);setTutorialFeedback(null);setTutorialHint(false);setTutorialSuccess(false);go(tutorialPage(next.step))}
 const leaveTutorial=()=>{const next=exitTutorial(tutorial);setTutorial(next);setTutorialFeedback(null);setTutorialHint(false)}
 const tutorialEvent=(event:TutorialEvent,nextState:State=s)=>{const result=evaluateTutorial(tutorial,event,nextState);if(result.status==='wrong'){setTutorialFeedback(result.reason||null);setTutorialSuccess(false);return}if(result.status==='success'||result.status==='completed'){setTutorial(result.progress);setTutorialFeedback(null);setTutorialHint(false);setTutorialSuccess(result.status==='success');if(result.status==='completed'){go('dashboard');setNotice(tutorialText.complete)}}}
 const tutorialPanel=(step:number, children?: React.ReactNode)=>tutorial.active&&tutorial.step===step?<TutorialPanel progress={tutorial} language={language} feedback={tutorialFeedback} success={tutorialSuccess} hintVisible={tutorialHint} offPage={false} onHint={()=>setTutorialHint(v=>!v)} onExit={leaveTutorial} onReturn={()=>go(tutorialPage(tutorial.step))}>{children}</TutorialPanel>:null
 useEffect(()=>{if(tutorialReady.current&&tutorial.active&&['city','savings','academy'].includes(page))tutorialEvent({type:'page',page:page as TutorialPage})},[page,tutorial.active,tutorial.step])
 useEffect(()=>{if(!tutorialSuccess)return;const timer=window.setTimeout(()=>setTutorialSuccess(false),3000);return()=>window.clearTimeout(timer)},[tutorialSuccess,tutorial.step])
 useEffect(()=>{tutorialReady.current=true;if(!s.profile||!tutorial.active)return;const target=tutorialPage(tutorial.step);if(page!==target)go(target)},[])
 useEffect(()=>{
  if(!tutorial.active||tutorial.step===0||page!==tutorialPage(tutorial.step))return
  const frame=requestAnimationFrame(()=>{
   const targets=document.querySelectorAll<HTMLElement>(`[data-tutorial-step="${tutorial.step}"]`)
   const target=Array.from(targets).find(element=>element.getClientRects().length>0)
   if(!target)return
   const {top,bottom}=target.getBoundingClientRect()
   const dockTop=document.querySelector('.status-dock')?.getBoundingClientRect().top ?? window.innerHeight
   if(top<(document.querySelector('.topbar')?.getBoundingClientRect().bottom||0)||bottom>dockTop){
    const reduce=s.settings.reducedMotion||window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({behavior:reduce?'instant':'smooth',block:'center'})
   }
  })
  return()=>cancelAnimationFrame(frame)
 },[tutorial.step,page,tutorial.active,s.settings.reducedMotion])
 if(!s.profile)return <Welcome showAccountLinks={accountsEnabled} initialLanguage={initialLanguage} initialDark={initialDark} onPreferences={onPreferences} onStart={(p,dark)=>{try{const fresh=createProfile(p);setS({...fresh,settings:{...fresh.settings,dark}});setTutorial(startTutorial(initialTutorial()));pageRef.current='dashboard';navigationHistory.current=[];setCanGoBack(false);history.replaceState(null,'','#dashboard');setPage('dashboard')}catch(e){setError((e as Error).message)}}} error={error}/>
 const cityAction=<a className="button dark" href="#city">{t.explore} <Icon name="forward"/></a>
 const balanceCards=<dl className="balance-grid">
  {[
   {label:t.available,value:s.available,help:t.availableHelp,primary:true},
   {label:t.saved,value:s.savings,help:t.savedHelp},
   {label:t.total,value:total(s),help:t.totalHelp},
  ].map(({label,value,help,primary})=><div className={primary?'balance-card primary':'balance-card'} key={label}>
   <dt>{label}</dt><dd>{format(value)}</dd><small>{help}</small>
  </div>)}
 </dl>
 const txList=(items:State['transactions'],localized=false)=><div className="tx-list">{items.length?items.map(tx=><div className="tx-row" key={tx.id}><span className={'tx-symbol '+(tx.destination==='wallet'?'in':'out')}><Icon name={tx.destination==='wallet'?'arrowIn':'arrowOut'}/></span><div><strong>{t.tx[tx.type]}</strong>{!localized&&tx.relatedReference&&<small>{s.goals.find(g=>g.id===tx.relatedReference)?.title||products.find(p=>p.id===tx.relatedReference)?.name&&tr(products.find(p=>p.id===tx.relatedReference)!.name)||lessons.find(l=>l.id===tx.relatedReference)?.title&&tr(lessons.find(l=>l.id===tx.relatedReference)!.title)||''}</small>}</div><div className="tx-amount"><strong>{tx.destination==='wallet'?'+':tx.source==='wallet'&&tx.type!=='Savings Deposit'?'-':''}{format(tx.amount)}</strong><small>{new Date(tx.createdAt).toLocaleDateString(s.profile?.language||'en')}</small></div></div>):<p className="muted">{t.noTransactions}</p>}</div>
 return <LanguageProvider language={s.profile.language}>
  <div className="app-shell">
   {showIntro ? <Welcome returning showAccountLinks={accountsEnabled&&!account} existingBalance={total(s)} initialLanguage={s.profile.language} initialDark={s.settings.dark} onReturn={()=>setShowIntro(false)} onPreferences={(language,dark)=>setS(v=>({...v,profile:{...v.profile!,language},settings:{...v.settings,dark}}))}/> : <div className="main-wrap">
    <a className="skip-link" href="#main-content">{tr('Skip to main content')}</a>
    <AppHeader page={page} profile={s.profile} dark={s.settings.dark} onLanguage={language=>setS(v=>({...v,profile:{...v.profile!,language}}))} onDark={dark=>settings({dark})} onBack={goBack}/>
    <main id="main-content" className="content" tabIndex={-1} data-page={page}>
 {account?.syncError&&<div className="notice" role="alert">{tr(account.syncError.message)} <button className="text-button" onClick={account.retry}>{account.syncError.code==='progressConflict'?tr('Reload saved progress'):account.syncError.code==='sessionEnded'?tr('Log in again'):tr('Retry')}</button></div>}
 {s.activeMinutes>=20&&s.settings.breakReminders&&!paused&&!breakDismissed&&<div className="break-note">{t.breakNote} <button onClick={()=>setPaused(true)}>{t.pause}</button><button onClick={()=>setBreakDismissed(true)}>{t.dismiss}</button></div>}
 {paused&&<div className="break-note">{t.paused} <button onClick={()=>{setPaused(false);setS(v=>({...v,activeMinutes:0}))}}>{t.resume}</button></div>}
 {notice&&<div className="notice" role="status"><Icon name="check"/> {tr(notice)}<button onClick={()=>setNotice('')} aria-label={tr("Dismiss message")}><Icon name="close"/></button></div>}{error&&<div className="error" role="alert">{tr(error)}<button onClick={()=>setError('')} aria-label={tr("Dismiss error")}><Icon name="close"/></button></div>}
 {tutorial.active&&page!==tutorialPage(tutorial.step)&&<TutorialPanel progress={tutorial} language={language} feedback={tutorialFeedback} success={tutorialSuccess} hintVisible={tutorialHint} offPage onHint={()=>setTutorialHint(v=>!v)} onExit={leaveTutorial} onReturn={()=>go(tutorialPage(tutorial.step))}/>}
 {page==='dashboard'&&<>
  <section className="hero">
   <div className="hero-copy">
    <h1>{t.hello}, {s.profile.nickname}!</h1>
    {tutorial.active&&tutorial.step===0
     ?tutorialPanel(0,cityAction)
     :<><p>{t.intro}</p><div className="hero-actions">
       <button className="button dark" onClick={beginTutorial}>
        {tutorial.step>=TUTORIAL_LENGTH?tutorialText.replay:tutorial.step>0?tutorialText.resume:tutorialText.start} <Icon name="forward"/>
       </button>
       <a className="button outline" href="#city">{t.explore} <Icon name="forward"/></a>
      </div></>}
   </div>
   <div className="hero-art"><TownImage sizes="(min-width: 1440px) 1440px, 100vw"/></div>
  </section>
  <LearningPath language={language} completedLessons={s.completedLessons} onOpen={p=>go(p as Page)}/>
  <section className="account-overview" aria-labelledby="overview-title">
  <div className="section-heading">
   <div><h2 id="overview-title">{t.overview}</h2><p>{t.practice}</p></div>
   <div className="overview-links"><a className="text-button" href="#earn">{ui.nav.earn} <Icon name="forward"/></a><a className="text-button" href="#wallet">{t.viewWallet} <Icon name="forward"/></a></div>
  </div>
  {balanceCards}
  <div className="dashboard-bottom">
   <section className="panel goal-feature">
    <h2>{t.dreams}</h2>
    {s.goals.length?s.goals.slice(0,2).map(g=><div className="goal-mini" key={g.id}>
     <span className="profile-symbol"><Icon name={goalIcon(g.icon)}/></span><div><strong>{g.title}</strong>
       <small>{format(g.saved)} {t.savedOf} {format(g.target)}</small>
       <div className="progress"><i style={{width:`${Math.min(100,g.saved/g.target*100)}%`}}/></div>
     </div>
    </div>):<div className="empty-goal"><strong>{t.emptyGoal}</strong><p>{t.emptyGoalHelp}</p></div>}
    <a className="button outline" href="#savings">{s.goals.length?t.openSavings:t.createGoal} <Icon name="forward"/></a>
   </section>
   <section className="panel">
    <div className="panel-top"><h2>{t.recent}</h2><a className="text-button" href="#history">{t.seeAll} <Icon name="forward"/></a></div>
    {txList(recent,true)}
   </section>
  </div>
  </section>
 </>}
 {page==='city'&&<>
  <div className="city-feature">
   <div><Title title={tr('Welcome to KidCity')} sub={tr('Choose a place. Every stop helps you practice a real money skill.')}/>
    {tutorialPanel(1)}
   </div>
   <div className="city-art"><TownImage sizes="(max-width: 833px) 100vw, 620px"/></div>
  </div>
  <div className="city-grid">
   {cityPlaces.map(place=>{
    const target=tutorial.active&&tutorial.step===1&&place.id==='savings'
    return <a className={target?'place tutorial-target':'place'} href={`#${place.id}`} data-tutorial-step={target?1:undefined} key={place.id}>
     <span className="place-icon"><Icon name={place.icon}/></span>
     <div><strong>{tr(place.name)}</strong><small>{tr(place.desc)}</small></div><Icon name="forward"/>
    </a>
   })}
  </div>
 </>}
 {page==='wallet'&&<><Title title={tr("Your wallet")} sub={tr("Your practice coins are safe here. Every change has a clear record.")}/>{balanceCards}<div className="two-col"><section className="panel"><h2>{tr("Your KidBank card")}</h2><div className={`bank-card ${s.settings.cardDesign}`}><div className="card-top"><span>{tr("kidbank")}</span><span>{tr("SIMULATION ONLY")}</span></div><div className="card-chip"><Icon name="creditCard"/></div><div className="card-number">{tr("Fictional · •••• 0420")}</div><div className="card-bottom"><span>{s.profile.nickname.toUpperCase()}</span><span>{format(s.available)}</span></div></div><p className="muted">{tr("This is an illustration, not a real payment card.")}</p><div className="card-themes" aria-label={tr("Card design")}>{(['blue','mint','sunset'] as const).map(design=><button key={design} className={s.settings.cardDesign===design?'selected':''} aria-pressed={s.settings.cardDesign===design} onClick={()=>settings({cardDesign:design})}>{tr(design)}</button>)}</div></section><section className="panel"><div className="panel-top"><h2>{tr("Latest transactions")}</h2><a className="text-button" href="#history">{tr("Full history")} <Icon name="forward"/></a></div>{txList(recent)}</section></div></>}
 {page==='history'&&<History s={s} txList={txList}/>}
 {page==='savings'&&<Savings s={s} apply={apply} setModal={setModal} tutorial={tutorial} tutorialPanel={tutorialPanel} onTutorialEvent={tutorialEvent} onTutorialWrong={setTutorialFeedback}/>}
 {page==='market'&&<Market s={s} apply={apply} setModal={setModal}/>}
 {page==='academy'&&<Academy s={s} apply={apply} tutorial={tutorial} tutorialPanel={tutorialPanel} onTutorialEvent={tutorialEvent} onTutorialWrong={setTutorialFeedback}/>}
 {page==='budget'&&<Budget s={s} apply={apply}/>}
 {page==='games'&&<Games s={s} apply={apply}/>}
 {page==='earn'&&<><Title title={tr("Earn coins by learning")} sub={tr("Rewards have clear rules and can be claimed once per activity.")}/><div className="cards three">{[['Complete a lesson','100 KC','Answer five questions correctly, then complete the lesson.','academy'],['Finish Budget Hero','200 KC','Make a balanced plan and answer the scenario.','budget'],['Solve a safety game','150 KC','Finish one of the mini-games.','games']].map(([title,amount,desc,p])=><section className="panel" key={title}><div className="activity-icon"><Icon name="coins"/></div><h2>{tr(title)}</h2><p>{tr(desc)}</p><strong>{amount}</strong><a className="button dark block" href={`#${p}`}>{tr("Explore")} <Icon name="forward"/></a></section>)}</div></>}
 {page==='achievements'&&<><Title title={tr("Your achievements")} sub={tr("Badges celebrate skills you practiced. They never rank you by wealth.")}/>{s.settings.hideAchievements?<p className="muted">{tr("Achievements are hidden. You can show them in Settings.")}</p>:<div className="cards three">{[['Money Explorer','Complete your first lesson','compass'],['First Savings Goal','Create a savings goal','leaf'],['Budget Beginner','Finish Budget Hero','chart'],['Smart Shopper','Finish Needs vs Wants','shop'],['Privacy Protector','Finish Scam Detective','shield'],['Financial Detective','Complete five lessons','search']].map(([name,rule,icon])=><div className={'badge-card '+(s.achievements.includes(name)?'earned':'')} key={name}><span className="activity-icon"><Icon name={icon as IconName}/></span><h2>{tr(name)}</h2><p>{tr(rule)}</p><strong>{tr(s.achievements.includes(name)?'Earned':'Not yet earned')}</strong></div>)}</div>}</>}
 {page==='privacy'&&<Privacy setModal={setModal} onReset={resetDemo} onDeleteGuest={reset} onDeleteAccount={account?async password=>{await account.remove(password);saveLocalNotes(account.id,[])}:undefined}/>}
 {page==='ethics'&&<><Title title={tr("Ethics & Trust")} sub={tr("The rules behind every decision in KidBank.")}/><div className="cards two"><Info title={tr("How balances work")} icon="savings">{tr("Total coins = available coins + saved coins. Moving coins to savings changes where they are held, not how many you own.")}</Info><Info title={tr("Why rewards exist")} icon="sparkles">{tr("A lesson gives 100 KC after five correct answers. Mini-games give one reward for completing a clear challenge. Rewards are never random or endless.")}</Info><Info title={tr("Why a transaction may fail")} icon="reset">{tr("A purchase needs enough available coins. Transfers need a positive whole number. Duplicate submissions are ignored.")}</Info><Info title={tr("Fair access")} icon="heart">{tr("Everyone starts with 10,000 KC. Lessons and tools are free. Your coin balance never ranks you against others.")}</Info><Info title={tr("Choices stay yours")} icon="scale">{tr("You choose what to save, buy, and learn. Withdrawing savings has no penalty or shame.")}</Info><Info title={tr("Feedback and issues")} icon="mail">{tr("Private notes stay in this browser. You can read or delete each note below; nothing is sent to us.")}</Info></div><Feedback s={s} setS={setS}/></>}
 {page==='parent'&&<><Title title={tr("Parent & Educator demo")} sub={tr("A transparent learning summary shown to the child too. No separate account or covert monitoring is active.")}/><div className="cards three"><Stat label={tr("Lessons completed")} value={String(s.completedLessons.length)}/><Stat label={tr("Topics explored")} value={String(new Set(lessons.filter(l=>s.completedLessons.includes(l.id)).map(l=>l.module)).size)}/><Stat label={tr("Games completed")} value={String(s.completedGames.length)}/></div><section className="panel"><h2>{tr("Conversation starters")}</h2><ul className="clean-list"><li>{tr("What made a purchase feel useful to you?")}</li><li>{tr("When might using savings be a wise choice?")}</li><li>{tr("What would you ask before trusting a prize message?")}</li></ul><p className="muted">{tr("This is a local demo summary. A real shared dashboard would require secure accounts and child privacy review.")}</p></section></>}
 {page==='settings'&&<Settings s={s} setS={setS} onSettings={settings} showAccountLinks={accountsEnabled} accountPanel={account&&<>
  <p><strong>{tr('Username')}:</strong> {account.username}</p>
  <p className="muted" role="status">{account.status==='saving'?tr('Saving progress…'):account.status==='saved'?tr('Progress is saved.'):tr('Progress not saved.')}</p>
  <button className="button outline" onClick={account.signOut} disabled={account.leaving}>{tr('Log out')}</button>
 </>}/>}
 {page==='about'&&<><Title title={tr("About KidBank")} sub={tr("A safe place to practice money decisions, built for a university ethical design project.")}/><div className="cards two"><Info title={tr("The problem")} icon="help">{tr("Children need accessible financial education without real financial risk or manipulative advertising.")}</Info><Info title={tr("Our approach")} icon="sparkles">{tr("KidBank combines virtual banking, lessons, budgets, goals, and scenarios. Mistakes become lessons.")}</Info><Info title={tr("SDG 4 · Quality Education")} icon="book">{tr("Interactive lessons and clear feedback help children aged 5–16 build financial literacy.")}</Info><Info title={tr("SDG 10 · Reduced Inequalities")} icon="heart">{tr("Equal starting coins, free access, and accessible controls reduce barriers to learning.")}</Info><Info title={tr("Limits")} icon="info">{tr("KidBank is a simplified simulation. It is not real banking or financial advice. A deployed children’s service needs legal, security, and accessibility review.")}</Info><Info title={tr("References")} icon="arrowOut"><a href="https://www.w3.org/TR/WCAG22/" target="_blank" rel="noreferrer">{tr("WCAG 2.2")}</a> · <a href="https://sdgs.un.org/goals/goal4" target="_blank" rel="noreferrer">{tr("UN SDG 4")}</a> · <a href="https://sdgs.un.org/goals/goal10" target="_blank" rel="noreferrer">{tr("UN SDG 10")}</a></Info></div></>}
    </main>
    <footer className="footer">{t.footer} <a href="#about">{t.about}</a></footer>
   </div>}
   <StatusDock available={s.available} tutorial={tutorial} language={language} blocked={Boolean(modal)} onNavigate={()=>setShowIntro(false)}/>
   {modal&&<Modal onClose={()=>setModal(null)}>{modal}</Modal>}
  </div>
 </LanguageProvider>
}
