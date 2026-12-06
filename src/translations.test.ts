import {describe,expect,it} from 'vitest'
import {translate} from './translations'
import {copy} from './i18n'

describe('selected language',()=>{
  it('translates lessons, game feedback, and interface messages',()=>{
    expect(translate('What is money?','ru')).toBe('Что такое деньги?')
    expect(translate('What is money?','kk')).toBe('Ақша деген не?')
    expect(translate('Good thinking.','ru')).toBe('Хорошее решение.')
    expect(translate('Good thinking.','kk')).toBe('Жақсы ойладың.')
    expect(translate('Delete local data','ru')).toBe('Удалить локальные данные')
  })
  it('preserves surrounding spaces in dynamic sentences',()=>{
    expect(translate('Receipt: ','ru')).toBe('Квитанция: ')
    expect(translate('. This was a virtual purchase. ','kk')).toBe('. Бұл виртуалды сатып алу болды. ')
  })
  it('keeps English when English is selected',()=>{
    expect(translate('What is money?','en')).toBe('What is money?')
  })
  it('keeps every mobile navigation label short and linked to a full label',()=>{
    for(const language of ['en','ru','kk'] as const){
      for(const [page,label] of Object.entries(copy[language].mobileNav)){
        expect(label.length).toBeLessThanOrEqual(8)
        expect(copy[language].nav[page]).toBeTruthy()
      }
    }
  })
})
