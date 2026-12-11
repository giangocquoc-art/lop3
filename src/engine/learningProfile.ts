// Copyright (c) 2026 lhong. CC BY-NC-SA 4.0.
// Local-only learning evidence; no external AI.
import type {Choice,Difficulty,Question,QuestionOccurrence} from './battleTypes'
import {MIXED} from '../data/builtinBanks'
export const PROFILE_KEY='quiz-clash-grade3-learning-v1'
export const PROFILE_IDS=['1','2','3'] as const
export type ProfileId=typeof PROFILE_IDS[number]
export type Source='practice'|'adventure'|'boss'|'pve'|'review'|'adaptive'
const SOURCES:readonly Source[]=['practice','adventure','boss','pve','review','adaptive']
export const DAY=86400000
export const MAX_RECORDS=5000
export interface Evidence {id:string;at:number;source:Source;question:Question;chosen:Choice;hint:boolean}
export interface ProfileStore {active:ProfileId;profiles:Record<ProfileId,Evidence[]>}
export const emptyStore=():ProfileStore=>({active:'1',profiles:{'1':[],'2':[],'3':[]}})
function isEvidence(x:unknown):x is Evidence{
 if(!x||typeof x!=='object')return false
 const e=x as Evidence,q=e.question
 return typeof e.id==='string'&&e.id.length<=300&&Number.isFinite(e.at)&&e.at>=0&&SOURCES.includes(e.source)&&typeof e.hint==='boolean'&&Number.isInteger(e.chosen)&&e.chosen>=0&&e.chosen<=3&&!!q&&typeof q.id==='string'&&typeof q.stem==='string'&&Array.isArray(q.options)&&q.options.length===4&&q.options.every(v=>typeof v==='string')&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<=3&&(q.tag===undefined||typeof q.tag==='string')&&(q.explanation===undefined||typeof q.explanation==='string')&&(q.difficulty===undefined||['easy','normal','hard'].includes(q.difficulty))
}
export function decodeStore(raw:string|null):ProfileStore{
 try{
 const v=JSON.parse(raw??'null') as Partial<ProfileStore>|null
 const result=emptyStore()
 if(!v||typeof v!=='object')return result
 if(PROFILE_IDS.includes(v.active as ProfileId))result.active=v.active as ProfileId
 for(const id of PROFILE_IDS){
 const records=v.profiles?.[id]
 if(Array.isArray(records)){const seen=new Set<string>();result.profiles[id]=records.filter(isEvidence).filter(e=>{if(seen.has(e.id))return false;seen.add(e.id);return true}).slice(-MAX_RECORDS)}
 }
 return result
 }catch{return emptyStore()}
}
export function appendEvidence(store:ProfileStore,e:Evidence):ProfileStore{
 if(!isEvidence(e)||store.profiles[store.active].some(x=>x.id===e.id))return store
 return {...store,profiles:{...store.profiles,[store.active]:[...store.profiles[store.active],e].slice(-MAX_RECORDS)}}
}
export function occurrenceEvidence(id:string,source:Source,q:QuestionOccurrence,choice:Choice,hint=false,at=Date.now()):Evidence{
 const chosen=q.question.options.indexOf(q.shown[choice]) as Choice
 return {id,source,at,question:q.question,chosen,hint}
}
export const questionKey=(q:Question)=>JSON.stringify([q.stem.trim().replace(/\s+/g,' '),q.options[q.answer]])
export const correct=(e:Evidence)=>e.chosen===e.question.answer
export const topicOf=(e:Evidence)=>e.question.tag?.trim()||'Chủ đề khác'
export interface Topic {tag:string;total:number;correct:number;independent:number;recent:number;level:'new'|'review'|'building'|'strong';difficulty:Difficulty}
export function topicsOf(records:readonly Evidence[]):Topic[]{
 const groups=new Map<string,Evidence[]>()
 for(const e of records){const tag=topicOf(e);const arr=groups.get(tag)??[];arr.push(e);groups.set(tag,arr)}
 return [...groups].map(([tag,arr]):Topic=>{
 const recent=arr.slice(-10),n=recent.filter(e=>correct(e)&&!e.hint).length,ratio=n/recent.length
 return {tag,total:arr.length,correct:arr.filter(correct).length,independent:arr.filter(e=>correct(e)&&!e.hint).length,recent:ratio,level:arr.length<5?'new':ratio<.6?'review':ratio<.8?'building':'strong',difficulty:arr.length<5||ratio<.6?'easy':ratio<.8?'normal':'hard'}
 }).sort((a,b)=>a.recent-b.recent||b.total-a.total||a.tag.localeCompare(b.tag,'vi'))
}
export interface ReviewItem {key:string;question:Question;wrongCount:number;streak:number;due:number;last:number}
export function reviewItems(records:readonly Evidence[]):ReviewItem[]{
 const items=new Map<string,ReviewItem>()
 for(const e of records){
 const key=questionKey(e.question),old=items.get(key)
 if(!correct(e))items.set(key,{key,question:e.question,wrongCount:(old?.wrongCount??0)+1,streak:0,due:e.at,last:e.at})
 else if(old&&!e.hint&&e.at>=old.due){const streak=Math.min(4,old.streak+1);items.set(key,{...old,question:e.question,streak,due:e.at+([1,3,7,14][streak-1]??14)*DAY,last:e.at})}
 }
 return [...items.values()].sort((a,b)=>a.due-b.due||b.wrongCount-a.wrongCount)
}
export function dueReviews(records:readonly Evidence[],now=Date.now()){return reviewItems(records).filter(x=>x.due<=now)}
export function recommendation(records:readonly Evidence[]){
 const topics=topicsOf(records),available=new Set(MIXED.questions.map(q=>q.tag))
 const topic=topics.find(t=>available.has(t.tag)&&t.level!=='strong')??topics.find(t=>available.has(t.tag))
 const tag=topic?.tag??'Cộng trong phạm vi 1 000',difficulty=topic?.difficulty??'easy'
 const all=MIXED.questions.filter(q=>q.tag===tag),matching=all.filter(q=>(q.difficulty??'easy')===difficulty)
 const pool=matching.length>=5?matching:all,recent=new Set(records.slice(-30).map(e=>questionKey(e.question))),fresh=pool.filter(q=>!recent.has(questionKey(q)))
 return {tag,difficulty:matching.length>=5?difficulty:null,pool:fresh.length>=5?fresh:pool}
}
export function dayKey(at:number){const d=new Date(at);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
export function dailyStats(records:readonly Evidence[],now=Date.now()){
 return Array.from({length:7},(_,i)=>{const date=new Date(now);date.setDate(date.getDate()-6+i);const key=dayKey(date.getTime()),rows=records.filter(e=>dayKey(e.at)===key);return {key,label:date.getDate()+'/'+(date.getMonth()+1),total:rows.length,correct:rows.filter(correct).length}})
}
