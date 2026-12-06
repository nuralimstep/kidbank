import {useEffect, useRef, useState} from 'react'
import type {Profile} from '../bank'
import {copy} from '../i18n'
import {translate} from '../translations'
import {Icon, avatarIcon} from '../icons'
import {nav, pageTitle, type Page} from '../app/navigation'
import {PreferenceControls} from './PreferenceControls'

type Language = Profile['language']
const primaryPages: Page[] = ['dashboard', 'academy', 'city', 'savings', 'market', 'wallet']

export function Brand({language, href}: {language: Language; href?: string}) {
 const label = translate('kidbank', language)
 const mark = <><span className="brand-mark" aria-hidden="true">{translate('K', language)}</span>{label}</>
 return href ? <a className="brand" href={href}>{mark}</a> : <span className="brand">{mark}</span>
}

interface HeaderProps {
 page: Page
 profile: Profile
 dark: boolean
 onLanguage: (language: Language) => void
 onDark: (dark: boolean) => void
 onBack: () => void
}

export function AppHeader({page, profile, dark, onLanguage, onDark, onBack}: HeaderProps) {
 const ui = copy[profile.language]
 const [menuOpen, setMenuOpen] = useState(false)
 const headerRef = useRef<HTMLElement>(null)
 const menuButtonRef = useRef<HTMLButtonElement>(null)
 const label = ui.nav[page] || translate(pageTitle[page], profile.language)

 useEffect(() => setMenuOpen(false), [page])
 useEffect(() => {
  if (!menuOpen) return
  function closeOnOutsideClick(event: PointerEvent) {
   if (event.target instanceof Node && !headerRef.current?.contains(event.target)) setMenuOpen(false)
  }
  function closeOnEscape(event: KeyboardEvent) {
   if (event.key !== 'Escape' || document.querySelector('[aria-modal="true"]')) return
   setMenuOpen(false)
   menuButtonRef.current?.focus()
  }
  document.addEventListener('pointerdown', closeOnOutsideClick)
  document.addEventListener('keydown', closeOnEscape)
  return () => {
   document.removeEventListener('pointerdown', closeOnOutsideClick)
   document.removeEventListener('keydown', closeOnEscape)
  }
 }, [menuOpen])

 return <header className="topbar" ref={headerRef}>
  <div className="global-bar">
   <div className="global-bar-inner">
    <Brand language={profile.language} href="#dashboard"/>
    <nav className="global-nav" aria-label={ui.home.navigation}>
     {primaryPages.map(id => <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined}>
      {ui.nav[id] || translate(pageTitle[id], profile.language)}
     </a>)}
    </nav>
    <button ref={menuButtonRef} className="nav-toggle" type="button" aria-expanded={menuOpen} aria-controls="site-directory" aria-label={ui.home.navigation} onClick={() => setMenuOpen(open => !open)}>
     <span>{ui.mobileNav.settings}</span><Icon name={menuOpen ? 'close' : 'menu'}/>
    </button>
    <a className="avatar-btn" href="#settings" aria-label={`${ui.nav.settings}: ${profile.nickname}`} aria-current={page === 'settings' ? 'page' : undefined} title={ui.nav.settings}>
     <span className="avatar-icon"><Icon name={avatarIcon(profile.avatar)}/></span>
    </a>
   </div>
   <nav id="site-directory" className="site-directory" hidden={!menuOpen} aria-label={translate('Explore all pages', profile.language)}>
    <div className="directory-grid">
     {nav.map(([id, fallback, icon]) => <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined} onClick={() => {
      setMenuOpen(false)
      if (page === id) menuButtonRef.current?.focus()
     }}><Icon name={icon}/><span>{ui.nav[id] || translate(fallback, profile.language)}</span></a>)}
    </div>
   </nav>
  </div>
  <div className="sub-bar frosted-surface">
   <div className="sub-bar-inner">
    <div className="header-location">
     <button className="back-button header-back" type="button" onClick={onBack} aria-label={ui.home.back} title={ui.home.back}><Icon name="back"/></button>
     <span className="crumb" title={label}>{label}</span>
    </div>
    <PreferenceControls language={profile.language} onLanguage={onLanguage} dark={dark} onDark={onDark}/>
   </div>
  </div>
 </header>
}
