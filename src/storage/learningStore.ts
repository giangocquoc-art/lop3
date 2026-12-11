// Copyright (c) 2026 lhong. CC BY-NC-SA 4.0.
import {PROFILE_KEY,appendEvidence,decodeStore,emptyStore,occurrenceEvidence} from '../engine/learningProfile'
import type {Evidence,ProfileId,ProfileStore,Source} from '../engine/learningProfile'
import type {Choice,QuestionOccurrence} from '../engine/battleTypes'
let memory=emptyStore()
let available=true
export function readLearning():ProfileStore{
 try{const raw=localStorage.getItem(PROFILE_KEY);if(available)memory=decodeStore(raw);return memory}catch{available=false;return memory}
}
function write(next:ProfileStore){memory=next;try{localStorage.setItem(PROFILE_KEY,JSON.stringify(next));available=true}catch{available=false}return next}
export function learningSaved(){return available}
export function selectProfile(active:ProfileId){return write({...readLearning(),active})}
export function clearProfile(){const s=readLearning();return write({...s,profiles:{...s.profiles,[s.active]:[]}})}
export function recordEvidence(e:Evidence){const s=readLearning(),next=appendEvidence(s,e);if(next!==s)write(next)}
export function recordOccurrence(id:string,source:Source,q:QuestionOccurrence,choice:Choice,hint=false){recordEvidence(occurrenceEvidence(id,source,q,choice,hint))}
export function learningSessionId(){return typeof crypto.randomUUID==='function'?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(36)).join('-')}
