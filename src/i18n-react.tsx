import React,{createContext,useContext} from 'react'
import type {Profile} from './bank'
import {translate} from './translations'

const LanguageContext=createContext<Profile['language']>('en')
export function LanguageProvider({language,children}:{language:Profile['language'];children:React.ReactNode}){return <LanguageContext.Provider value={language}>{children}</LanguageContext.Provider>}
export function useTranslate(){const language=useContext(LanguageContext);return (text:string)=>translate(text,language)}
