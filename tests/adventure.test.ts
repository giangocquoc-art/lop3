import {expect,test} from 'vitest'
import {ZONES,STAGES,isUnlocked,starsFor,recordStage,decodeProgress,stats,createStageQuestions,stagePool,answerStage,nextStageQuestion,correctCount} from '../src/engine/adventure'
import type {QuizRun} from '../src/engine/adventure'
test('six zones, fifteen stages, unique ids, three bosses',()=>{
 expect(ZONES).toHaveLength(6);expect(STAGES).toHaveLength(15);expect(new Set(STAGES.map(s=>s.id)).size).toBe(15);expect(STAGES.filter(s=>s.boss)).toHaveLength(3)
})
test('unlock requires previous clears, retries never remove stars',()=>{
 let p=recordStage({},'n2',5,5);expect(p).toEqual({})
 p=recordStage(p,'n1',2,5);expect(isUnlocked(p,'n2')).toBe(false)
 p=recordStage(p,'n1',3,5);expect(isUnlocked(p,'n2')).toBe(true);expect(p.n1?.stars).toBe(1)
 p=recordStage(p,'n1',5,5);p=recordStage(p,'n1',0,5);expect(p.n1?.stars).toBe(3);expect(p.n1?.attempts).toBe(4)
 expect(stats(p)).toEqual({stars:3,cleared:1,bosses:0});expect(decodeProgress(JSON.stringify(p))).toEqual(p)
})
test('stars and boss victory gate',()=>{
 expect([0,1,2,3,4,5].map(n=>starsFor(n,5))).toEqual([0,0,0,1,2,3])
 let p={}
 for(const s of STAGES.slice(0,4))p=recordStage(p,s.id,5,5)
 p=recordStage(p,'boss1',5,5,false);expect(isUnlocked(p,'m1')).toBe(false)
 p=recordStage(p,'boss1',4,10,true);expect(isUnlocked(p,'m1')).toBe(true);expect(stats(p).bosses).toBe(1)
})
test('malformed saves and skipped unlocks are ignored',()=>{
 expect(decodeProgress('bad')).toEqual({});expect(decodeProgress('null')).toEqual({})
 expect(decodeProgress(JSON.stringify({n2:{stars:3,attempts:1,bestCorrect:5,bestTotal:5},n1:{stars:7,attempts:1,bestCorrect:5,bestTotal:5}}))).toEqual({})
})
test.each(STAGES)('$name has suitable questions and distinct draws',stage=>{
 expect(stagePool(stage).length).toBeGreaterThan(4)
 if(stage.boss)return
 const q=createStageQuestions(stage,36)
 expect(q).toHaveLength(5);expect(new Set(q.map(x=>x.question.id)).size).toBe(5);expect(new Set(q.map(x=>x.token)).size).toBe(5)
 expect(q.filter(x=>x.question.speechText)).toHaveLength(stage.id==='w1'?2:1)
 for(const x of q)expect(x.shown[x.correctIndex]).toBe(x.question.options[x.question.answer])
 expect(q).toEqual(createStageQuestions(stage,36))
})
test('answer and next guards prevent repeated click and stale token',()=>{
 const questions=createStageQuestions(STAGES[0]!,5)
 let run:QuizRun={questions,index:0,answers:[]}
 const q=questions[0]!
 expect(nextStageQuestion(run,q.token)).toBe(run)
 run=answerStage(run,q.token,q.correctIndex);expect(correctCount(run)).toBe(1)
 expect(answerStage(run,q.token,q.correctIndex)).toBe(run)
 run=nextStageQuestion(run,q.token);expect(run.index).toBe(1)
 expect(answerStage(run,q.token,0)).toBe(run)
})
