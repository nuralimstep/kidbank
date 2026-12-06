export type TxType = 'Initial Deposit' | 'Mission Reward' | 'Allowance' | 'Virtual Purchase' | 'Savings Deposit' | 'Savings Withdrawal' | 'Educational Transfer' | 'Refund' | 'Correction'
export type Transaction = { id:string; key:string; type:TxType; amount:number; source:string; destination:string; createdAt:string; description:string; availableAfter:number; savingsAfter:number; relatedReference?:string }
export type Goal = { id:string; title:string; target:number; saved:number; icon:string; createdAt:string; targetDate?:string }
export type Profile = { nickname:string; ageGroup:'not-specified'|'5–8'|'9–12'|'13–16'|'8–10'|'11–14'; avatar:string; language:'en'|'ru'|'kk'; difficulty:'gentle'|'standard' }
export type State = { profile:Profile|null; available:number; savings:number; transactions:Transaction[]; goals:Goal[]; completedLessons:string[]; lessonAnswers:Record<string,number>; completedGames:string[]; achievements:string[]; rewardKeys:string[]; feedback:string[]; settings:{ dark:boolean; reducedMotion:boolean; hideAchievements:boolean; textSize:number; breakReminders:boolean; cardDesign:'blue'|'mint'|'sunset' }; activeMinutes:number }

