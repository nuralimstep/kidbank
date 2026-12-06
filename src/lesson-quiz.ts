import {completeLesson,type Profile,type State} from './bank'
import type {Lesson} from './content'
import {followUpQuestions,type LessonQuestion} from './lesson-questions'
import {translate} from './translations'

export const QUESTIONS_PER_LESSON=5

export function lessonQuestions(lesson:Lesson,language:Profile['language']):LessonQuestion[]{
 return [{
  prompt:translate(lesson.question,language),
  options:lesson.options.map(option=>translate(option,language)),
  answer:lesson.answer,
  feedback:translate(lesson.feedback,language),
 },...followUpQuestions(lesson.id,language)]
}

export function answeredQuestions(state:State,lessonId:string):number{
 const count=state.lessonAnswers[lessonId]
 return Number.isInteger(count)&&count>=0&&count<=QUESTIONS_PER_LESSON?count:0
}

export function recordLessonAnswer(state:State,lesson:Lesson,index:number,choice:number):State{
 if(index!==answeredQuestions(state,lesson.id)||lessonQuestions(lesson,'en')[index]?.answer!==choice)return state
 return {...state,lessonAnswers:{...state.lessonAnswers,[lesson.id]:index+1}}
}

export function finishLessonQuiz(state:State,lessonId:string):State{
 if(answeredQuestions(state,lessonId)!==QUESTIONS_PER_LESSON)return state
 const lessonAnswers={...state.lessonAnswers}
 delete lessonAnswers[lessonId]
 return {...completeLesson(state,lessonId),lessonAnswers}
}
