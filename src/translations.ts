import type {Profile} from './bank'
import {interfacePhrases} from './translations-interface'
import {lessonPhrases} from './translations-lessons'

export function translate(text:string,language:Profile['language']):string{
  if(language==='en')return text
  const leading=text.match(/^\s*/)?.[0]||''
  const trailing=text.match(/\s*$/)?.[0]||''
  const key=text.trim().replace(/\s+/g,' ')
  if(!key)return text
  const value=interfacePhrases[language][key]||lessonPhrases[language][key]
  return leading+(value||key)+trailing
}

export function lessonProgress(done:number,total:number,language:Profile['language']):string{
  if(language==='ru')return `Завершено ${done} из ${total} уроков. Учись в своём темпе и в любом порядке.`
  if(language==='kk')return `${total} сабақтың ${done}-і аяқталды. Өз қарқыныңмен, қалаған ретпен оқы.`
  return `${done} of ${total} lessons complete. Learn at your own pace, in any order.`
}

export function lessonCount(count:number,language:Profile['language']):string{
  if(language==='ru'){
    const mod10=count%10,mod100=count%100
    return `${count} ${mod10===1&&mod100!==11?'урок':mod10>=2&&mod10<=4&&(mod100<12||mod100>14)?'урока':'уроков'}`
  }
  if(language==='kk')return `${count} сабақ`
  return `${count} ${count===1?'lesson':'lessons'}`
}
