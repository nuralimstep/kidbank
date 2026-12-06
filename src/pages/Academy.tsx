import React,{useEffect,useRef,useState} from 'react'
import {State} from '../bank'
import {lessons,Lesson} from '../content'
import {answeredQuestions,finishLessonQuiz,lessonQuestions,recordLessonAnswer,QUESTIONS_PER_LESSON} from '../lesson-quiz'
import {lessonProgress,lessonCount} from '../translations'
import {useTranslate} from '../i18n-react'
import {TutorialEvent,TutorialProgress,TutorialResult} from '../tutorial'
import {tutorialCopy} from '../tutorial-copy'
import {Icon} from '../icons'
import {Title} from '../components/ui'
export function Academy({s,apply,tutorial,tutorialPanel,onTutorialEvent,onTutorialWrong}:{s:State;apply:(fn:(v:State)=>State,msg:string)=>State|null;tutorial:TutorialProgress;tutorialPanel:(step:number, children?:React.ReactNode)=>React.ReactNode;onTutorialEvent:(event:TutorialEvent,nextState?:State)=>void;onTutorialWrong:(reason:NonNullable<TutorialResult['reason']>)=>void}){
 const tr=useTranslate()
 const[selected,setSelected]=useState<Lesson|null>(()=>tutorial.active&&tutorial.step>=6&&tutorial.step<=7?lessons.find(l=>l.id==='money')||null:null)
 const[choice,setChoice]=useState<number|null>(null)
 const[wrong,setWrong]=useState(false)
 const[reviewed,setReviewed]=useState<number|null>(null)
 const questionHeading=useRef<HTMLHeadingElement>(null)
 const language=s.profile?.language||'en'
 const answered=selected?answeredQuestions(s,selected.id):0
 const questionIndex=reviewed??answered
 const question=selected?lessonQuestions(selected,language)[questionIndex]:undefined
 const ready=answered===QUESTIONS_PER_LESSON
 const guidedFirst=tutorial.active&&tutorial.step===6&&selected?.id==='money'&&questionIndex===0
 const guidedFinish=tutorial.active&&tutorial.step===7&&selected?.id==='money'
 useEffect(()=>{questionHeading.current?.focus()},[selected,questionIndex])
 const open=(lesson:Lesson)=>{
  setSelected(lesson);setChoice(null);setWrong(false);setReviewed(null)
  if(tutorial.active&&tutorial.step===5)onTutorialEvent({type:'lesson-opened',id:lesson.id},s)
 }
 useEffect(()=>{
  if(tutorial.active&&tutorial.step===6&&selected?.id==='money'&&answered>0)onTutorialEvent({type:'answer-selected',id:selected.id,answer:selected.answer},s)
 },[tutorial.active,tutorial.step,selected,answered])
 const check=()=>{
  if(!selected||!question||choice===null||reviewed!==null)return
  if(choice!==question.answer){
   setWrong(true)
   if(guidedFirst)onTutorialWrong('answer')
   return
  }
  const next=apply(value=>recordLessonAnswer(value,selected,questionIndex,choice),'')
  if(next&&answeredQuestions(next,selected.id)>questionIndex)setReviewed(questionIndex)
 }
 const finish=()=>{
  if(!selected||!ready)return
  const next=apply(value=>finishLessonQuiz(value,selected.id),s.completedLessons.includes(selected.id)?'Lesson reviewed. The one-time reward was already earned.':'Lesson complete! You earned 100 KC once.')
  if(next&&tutorial.active&&tutorial.step===7)onTutorialEvent({type:'lesson-completed',id:selected.id},next)
  if(next){setSelected(null);setChoice(null);setReviewed(null)}
 }
 const questionLabel=tr('Question {current} of {total}').replace('{current}',String(questionIndex+1)).replace('{total}',String(QUESTIONS_PER_LESSON))
 return <>
  {!selected&&<div className="academy-header dark-tile">
   <Title title={tr('Learning Academy')} sub={lessonProgress(s.completedLessons.length,lessons.length,s.profile?.language||'en')}/>
   <progress value={s.completedLessons.length} max={lessons.length} aria-label={lessonProgress(s.completedLessons.length,lessons.length,s.profile?.language||'en')}/>
  </div>}
  {tutorialPanel(5)}
  {selected?<div className="lesson-layout"><button className="text-button" onClick={()=>setSelected(null)}><Icon name="back"/> {tr('All lessons')}</button><section className="panel lesson-detail">
   <span className="lesson-art"><Icon name={selected.icon}/></span><span className="tag">{tr(selected.module)}</span><h1>{tr(selected.title)}</h1><p className="lesson-lead">{tr(selected.short)}</p>{(s.profile?.ageGroup==='13–16'||s.profile?.ageGroup==='11–14')&&s.profile.difficulty!=='gentle'&&<p>{tr(selected.deep)}</p>}
   <div className="example"><strong>{tr('Try this example')}</strong><p>{tr(selected.example)}</p></div>
   {tutorialPanel(6)}
   {tutorialPanel(7)}
   {question&&<>
    <p className="quiz-count">{questionLabel}</p>
    <h2 ref={questionHeading} tabIndex={-1} aria-label={`${questionLabel}: ${question.prompt}`}>{question.prompt}</h2>
    <div className={'answer-list'+(guidedFirst?' tutorial-target':'')} data-tutorial-step={guidedFirst?6:undefined}>{question.options.map((option,index)=><button className={reviewed!==null&&index===question.answer?'correct':choice===index?'selected':''} aria-pressed={choice===index} key={option} disabled={reviewed!==null} onClick={()=>{setChoice(index);setWrong(false)}}>{reviewed!==null&&index===question.answer&&<Icon name="check"/>}{option}</button>)}</div>
   </>}
   {wrong&&<div className="error" role="alert">{guidedFirst?tutorialCopy[language].wrongAnswer:tr('Try again. Think about the example above. No coins are lost.')}</div>}
   <div role="status">{ready?<p className="success"><Icon name="check"/> {tr('All five answers are correct.')}</p>:reviewed!==null&&<div className="success"><Icon name="check"/> {question?.feedback||tr('Correct!')}</div>}</div>
   <button className={'button dark'+(guidedFinish?' tutorial-target':'')} data-tutorial-step={guidedFinish?7:undefined} disabled={!ready&&choice===null} onClick={ready?finish:reviewed!==null?()=>{setChoice(null);setReviewed(null)}:check}>
    {ready?tr('Complete lesson'):reviewed!==null?tr('Next question'):tr('Check answer')}
   </button>
  </section></div>:<div className="lesson-groups">{[...new Set(lessons.map(l=>l.module))].map(module=><section key={module}><div className="section-heading"><h2>{tr(module)}</h2><span>{lessonCount(lessons.filter(l=>l.module===module).length,language)}</span></div><div className="cards three">{lessons.filter(l=>l.module===module).map(l=><button className={'lesson-card panel'+(tutorial.active&&tutorial.step===5&&l.id==='money'?' tutorial-target':'')} data-tutorial-step={tutorial.active&&tutorial.step===5&&l.id==='money'?5:undefined} key={l.id} onClick={()=>open(l)}><span className="activity-icon"><Icon name={l.icon}/></span><h3>{tr(l.title)}</h3><p>{tr(l.short)}</p><small className="card-state"><Icon name={s.completedLessons.includes(l.id)?'check':'forward'}/>{s.completedLessons.includes(l.id)?tr('Completed · review anytime'):answeredQuestions(s,l.id)>0?tr('Resume lesson'):tr('Start lesson')}</small></button>)}</div></section>)}</div>}
 </>
}
