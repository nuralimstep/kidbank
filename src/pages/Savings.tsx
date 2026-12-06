import React,{useRef,useState} from 'react'
import {State,total,format,addGoal,transferToGoal,withdrawFromGoal} from '../bank'
import {copy} from '../i18n'
import {useTranslate} from '../i18n-react'
import {TutorialEvent,TutorialProgress,TutorialResult} from '../tutorial'
import {tutorialCopy} from '../tutorial-copy'
import {Icon,IconPicker,goalIcon} from '../icons'
import {Title,Stat} from '../components/ui'
const key=()=>crypto.randomUUID()
export function Savings({s,apply,setModal,tutorial,tutorialPanel,onTutorialEvent,onTutorialWrong}:{s:State;apply:(fn:(v:State)=>State,msg:string)=>State|null;setModal:(v:React.ReactNode)=>void;tutorial:TutorialProgress;tutorialPanel:(step:number, children?:React.ReactNode)=>React.ReactNode;onTutorialEvent:(event:TutorialEvent,nextState?:State)=>void;onTutorialWrong:(reason:NonNullable<TutorialResult['reason']>)=>void}){
 const tr=useTranslate()
 const[title,setTitle]=useState(''),[target,setTarget]=useState(''),[icon,setIcon]=useState('bike'),[date,setDate]=useState('')
 const[goalError,setGoalError]=useState<'name'|'target'|null>(null)
 const nameRef=useRef<HTMLInputElement>(null),targetRef=useRef<HTMLInputElement>(null)
 const create=()=>{
  if(!title.trim()){setGoalError('name');nameRef.current?.focus();if(tutorial.active&&tutorial.step===2)onTutorialWrong('goal');return}
  if(!Number.isSafeInteger(Number(target))||Number(target)<=0){setGoalError('target');targetRef.current?.focus();if(tutorial.active&&tutorial.step===2)onTutorialWrong('goal');return}
  setGoalError(null)
  try{
   const next=addGoal(s,title,Number(target),icon,date||undefined)
   const goal=next.goals[next.goals.length-1]
   const updated=apply(()=>({...next,achievements:[...new Set([...next.achievements,'First Savings Goal'])]}),'Goal created. Your total coins stayed the same.')
   if(updated){setTitle('');setTarget('');if(tutorial.active&&tutorial.step===2)onTutorialEvent({type:'goal-created',goalId:goal.id},updated)}
  }catch(e){apply(()=>{throw e},'')}
 }
 const transfer=(id:string,name:string,mode:'deposit'|'withdraw')=>{
  if(tutorial.active&&tutorial.step===3&&mode==='deposit'&&tutorial.goalId!==id){onTutorialWrong('deposit');return}
  const requestKey=key()
  const guidedDeposit=tutorial.active&&tutorial.step===3&&tutorial.goalId===id&&mode==='deposit'
  setModal(<TransferForm title={`${tr(mode==='deposit'?'Save for':'Withdraw from')} ${name}`} balance={mode==='deposit'?s.available:s.goals.find(g=>g.id===id)?.saved||0} mode={mode} instruction={guidedDeposit?tutorialCopy[s.profile?.language||'en'].steps[3].instruction:undefined} onCancel={()=>setModal(null)} onSubmit={amount=>{
   const updated=apply(v=>mode==='deposit'?transferToGoal(v,id,amount,requestKey):withdrawFromGoal(v,id,amount,requestKey),mode==='deposit'?'Coins moved into savings. Your total coins stayed the same.':'Coins moved back to your wallet. There is no penalty.')
   if(updated&&guidedDeposit)onTutorialEvent({type:'deposit',goalId:id,amount},updated)
  }}/>)
 }
 return <>
  <Title title={tr('Savings Lab')} sub={tr('Grow a goal at your pace. Your total coins stay the same when you move money into savings.')}/>
  {tutorialPanel(4,<a className="button dark" href="#academy" data-tutorial-step={4}>
   {copy[s.profile?.language||'en'].nav.academy} <Icon name="forward"/>
  </a>)}
  <div className="cards three"><Stat label={tr('Available to save')} value={format(s.available)}/><Stat label={tr('In savings')} value={format(s.savings)}/><Stat label={tr('Total coins')} value={format(total(s))}/></div>
  <div className="section-heading"><div><h2>{tr('Your goals')}</h2><p>{tr('Saving and withdrawing are both okay.')}</p></div></div>
  <div className="savings-grid">{s.goals.map(g=><section className={'goal-card panel'+(tutorial.active&&tutorial.step===3&&tutorial.goalId===g.id?' tutorial-target':'')} data-tutorial-step={tutorial.active&&tutorial.step===3&&tutorial.goalId===g.id?3:undefined} key={g.id}>
   <div className="goal-top"><span className="goal-symbol"><Icon name={goalIcon(g.icon)}/></span><span className="goal-percent">{Math.floor(g.saved/g.target*100)}%</span></div>
   <h2>{g.title}</h2><p>{format(g.saved)} {tr('of')} {format(g.target)}</p><div className="progress"><i style={{width:`${Math.min(100,g.saved/g.target*100)}%`}}/></div>
   {g.targetDate&&<small>{tr('Target date: ')}{g.targetDate}</small>}
   {tutorial.goalId===g.id&&tutorialPanel(3)}
   <div className="goal-actions"><button className="button dark" onClick={()=>transfer(g.id,g.title,'deposit')}>{tr('Deposit')}</button><button className="button outline" disabled={!g.saved} onClick={()=>transfer(g.id,g.title,'withdraw')}>{tr('Withdraw')}</button></div>
  </section>)}
  <section className={'goal-card panel create-goal'+(tutorial.active&&tutorial.step===2?' tutorial-target':'')} data-tutorial-step={tutorial.active&&tutorial.step===2?2:undefined}>
   {tutorialPanel(2)}<div className="create-goal-form"><span className="info-icon"><Icon name="plus"/></span><h2>{tr('Create a goal')}</h2>
   <label>{tr('Goal name')}<input ref={nameRef} name="goal-name" autoComplete="off" value={title} onChange={e=>{setTitle(e.target.value);setGoalError(null)}}/>{goalError==='name'&&<span className="field-error" role="alert">{tr('Give your goal a name.')}</span>}</label><p className="field-example">{tr('Bicycle, book, or your idea')}</p>
   <label>{tr('Target KC')}<input ref={targetRef} name="goal-target" autoComplete="off" inputMode="numeric" type="number" min="1" step="1" value={target} onChange={e=>{setTarget(e.target.value);setGoalError(null)}}/>{goalError==='target'&&<span className="field-error" role="alert">{tr('Enter a whole number of coins greater than zero.')}</span>}</label>
   <IconPicker kind="goal" value={icon} onChange={setIcon}/>
   <label>{tr('Target date (optional)')}<input name="goal-date" autoComplete="off" type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><button className="button dark block" onClick={create}>{tr('Create goal')}</button>
  </div></section></div>
 </>
}
function TransferForm({title,balance,mode,instruction,onCancel,onSubmit}:{title:string;balance:number;mode:'deposit'|'withdraw';instruction?:string;onCancel:()=>void;onSubmit:(n:number)=>void}){const tr=useTranslate();const[amount,setAmount]=useState('');const n=Number(amount);return <><h2>{title}</h2><p>{instruction||tr(mode==='deposit'?'Move coins from your wallet into savings.':'Move coins from this goal back to your wallet.')}</p><div className="receipt-preview"><span>{tr("Current balance")}</span><strong>{format(balance)}</strong><span>{tr("After transfer")}</span><strong>{Number.isInteger(n)&&n>0&&n<=balance?format(balance-n):'—'}</strong></div><label>{tr("Amount in KC")}<input name="transfer-amount" autoComplete="off" inputMode="numeric" type="number" min="1" max={balance} step="1" value={amount} onChange={e=>setAmount(e.target.value)}/></label><div className="modal-actions"><button className="button outline" onClick={onCancel}>{tr("Cancel")}</button><button className="button dark" disabled={!Number.isSafeInteger(n)||n<=0||n>balance} onClick={()=>onSubmit(n)}>{tr("Move coins")}</button></div></>}