export const START_BALANCE=10000
export const initialState=():State=>({profile:null,available:0,savings:0,transactions:[],goals:[],completedLessons:[],lessonAnswers:{},completedGames:[],achievements:[],rewardKeys:[],feedback:[],settings:{dark:false,reducedMotion:false,hideAchievements:false,textSize:100,breakReminders:true,cardDesign:'blue'},activeMinutes:0})
const uid=()=>globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`
const valid=(n:number)=>Number.isSafeInteger(n)&&n>0
export const total=(s:State)=>s.available+s.savings
export const format=(n:number,language?:Profile['language'])=>{
  const current=language||(typeof document!=='undefined'&&document.documentElement.lang)||'en'
  return new Intl.NumberFormat(current==='en'?'en-US':'ru-RU').format(n).replace(/[\u00a0\u202f]/g,' ')+' KC'
}

function record(s:State, type:TxType, amount:number, source:string, destination:string, description:string, key:string, relatedReference?:string):State {
  if (!valid(amount)) throw Error('Enter a whole number of coins greater than zero.')
  if(s.transactions.some(t=>t.key===key)) return s
  let available=s.available, savings=s.savings
  if(source==='wallet') available-=amount
  if(source==='savings') savings-=amount
  if(destination==='wallet') available+=amount
  if(destination==='savings') savings+=amount
  if(available<0 || savings<0) throw Error('Not enough coins in that balance.')
  if(!Number.isSafeInteger(available)||!Number.isSafeInteger(savings)) throw Error('Coin limit exceeded.')
  const tx:Transaction={id:uid(),key,type,amount,source,destination,createdAt:new Date().toISOString(),description,availableAfter:available,savingsAfter:savings,relatedReference}
  return {...s,available,savings,transactions:[tx,...s.transactions]}
}
export function nicknameValue(nickname:string):string {
  const name=nickname.trim().slice(0,20)
  if(!name) throw Error('Choose a nickname to continue.')
  return name
}
export function createProfile(profile:Profile):State {
  const base={...initialState(),profile:{...profile,nickname:nicknameValue(profile.nickname)}}
  return record(base,'Initial Deposit',START_BALANCE,'KidBank','wallet','Your starting learning coins','initial')
}
export function transferToGoal(s:State,goalId:string,amount:number,key:string):State {
  const goal=s.goals.find(g=>g.id===goalId)
  if(!goal) throw Error('Choose a savings goal.')
  if(s.transactions.some(t=>t.key===key)) return s
  const next=record(s,'Savings Deposit',amount,'wallet','savings',`Saved for ${goal.title}`,key,goalId)
  return {...next,goals:next.goals.map(g=>g.id===goalId?{...g,saved:g.saved+amount}:g)}
}
export function withdrawFromGoal(s:State,goalId:string,amount:number,key:string):State {
  const goal=s.goals.find(g=>g.id===goalId)
  if(!goal) throw Error('Choose a savings goal.')
  if(s.transactions.some(t=>t.key===key)) return s
  if(!valid(amount)||amount>goal.saved) throw Error('Enter a whole number within this goal’s saved amount.')
  const next=record(s,'Savings Withdrawal',amount,'savings','wallet',`Moved coins from ${goal.title}`,key,goalId)
  return {...next,goals:next.goals.map(g=>g.id===goalId?{...g,saved:g.saved-amount}:g)}
}
export function addGoal(s:State,title:string,target:number,icon='bike',targetDate?:string):State {
  if(!title.trim()) throw Error('Give your goal a name.')
  if(!valid(target)) throw Error('Enter a whole number of coins greater than zero.')
  return {...s,goals:[...s.goals,{id:uid(),title:title.trim().slice(0,40),target,saved:0,icon,createdAt:new Date().toISOString(),targetDate}]}
}
export function purchase(s:State,product:{id:string;name:string;price:number},key:string):State {
  return record(s,'Virtual Purchase',product.price,'wallet','KidMarket',`You spent ${format(product.price)} on a fictional ${product.name.toLowerCase()}.`,key,product.id)
}
export function refundPurchase(s:State,transactionId:string,key:string):State {
  const purchaseTx=s.transactions.find(tx=>tx.id===transactionId&&tx.type==='Virtual Purchase')
  if(!purchaseTx) throw Error('Choose a purchase to return.')
  if(s.transactions.some(tx=>tx.type==='Refund'&&tx.relatedReference===transactionId)) throw Error('This purchase was already returned.')
  return record(s,'Refund',purchaseTx.amount,'KidMarket','wallet','Virtual purchase returned',key,transactionId)
}
export function reward(s:State,kind:'lesson'|'game'|'mission',id:string,amount:number):State {
  const key=`reward:${kind}:${id}`
  if(s.rewardKeys.includes(key)) return s
  const next=record(s,'Mission Reward',amount,'Learning Academy','wallet',`${kind==='lesson'?'Lesson':kind==='game'?'Game':'Mission'} reward: ${id}`,key,id)
  return {...next,rewardKeys:[...next.rewardKeys,key]}
}
export function completeLesson(s:State,id:string):State {
  if(s.completedLessons.includes(id)) return s
  const next=reward(s,'lesson',id,100)
  const completedLessons=[...next.completedLessons,id]
  return {...next,completedLessons,achievements:[...new Set([...next.achievements,'Money Explorer',...(completedLessons.length>=5?['Financial Detective']:[])])]}
}
export function completeGame(s:State,id:string):State {
  if(s.completedGames.includes(id)) return s
  const amount=id==='budget' ? 200 : 150
  const next=reward(s,'game',id,amount)
  return {...next,completedGames:[...next.completedGames,id],achievements:[...new Set([...next.achievements,id==='budget'?'Budget Beginner':id==='scam'?'Privacy Protector':'Smart Shopper'])]}
}
export function ledgerIsConsistent(s:State):boolean {
  let available=0,savings=0
  for(const tx of [...s.transactions].reverse()) {
    if(tx.source==='wallet') available-=tx.amount
    if(tx.source==='savings') savings-=tx.amount
    if(tx.destination==='wallet') available+=tx.amount
    if(tx.destination==='savings') savings+=tx.amount
    if(available!==tx.availableAfter||savings!==tx.savingsAfter) return false
  }
  return available===s.available&&savings===s.savings&&s.goals.reduce((a,g)=>a+g.saved,0)===s.savings
}

const STORAGE='kidbank-demo-v1'
export function loadState():State {
  try { const raw=localStorage.getItem(STORAGE); if(!raw) return initialState(); const parsed=JSON.parse(raw) as State; return ledgerIsConsistent(parsed)?{...initialState(),...parsed,settings:{...initialState().settings,...parsed.settings}}:initialState() } catch { return initialState() }
}
export function saveState(s:State){localStorage.setItem(STORAGE,JSON.stringify(s))}
export function deleteState(){localStorage.removeItem(STORAGE)}
