import type {IconName} from '../icons'
export type Page='dashboard'|'city'|'wallet'|'history'|'savings'|'market'|'budget'|'academy'|'games'|'achievements'|'parent'|'privacy'|'ethics'|'settings'|'earn'|'about'
export const nav: [Page, string, IconName][] = [
 ['dashboard','Home','home'], ['academy','Academy','book'], ['city','KidCity','map'],
 ['savings','Savings Lab','savings'], ['budget','Budget Hero','budget'], ['market','KidMarket','shop'],
 ['games','Mini-games','game'], ['wallet','Wallet','wallet'], ['history','History','history'], ['earn','Earn coins','coins'],
 ['achievements','Badges','award'], ['parent','Parent & Educator','users'], ['privacy','Privacy','lock'],
 ['ethics','Ethics & Trust','shield'], ['settings','Settings','settings'], ['about','About','info'],
]
export const pageTitle:Record<Page,string>={dashboard:'Home',city:'KidCity',wallet:'Your wallet',history:'Transaction history',savings:'Savings Lab',market:'KidMarket',budget:'Budget Hero',academy:'Learning Academy',games:'Mini-games',achievements:'Achievements',parent:'Parent & Educator',privacy:'Privacy Center',ethics:'Ethics & Trust',settings:'Settings',earn:'Earn coins',about:'About KidBank'}
