import type {Profile} from './bank'
import {Icon, type IconName} from './icons'
import type {ReactNode} from 'react'
import {TUTORIAL_LENGTH,tutorialPage,type TutorialProgress,type TutorialResult} from './tutorial'
import {tutorialCopy,tutorialStepText} from './tutorial-copy'
import {copy as siteCopy} from './i18n'
import {lessons} from './content'
import {translate} from './translations'

type Language=Profile['language']
export function TutorialPanel({progress,language,feedback,success,hintVisible,offPage,onHint,onExit,onReturn,children}:{progress:TutorialProgress;language:Language;feedback:TutorialResult['reason']|null;success:boolean;hintVisible:boolean;offPage:boolean;onHint:()=>void;onExit:()=>void;onReturn:()=>void;children?:ReactNode}){
  if(!progress.active||progress.step>=TUTORIAL_LENGTH)return null
  const copy=tutorialCopy[language],step=tutorialStepText(language,progress.step)
  const status=`${copy.step} ${progress.step+1} ${copy.of} ${TUTORIAL_LENGTH}`
  return <section className="tutorial-panel" aria-label={copy.active}>
    <div className="tutorial-panel-head"><span className="tutorial-eyebrow">{status}</span><button type="button" className="tutorial-exit" onClick={onExit}>{copy.exit}</button></div>
    <progress value={progress.step} max={TUTORIAL_LENGTH} aria-label={status}/>
    {success&&<p className="tutorial-success" role="status"><Icon name="check"/> {copy.success}</p>}
    <div aria-live="polite" aria-atomic="true">
      <h2>{step.title}</h2><p className="tutorial-instruction">{offPage?copy.offPage:step.instruction}</p>
      {!offPage&&<p className="tutorial-learning">{step.learning}</p>}
    </div>
    {feedback&&feedback!=='answer'&&<p className="tutorial-feedback" role="alert">{copy[feedback==='goal'?'wrongGoal':feedback==='deposit'?'wrongDeposit':'wrongLesson']}</p>}
    <div className="tutorial-panel-actions">{children}{offPage&&<button type="button" className="button dark" onClick={onReturn}>{copy.return} · {siteCopy[language].nav[tutorialPage(progress.step)]}</button>}<button type="button" className="tutorial-hint-button" onClick={onHint} aria-expanded={hintVisible}>{hintVisible?copy.hideHint:copy.hint}</button></div>
    {hintVisible&&<p className="tutorial-hint">{step.hint}</p>}
  </section>
}
export function LearningPath({language,completedLessons,onOpen}:{language:Language;completedLessons:string[];onOpen:(page:string)=>void}){
  const copy=tutorialCopy[language]
  const icons:Record<string,IconName>={academy:'book',budget:'budget',market:'shop',games:'shield'}
  const nextLesson=lessons.find(lesson=>!completedLessons.includes(lesson.id))
  const lessonDescription=nextLesson?`${translate('Next lesson:',language)} ${translate(nextLesson.title,language)}`:translate('All lessons finished. Review anytime.',language)
  return <section className="learning-path dark-tile" aria-labelledby="learning-path-title">
    <div className="section-heading">
      <h2 id="learning-path-title">{copy.pathTitle}</h2>
    </div>
    <div className="learning-material-grid">{copy.modules.map(module=><a key={module.page} href={`#${module.page}`} onClick={e=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();onOpen(module.page)}}>
      <span className="learning-material-icon"><Icon name={icons[module.page]}/></span>
      <div><strong>{module.title}</strong><small>{module.page==='academy'?lessonDescription:module.description}</small></div>
      <span className="learning-material-arrow"><Icon name="chevron"/></span>
    </a>)}</div>
  </section>
}
