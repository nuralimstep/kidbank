import type {State} from './bank'

export type TutorialPage='dashboard'|'city'|'savings'|'academy'
export const TUTORIAL_LENGTH=8
export const tutorialPage=(step:number):TutorialPage=>step===0?'dashboard':step===1?'city':step<=4?'savings':'academy'
export type TutorialProgress={active:boolean;step:number;goalId:string|null}
export type TutorialEvent=
  |{type:'page';page:TutorialPage}
  |{type:'goal-created';goalId:string}
  |{type:'deposit';goalId:string;amount:number}
  |{type:'lesson-opened';id:string}
  |{type:'answer-selected';id:string;answer:number}
  |{type:'lesson-completed';id:string}
export type TutorialResult={progress:TutorialProgress;status:'success'|'completed'|'wrong'|'ignored';reason?:'goal'|'deposit'|'lesson'|'answer'}
export const initialTutorial=():TutorialProgress=>({active:false,step:0,goalId:null})
const STORAGE='kidbank-tutorial-v1'
export function loadTutorial():TutorialProgress{
  try{
    const raw=localStorage.getItem(STORAGE)
    if(!raw)return {...initialTutorial(),active:true}
    const value=JSON.parse(raw) as Partial<TutorialProgress>
    if(typeof value.active!=='boolean'||!Number.isInteger(value.step)||value.step!<0||value.step!>TUTORIAL_LENGTH)return initialTutorial()
    return {active:value.active&&value.step!<TUTORIAL_LENGTH,step:value.step!,goalId:typeof value.goalId==='string'?value.goalId:null}
  }catch{return initialTutorial()}
}
export function saveTutorial(value:TutorialProgress){localStorage.setItem(STORAGE,JSON.stringify(value))}
export function deleteTutorial(){localStorage.removeItem(STORAGE)}
export function startTutorial(value:TutorialProgress):TutorialProgress{
  return value.step>=TUTORIAL_LENGTH?{active:true,step:0,goalId:null}:{...value,active:true}
}
export function exitTutorial(value:TutorialProgress):TutorialProgress{return {...value,active:false}}
export function evaluateTutorial(value:TutorialProgress,event:TutorialEvent,state:State):TutorialResult{
  if(!value.active||value.step>=TUTORIAL_LENGTH)return {progress:value,status:'ignored'}
  const wrong=(reason:TutorialResult['reason']):TutorialResult=>({progress:value,status:'wrong',reason})
  let goalId=value.goalId
  switch(value.step){
    case 0:if(event.type!=='page')return {progress:value,status:'ignored'};if(event.page!=='city')return {progress:value,status:'ignored'};break
    case 1:if(event.type!=='page')return {progress:value,status:'ignored'};if(event.page!=='savings')return {progress:value,status:'ignored'};break
    case 2:{if(event.type!=='goal-created')return {progress:value,status:'ignored'};const goal=state.goals.find(g=>g.id===event.goalId);if(!goal||!goal.title.trim()||!Number.isSafeInteger(goal.target)||goal.target<=0)return wrong('goal');goalId=goal.id;break}
    case 3:{if(event.type!=='deposit')return {progress:value,status:'ignored'};const goal=state.goals.find(g=>g.id===value.goalId);const tx=state.transactions.find(t=>t.type==='Savings Deposit'&&t.relatedReference===value.goalId&&t.amount===event.amount);if(event.goalId!==value.goalId||!Number.isSafeInteger(event.amount)||event.amount<=0||!goal||goal.saved<event.amount||!tx)return wrong('deposit');break}
    case 4:if(event.type!=='page')return {progress:value,status:'ignored'};if(event.page!=='academy')return {progress:value,status:'ignored'};break
    case 5:if(event.type!=='lesson-opened')return {progress:value,status:'ignored'};if(event.id!=='money')return wrong('lesson');break
    case 6:if(event.type!=='answer-selected')return {progress:value,status:'ignored'};if(event.id!=='money'||event.answer!==0)return wrong('answer');break
    case 7:if(event.type!=='lesson-completed')return {progress:value,status:'ignored'};if(event.id!=='money'||!state.completedLessons.includes('money'))return wrong('lesson');break
  }
  const step=value.step+1
  return {progress:{active:step<TUTORIAL_LENGTH,step,goalId},status:step===TUTORIAL_LENGTH?'completed':'success'}
}
