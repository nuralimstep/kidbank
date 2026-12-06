import {z} from 'zod'
import {ledgerIsConsistent,type State} from './bank.js'
import {TUTORIAL_LENGTH,type TutorialProgress} from './tutorial.js'

export const usernameRule=z.string().trim().normalize('NFKC').toLowerCase().min(3).max(20).regex(/^[\p{L}\p{N}_-]+$/u)
export const passwordRule=z.string().min(15).max(128)
export const languageRule=z.enum(['en','ru','kk'])
export const ACCOUNT_PROGRESS_LIMIT=512*1024
const count=z.number().int().nonnegative()
const text=z.string().max(250)
const transaction=z.object({
 id:text,key:text,
 type:z.enum(['Initial Deposit','Mission Reward','Allowance','Virtual Purchase','Savings Deposit','Savings Withdrawal','Educational Transfer','Refund','Correction']),
 amount:count.positive(),source:text,destination:text,createdAt:z.iso.datetime(),description:text,
 availableAfter:count,savingsAfter:count,relatedReference:text.optional(),
})
const goal=z.object({
 id:text,title:z.string().min(1).max(40),target:count.positive(),saved:count,icon:text,createdAt:z.iso.datetime(),targetDate:text.optional(),
})
const accountState=z.strictObject({
 profile:z.strictObject({
  nickname:z.string().trim().min(1).max(20),avatar:text,language:languageRule,difficulty:z.enum(['gentle','standard']),
 }),
 available:count,savings:count,transactions:z.array(transaction),goals:z.array(goal),
 completedLessons:z.array(text),lessonAnswers:z.record(text,count.max(5)).default({}),
 completedGames:z.array(text),achievements:z.array(text),rewardKeys:z.array(text),
 settings:z.object({
  dark:z.boolean(),reducedMotion:z.boolean(),hideAchievements:z.boolean(),textSize:count.min(90).max(200),
  breakReminders:z.boolean(),cardDesign:z.enum(['blue','mint','sunset']),
 }),
})
export const progressRule=z.object({
 state:accountState,
 tutorial:z.object({active:z.boolean(),step:count.max(TUTORIAL_LENGTH),goalId:text.nullable()}),
}).refine(({state,tutorial})=>ledgerIsConsistent(restoreState(state))&&(!tutorial.active||tutorial.step<TUTORIAL_LENGTH))
export type AccountProgress=z.infer<typeof progressRule>
export const accountRule=z.object({id:z.uuid(),username:usernameRule,version:count,progress:progressRule})
export type Account=z.infer<typeof accountRule>

export function accountProgress(state:State,tutorial:TutorialProgress):AccountProgress|null{
 const {profile,feedback,activeMinutes,...sharedState}=state
 if(!profile)return null
 const {ageGroup,...sharedProfile}=profile
 return {state:{profile:sharedProfile,...sharedState},tutorial}
}

export function restoreState(state:z.infer<typeof accountState>,feedback:string[]=[]):State{
 return {...state,profile:{...state.profile,ageGroup:'not-specified'},feedback,activeMinutes:0}
}
