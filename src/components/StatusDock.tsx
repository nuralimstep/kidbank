import {useLayoutEffect, useRef} from 'react'
import {format, type Profile} from '../bank'
import {copy} from '../i18n'
import {TUTORIAL_LENGTH, tutorialPage, type TutorialProgress} from '../tutorial'
import {tutorialCopy} from '../tutorial-copy'
import {Icon} from '../icons'

interface StatusDockProps {
 available: number
 tutorial: TutorialProgress
 language: Profile['language']
 blocked: boolean
 onNavigate: () => void
}

export function StatusDock({available, tutorial, language, blocked, onNavigate}: StatusDockProps) {
 const dockRef = useRef<HTMLElement>(null)
 const walletLabel = copy[language].nav.wallet
 const tutorialLabel = tutorialCopy[language].active
 const progress = tutorial.step
 const completed = progress === TUTORIAL_LENGTH
 const destination = completed ? 'academy' : tutorial.active ? tutorialPage(progress) : 'dashboard'

 useLayoutEffect(() => {
  const dock = dockRef.current
  if (!dock) return
  const root = document.documentElement
  const measure = () => root.style.setProperty('--status-dock-height', `${dock.offsetHeight}px`)
  measure()
  const observer = new ResizeObserver(measure)
  observer.observe(dock)
  return () => {
   observer.disconnect()
   root.style.removeProperty('--status-dock-height')
  }
 }, [])

 useLayoutEffect(() => {
  if (dockRef.current) dockRef.current.inert = blocked
 }, [blocked])

 return <aside ref={dockRef} className="status-dock frosted-surface" aria-label={`${walletLabel} · ${tutorialLabel}`}>
  <a className="status-dock-item" href="#wallet" onClick={onNavigate}>
   <span className="status-dock-icon"><Icon name="wallet"/></span>
   <span className="status-dock-value">
    <span className="status-dock-label">{walletLabel}</span>
    <strong>{format(available)}</strong>
   </span>
  </a>
  <a className="status-dock-item" href={`#${destination}`} onClick={onNavigate}>
   <span className="status-dock-icon"><Icon name={completed ? 'check' : 'book'}/></span>
   <span className="status-dock-value">
    <span className="status-dock-label">{tutorialLabel}</span>
    <progress value={progress} max={TUTORIAL_LENGTH} aria-label={`${tutorialLabel}: ${progress} ${tutorialCopy[language].of} ${TUTORIAL_LENGTH}`}/>
   </span>
  </a>
 </aside>
}
