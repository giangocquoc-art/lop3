import {expect,test} from 'vitest'
import {MIXED} from '../src/data/builtinBanks'
import {createDeck,drawQuestion} from '../src/engine/questionDeck'
import {emptyStore,appendEvidence,decodeStore,occurrenceEvidence,topicsOf,reviewItems,dueReviews,recommendation,dailyStats,DAY,correct,questionKey} from '../src/engine/learningProfile'
import type {Evidence} from '../src/engine/learningProfile'
import type {Choice} from '../src/engine/battleTypes'
const q=MIXED.questions[0]!
const event=(id:string,chosen:Choice,at=100,hint=false):Evidence=>({id,chosen,at,hint,source:'practice',question:q})
test('dedup, profile isolation, malformed save',()=>{
 let s=appendEvidence(emptyStore(),event('a',0))
 expect(appendEvidence(s,event('a',0))).toBe(s)
 s=appendEvidence({...s,active:'2'},event('a',1))
 expect(s.profiles['1']).toHaveLength(1);expect(s.profiles['2']).toHaveLength(1)
 expect(decodeStore(JSON.stringify(s))).toEqual(s);expect(decodeStore('bad')).toEqual(emptyStore())
})
test('display permutation mapped to original answer',()=>{
 const draw=drawQuestion(createDeck(22,'P1'),MIXED.questions,'test','P1').current
 expect(correct(occurrenceEvidence('a','boss',draw,draw.correctIndex))).toBe(true)
 expect(correct(occurrenceEvidence('b','boss',draw,((draw.correctIndex+1)%4) as Choice))).toBe(false)
})
test('spaced review advances only when due and unaided, wrong resets',()=>{
 const rows=[event('w',1)]
 expect(dueReviews(rows,100)).toHaveLength(1)
 rows.push(event('c',0,100))
 expect(reviewItems(rows)[0]?.due).toBe(100+DAY)
 rows.push(event('early',0,200),event('hint',0,100+DAY,true))
 expect(reviewItems(rows)[0]?.streak).toBe(1)
 rows.push(event('due',0,100+DAY))
 expect(reviewItems(rows)[0]?.due).toBe(100+4*DAY)
 rows.push(event('wrongagain',1,100+2*DAY))
 expect(reviewItems(rows)[0]).toMatchObject({streak:0,wrongCount:2,due:100+2*DAY})
})
test('same question across bank ids merges',()=>{
 const a=event('a',1),b={...event('b',1),question:{...q,id:'other'}}
 expect(questionKey(a.question)).toBe(questionKey(b.question))
 expect(reviewItems([a,b])).toHaveLength(1);expect(reviewItems([a,b])[0]?.wrongCount).toBe(2)
})
test('mastery requires sample and excludes hints; adaptive pool valid',()=>{
 expect(topicsOf([event('a',0)])[0]?.level).toBe('new')
 const rows=Array.from({length:5},(_,i)=>event('a'+i,0,100,true))
 expect(topicsOf(rows)[0]?.level).toBe('review')
 const r=recommendation(rows);expect(r.pool.length).toBeGreaterThan(0);expect(r.pool.every(q=>q.tag===r.tag)).toBe(true)
 expect(topicsOf(rows.map(e=>({...e,hint:false})))[0]?.level).toBe('strong')
 expect(dailyStats(rows,100).at(-1)?.total).toBe(5)
})
