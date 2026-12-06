import{describe,it,expect}from'vitest'
import{createProfile,addGoal,transferToGoal,completeLesson}from'./bank'
import{initialTutorial,startTutorial,exitTutorial,evaluateTutorial,saveTutorial,loadTutorial,deleteTutorial,type TutorialProgress}from'./tutorial'

const profile={nickname:'Learner',ageGroup:'not-specified' as const,avatar:'🦊',language:'en' as const,difficulty:'standard' as const}
const at=(step:number,goalId:string|null=null):TutorialProgress=>({active:true,step,goalId})

describe('guided tutorial',()=>{
 it('keeps the current step after a wrong action and unlocks exactly one step after a correct action',()=>{
  const state=createProfile(profile)
  const start=at(0)
  expect(evaluateTutorial(start,{type:'page',page:'savings'},state).progress.step).toBe(0)
  const first=evaluateTutorial(start,{type:'page',page:'city'},state)
  expect(first.status).toBe('success')
  expect(first.progress.step).toBe(1)
  expect(evaluateTutorial(first.progress,{type:'page',page:'city'},state).progress.step).toBe(1)
  expect(evaluateTutorial(first.progress,{type:'page',page:'savings'},state).progress.step).toBe(2)
 })
 it('accepts the learner’s goal and any positive deposit recorded in the ledger',()=>{
  let state=createProfile(profile)
  state=addGoal(state,'My own idea',750,'book')
  const id=state.goals[0].id
  const created=evaluateTutorial(at(2),{type:'goal-created',goalId:id},state)
  expect(created.progress).toMatchObject({step:3,goalId:id})
  state=transferToGoal(state,id,50,'practice-50')
  expect(evaluateTutorial(created.progress,{type:'deposit',goalId:id,amount:50},state).progress.step).toBe(4)
  expect(evaluateTutorial(created.progress,{type:'deposit',goalId:id,amount:80},state).status).toBe('wrong')
  expect(evaluateTutorial(created.progress,{type:'deposit',goalId:'other',amount:50},state).status).toBe('wrong')
 })
 it('requires the lesson answer and completed lesson state',()=>{
  let state=createProfile(profile)
  expect(evaluateTutorial(at(5),{type:'lesson-opened',id:'saving'},state).progress.step).toBe(5)
  expect(evaluateTutorial(at(5),{type:'lesson-opened',id:'money'},state).progress.step).toBe(6)
  expect(evaluateTutorial(at(6),{type:'answer-selected',id:'money',answer:1},state).progress.step).toBe(6)
  expect(evaluateTutorial(at(6),{type:'answer-selected',id:'money',answer:0},state).progress.step).toBe(7)
  expect(evaluateTutorial(at(7),{type:'lesson-completed',id:'money'},state).progress.step).toBe(7)
  state=completeLesson(state,'money')
  expect(evaluateTutorial(at(7),{type:'lesson-completed',id:'money'},state)).toMatchObject({status:'completed',progress:{step:8,active:false}})
 })
 it('persists the first unfinished step across exit, return, and refresh',()=>{
  const data=new Map<string,string>()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(key:string)=>data.get(key)||null,setItem:(key:string,value:string)=>data.set(key,value),removeItem:(key:string)=>data.delete(key)}})
  const state=createProfile(profile)
  const progress=evaluateTutorial(at(0),{type:'page',page:'city'},state).progress
  saveTutorial(exitTutorial(progress))
  const refreshed=loadTutorial()
  expect(refreshed).toMatchObject({active:false,step:1})
  expect(startTutorial(refreshed)).toMatchObject({active:true,step:1})
  deleteTutorial()
  expect(data.size).toBe(0)
 })
 it('starts new learners at the first instruction',()=>{
  expect(startTutorial(initialTutorial())).toEqual({active:true,step:0,goalId:null})
 })
})
