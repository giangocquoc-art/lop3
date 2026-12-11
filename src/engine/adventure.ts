// Copyright (c) 2026 lhong. CC BY-NC-SA 4.0.
// Original Vietnamese grade 3 educational adaptation.
import {MIXED} from '../data/builtinBanks'
import type {Question,QuestionOccurrence,Choice} from './battleTypes'
import type {BossId} from './bossEngine'
import {createDeck,drawQuestion} from './questionDeck'
export interface Stage {id:string;name:string;zone:string;tags:readonly string[];english:readonly string[];boss?:BossId}
export interface Zone {id:string;name:string;icon:string;stages:readonly Stage[]}
function stage(id:string,zone:string,name:string,tags:string[],english:string[],boss?:BossId):Stage{return {id,zone,name,tags,english,...(boss?{boss}:{})}}
const add=['Cộng trong phạm vi 1 000','Trừ trong phạm vi 1 000']
const mul=['Bảng nhân','Bảng chia','Bài toán phép nhân','Bài toán phép chia','Chia đều']
const num=['Tìm thành phần chưa biết','Quy luật dãy số','Làm tròn số']
const large=['Cộng số có nhiều chữ số','Cộng trong phạm vi 100 000','Trừ trong phạm vi 100 000','Nhân số có nhiều chữ số','Chia có dư']
const shape=['Chu vi','Diện tích','Chu vi hình vuông','Diện tích hình vuông']
const real=['Đo độ dài','Tiền Việt Nam','Bài toán hai bước']
const enAdd=['English · Addition','English · Subtraction'],enMul=['English · Multiplication','English · Division'],enWord=['English · Từ vựng Toán']
export const ZONES:readonly Zone[]=[
 {id:'numbers',name:'Làng Số Học',icon:'🏡',stages:[stage('n1','numbers','Cộng và trừ',add,enAdd),stage('n2','numbers','Tìm số và quy luật',num,enAdd)]},
 {id:'forest',name:'Rừng Nhân Chia',icon:'🌳',stages:[stage('f1','forest','Bảng nhân và bảng chia',mul.slice(0,2),enMul),stage('f2','forest','Chia nhóm và nhân đều',mul.slice(2),enMul),stage('boss1','forest','Vệ Binh Số Học',[...add,...num,...mul],[...enAdd,...enMul],'stone')]},
 {id:'mountain',name:'Núi Số Lớn',icon:'⛰️',stages:[stage('m1','mountain','Cộng trừ số lớn',large.slice(0,3),enAdd),stage('m2','mountain','Nhân và chia số lớn',large.slice(3),enMul)]},
 {id:'geometry',name:'Thành Phố Hình Học',icon:'🏰',stages:[stage('g1','geometry','Chu vi các hình',['Chu vi','Chu vi hình vuông'],enWord),stage('g2','geometry','Diện tích các hình',['Diện tích','Diện tích hình vuông'],enWord),stage('boss2','geometry','Bão Tố Phép Tính',[...large,...shape],[...enAdd,...enMul,...enWord],'storm')]},
 {id:'market',name:'Chợ Toán Vui',icon:'🛍️',stages:[stage('r1','market','Đo lường và tiền',['Đo độ dài','Tiền Việt Nam'],enWord),stage('r2','market','Bài toán hai bước',['Bài toán hai bước'],enAdd)]},
 {id:'world',name:'Đảo Hội Nhập',icon:'🌏',stages:[stage('w1','world','Math in English',[...add,...mul],[...enAdd,...enMul]),stage('w2','world','Ôn tập tổng hợp',[...add,...mul,...num,...large,...shape,...real],[...enAdd,...enMul,...enWord]),stage('boss3','world','Robot Đại Thử Thách',[...add,...mul,...num,...large,...shape,...real],[...enAdd,...enMul,...enWord],'zero')]}
]
export const STAGES=ZONES.flatMap(z=>z.stages)
export const ADVENTURE_KEY='quiz-clash-grade3-adventure-v1'
export interface StageRecord {stars:number;attempts:number;bestCorrect:number;bestTotal:number}
export type Progress=Readonly<Record<string,StageRecord>>
export function isUnlocked(progress:Progress,id:string):boolean{
 const i=STAGES.findIndex(s=>s.id===id)
 return i>=0&&(i===0||STAGES.slice(0,i).every(s=>(progress[s.id]?.stars??0)>0))
}
export function decodeProgress(raw:string|null):Progress {
 try {
  const data:unknown=JSON.parse(raw??'{}')
  if(!data||typeof data!=='object'||Array.isArray(data))return {}
  const result:Record<string,StageRecord>={}
  for(const stage of STAGES){
   const v=(data as Record<string,unknown>)[stage.id]
   if(!v||typeof v!=='object')continue
   const r=v as StageRecord
   if(![r.stars,r.attempts,r.bestCorrect,r.bestTotal].every(Number.isSafeInteger)||r.stars<0||r.stars>3||r.attempts<1||r.bestCorrect<0||r.bestTotal<1||r.bestCorrect>r.bestTotal)continue
   if(!isUnlocked(result,stage.id))continue
   result[stage.id]={stars:r.stars,attempts:r.attempts,bestCorrect:r.bestCorrect,bestTotal:r.bestTotal}
  }
  return result
 }catch{return {}}
}
export function starsFor(correct:number,total:number,won=true):number{
 if(!won||!Number.isInteger(correct)||!Number.isInteger(total)||total<=0||correct<0||correct>total)return 0
 const ratio=correct/total
 return ratio===1?3:ratio>=.8?2:ratio>=.6?1:0
}
export function recordStage(progress:Progress,id:string,correct:number,total:number,won=true):Progress{
 if(!isUnlocked(progress,id)||!Number.isInteger(correct)||!Number.isInteger(total)||total<=0||correct<0||correct>total)return progress
 const old=progress[id],stars=starsFor(correct,total,won)
 // Boss victory is required; an actual victory always grants at least one star.
 const earned=STAGES.find(s=>s.id===id)?.boss&&won?Math.max(1,stars):stars
 const better=!old||earned>old.stars||(earned===old.stars&&correct/total>old.bestCorrect/old.bestTotal)
 return {...progress,[id]:{stars:Math.max(old?.stars??0,earned),attempts:(old?.attempts??0)+1,bestCorrect:better?correct:old.bestCorrect,bestTotal:better?total:old.bestTotal}}
}
export function stats(progress:Progress){return {stars:STAGES.reduce((n,s)=>n+(progress[s.id]?.stars??0),0),cleared:STAGES.filter(s=>(progress[s.id]?.stars??0)>0).length,bosses:STAGES.filter(s=>s.boss&&(progress[s.id]?.stars??0)>0).length}}
export function stagePool(stage:Stage):readonly Question[]{
 const vi=MIXED.questions.filter(q=>!q.speechText&&stage.tags.includes(q.tag??''))
 const en=MIXED.questions.filter(q=>q.speechText&&stage.english.includes(q.tag??'')&&(!stage.english.includes('English · Từ vựng Toán')||stage.zone!=='geometry'||/circle|square|triangle|rectangle/.test(q.stem)))
 return [...vi,...en]
}
function sample(pool:readonly Question[],size:number,seed:number,id:string):QuestionOccurrence[]{
 let deck=createDeck(seed,'P1');const result:QuestionOccurrence[]=[]
 for(let i=0;i<Math.min(size,pool.length);i++){const d=drawQuestion(deck,pool,id,'P1');result.push(d.current);deck=d.deck}
 return result
}
export function createStageQuestions(stage:Stage,seed:number):QuestionOccurrence[]{
 const pool=stagePool(stage),vi=pool.filter(q=>!q.speechText),en=pool.filter(q=>q.speechText)
 const count=stage.id==='w1'?2:1
 const questions=[...sample(vi,5-count,seed,stage.id+'-vi'),...sample(en,count,seed^0x71a9,stage.id+'-en')]
 // seeded rotation avoids always placing English last; tokens remain unique.
 const rotate=(seed>>>0)%questions.length
 return [...questions.slice(rotate),...questions.slice(0,rotate)]
}
export interface QuizRun {questions:readonly QuestionOccurrence[];index:number;answers:readonly Choice[]}
export function answerStage(run:QuizRun,token:string,choice:Choice):QuizRun{
 const current=run.questions[run.index]
 if(!current||current.token!==token||run.answers.length!==run.index||!Number.isInteger(choice)||choice<0||choice>3)return run
 return {...run,answers:[...run.answers,choice]}
}
export function nextStageQuestion(run:QuizRun,token:string):QuizRun{
 if(run.questions[run.index]?.token!==token||run.answers.length!==run.index+1)return run
 return {...run,index:run.index+1}
}
export function correctCount(run:QuizRun){return run.answers.filter((a,i)=>a===run.questions[i]?.correctIndex).length}
