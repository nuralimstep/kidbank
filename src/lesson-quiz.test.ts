import {describe,expect,it} from 'vitest'
import {createProfile,START_BALANCE} from './bank'
import {lessons} from './content'
import {answeredQuestions,finishLessonQuiz,lessonQuestions,recordLessonAnswer,QUESTIONS_PER_LESSON} from './lesson-quiz'

const profile={nickname:'Comet',ageGroup:'not-specified',avatar:'compass',language:'en',difficulty:'standard'} as const

describe('lesson quizzes',()=>{
 it('provides five distinct questions with three choices for every lesson in every language',()=>{
  for(const lesson of lessons){
   const english=lessonQuestions(lesson,'en')
   for(const language of ['en','ru','kk'] as const){
    const questions=lessonQuestions(lesson,language)
    expect(questions).toHaveLength(QUESTIONS_PER_LESSON)
    expect(new Set(questions.map(question=>question.prompt)).size).toBe(QUESTIONS_PER_LESSON)
    for(const [index,question] of questions.entries()){
     expect(question.prompt).toBeTruthy()
     expect(question.options).toHaveLength(3)
     expect(new Set(question.options).size).toBe(3)
     expect(question.options[question.answer]).toBeTruthy()
     expect(question.answer).toBe(english[index].answer)
     if(language!=='en')expect(question.prompt).not.toBe(english[index].prompt)
    }
   }
  }
 })

 it('preserves correct answers, rejects skips and mistakes, and grants the reward only once',()=>{
  const lesson=lessons[0],questions=lessonQuestions(lesson,'en')
  const fresh=createProfile(profile)
  expect(recordLessonAnswer(fresh,lesson,1,questions[1].answer)).toBe(fresh)
  expect(recordLessonAnswer(fresh,lesson,0,(questions[0].answer+1)%3)).toBe(fresh)
  let state=fresh
  for(const [index,question] of questions.entries()){
   expect(finishLessonQuiz(state,lesson.id)).toBe(state)
   state=recordLessonAnswer(state,lesson,index,question.answer)
   expect(answeredQuestions(state,lesson.id)).toBe(index+1)
  }
  expect(state.available).toBe(START_BALANCE)
  const finished=finishLessonQuiz(state,lesson.id)
  expect(finished.completedLessons).toContain(lesson.id)
  expect(finished.available).toBe(START_BALANCE+100)
  expect(answeredQuestions(finished,lesson.id)).toBe(0)
  const review=questions.reduce((value,question,index)=>recordLessonAnswer(value,lesson,index,question.answer),finished)
  expect(finishLessonQuiz(review,lesson.id).available).toBe(START_BALANCE+100)
 })
})
