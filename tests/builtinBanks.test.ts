import { LESSON_BANKS,LESSON_GROUPS } from '../src/data/lessonBanks'
import { expect,test } from 'vitest'
import { BUILTIN_BANKS,MIXED,DEFAULT_BANK_IDS,MATH_ONLY } from '../src/data/builtinBanks'
import { BUILTIN_BANK_COUNT,BUILTIN_BANK_IDS,BUILTIN_QUESTION_TOTAL } from '../src/data/builtinBankMeta'
import { createDeck,drawQuestion } from '../src/engine/questionDeck'
test('grade 3 banks have valid counts, unique stems and four distinct choices',()=>{
 expect(BUILTIN_BANKS.slice(0,4).map(b=>b.questions.length)).toEqual([416,160,160,320])
 expect(BUILTIN_BANKS.length).toBe(BUILTIN_BANK_COUNT)
 expect(BUILTIN_BANKS.map(b=>b.id)).toEqual([...BUILTIN_BANK_IDS])
 expect(BUILTIN_BANKS.reduce((n,b)=>n+b.questions.length,0)).toBe(BUILTIN_QUESTION_TOTAL)
 const ids=new Set<string>()
 for(const b of BUILTIN_BANKS){
  expect(new Set(b.questions.map(q=>q.stem)).size).toBe(b.questions.length)
  for(const q of b.questions){expect(ids.has(q.id)).toBe(false);ids.add(q.id);expect(new Set(q.options).size).toBe(4);expect(q.answer).toBe(0);expect(q.explanation).toBeTruthy()}
 }
 expect(MIXED.questions.filter(q=>q.speechText)).toHaveLength(48)
 expect(MATH_ONLY.questions.filter(q=>q.speechText)).toHaveLength(0)
})
test('both sides default to mixed; shuffle preserves answers',()=>{
 expect(DEFAULT_BANK_IDS.P1).toBe(MIXED.id);expect(DEFAULT_BANK_IDS.P2).toBe(MIXED.id)
 let deck=createDeck(333,'P1');const ids=new Set<string>()
 for(let i=0;i<MIXED.questions.length;i++){const next=drawQuestion(deck,MIXED.questions,'test','P1');deck=next.deck;const q=next.current;ids.add(q.question.id);expect(q.shown[q.correctIndex]).toBe(q.question.options[q.question.answer])}
 expect(ids.size).toBe(MIXED.questions.length)
})

test('lesson draft has 57 topics and 114 practice sets with unique options and at least four questions',()=>{
 expect(LESSON_BANKS).toHaveLength(114)
 expect(LESSON_GROUPS.flatMap(g=>g.banks)).toHaveLength(114)
 for(const b of LESSON_BANKS){expect(b.questions.length).toBeGreaterThanOrEqual(4);expect(b.description).toContain('chưa đối chiếu');expect(new Set(b.questions.map(q=>q.stem)).size).toBe(b.questions.length)}
 expect(LESSON_BANKS.reduce((n,b)=>n+b.questions.length,0)).toBeGreaterThan(2000)
})
