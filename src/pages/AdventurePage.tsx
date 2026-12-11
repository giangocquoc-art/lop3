// Copyright (c) 2026 lhong. CC BY-NC-SA 4.0.
import {useEffect,useRef,useState} from 'react'
import {ADVENTURE_KEY,ZONES,STAGES,decodeProgress,isUnlocked,recordStage,stats,createStageQuestions,stagePool,answerStage,nextStageQuestion,correctCount,starsFor} from '../engine/adventure'
import type {Stage,QuizRun,Progress} from '../engine/adventure'
import type {Choice} from '../engine/battleTypes'
import {BossPage} from './BossPage'
import {learningSessionId,recordOccurrence} from '../storage/learningStore'
import './adventure.css'
function load():Progress{try{return decodeProgress(localStorage.getItem(ADVENTURE_KEY))}catch{return {}}}
const stars=(n:number)=>'★'.repeat(n)+'☆'.repeat(3-n)
export function AdventurePage({onBack}:{onBack:()=>void}){
 const sessionId=useRef('')
 const answeredTokens=useRef(new Set<string>())
 const [progress,setProgress]=useState<Progress>(load)
 const [persisted,setPersisted]=useState(true)
 const [stage,setStage]=useState<Stage|null>(null)
 const [run,setRun]=useState<QuizRun|null>(null)
 const [saved,setSaved]=useState(false)
 useEffect(()=>{try{localStorage.setItem(ADVENTURE_KEY,JSON.stringify(progress));setPersisted(true)}catch{setPersisted(false)}},[progress])
 const totals=stats(progress)
 const backToMap=()=>{setStage(null);setRun(null);setSaved(false)}
 const start=(s:Stage)=>{
  if(!isUnlocked(progress,s.id))return
  sessionId.current=learningSessionId();answeredTokens.current.clear();setSaved(false);setStage(s)
  if(!s.boss)setRun({questions:createStageQuestions(s,crypto.getRandomValues(new Uint32Array(1))[0]!),index:0,answers:[]})
 }
 const finish=(correct:number,total:number,won=true)=>{
  if(!stage||saved)return
  setProgress(p=>recordStage(p,stage.id,correct,total,won));setSaved(true)
 }
 if(stage?.boss)return <BossPage key={stage.id} onBack={backToMap} adventure={{boss:stage.boss,questions:stagePool(stage),onFinish:(correct,total,won)=>{finish(correct,total,won);backToMap()}}}/>
 const current=run?.questions[run.index]
 const chosen=run?.answers[run.index]
 const done=!!run&&run.index===run.questions.length
 const correct=run?correctCount(run):0
 return <main className="page-shell adventure-page">
  <header className="adventure-header"><button className="secondary-button" onClick={stage?backToMap:onBack}>← {stage?'Bản đồ':'Trang chủ'}</button><span>ĐẤU TRÍ · MATH ADVENTURE</span><strong>★ {totals.stars}/{STAGES.length*3}</strong></header>
  {!persisted&&<p role="status">Thiết bị không cho phép lưu tiến trình. Kết quả chỉ giữ trong phiên này.</p>}
  {!stage&&<><section className="adventure-hero"><h1>Hành trình Toán học</h1><p>Khám phá 6 vùng đất, thu thập sao và mở khóa 3 Boss. Mỗi ải thường có 5 câu; đúng ít nhất 3 câu để đi tiếp.</p><progress max={STAGES.length} value={totals.cleared} aria-label="Tiến trình vượt ải"/><p>{totals.cleared}/{STAGES.length} ải · {totals.bosses}/3 Boss · {totals.stars}/{STAGES.length*3} sao</p></section>
   <section className="adventure-missions" aria-label="Nhiệm vụ"><strong>Nhiệm vụ hành trình</strong><span>{totals.cleared>=1?'✓':'○'} Vượt ải đầu tiên</span><span>{totals.stars>=15?'✓':'○'} Thu thập 15 sao ({Math.min(15,totals.stars)}/15)</span><span>{totals.bosses===3?'✓':'○'} Chinh phục 3 Boss ({totals.bosses}/3)</span></section>
   <div className="adventure-map">{ZONES.map((zone,i)=><section key={zone.id} className="adventure-zone" data-zone={zone.id}><div className="adventure-zone-head"><span className="adventure-zone-icon" aria-hidden="true">{zone.icon}</span><div><small>VÙNG {i+1}</small><h2>{zone.name}</h2></div><span>{zone.stages.reduce((n,s)=>n+(progress[s.id]?.stars??0),0)}/{zone.stages.length*3} ★</span></div><div className="adventure-path">{zone.stages.map((s,j)=>{
    const unlocked=isUnlocked(progress,s.id),record=progress[s.id]
    return <button key={s.id} className="adventure-stage" data-boss={Boolean(s.boss)} disabled={!unlocked} onClick={()=>start(s)} aria-label={s.name+(unlocked?', '+(record?.stars??0)+' sao':', chưa mở khóa')}>
     <span className="adventure-node">{!unlocked?'🔒':s.boss?'⚔':j+1}</span><strong>{s.name}</strong><span className="adventure-stars">{stars(record?.stars??0)}</span><small>{!unlocked?'Chưa mở khóa':record?.stars?'Chơi lại':s.boss?'Đấu Boss':'Bắt đầu'}</small>
    </button>})}</div></section>)}</div>
   <p className="adventure-note">Tiến trình lưu trên trình duyệt này, không cần tài khoản. Các chủ đề được phân nhóm từ ngân hàng hiện có, chưa phải bản đối chiếu từng bài SGK.</p></>}
  {stage&&run&&<section className="adventure-quiz"><h1>{stage.name}</h1>
   {current&&<><p>Câu {run.index+1}/{run.questions.length} · Đúng {correct}</p><progress max={run.questions.length} value={run.index}/><h2>{current.question.stem}</h2><div className="adventure-options">{current.shown.map((opt,i)=><button key={i} className="secondary-button" data-result={chosen===undefined?'':i===current.correctIndex?'correct':i===chosen?'wrong':''} disabled={chosen!==undefined} onClick={()=>{if(answeredTokens.current.has(current.token))return;answeredTokens.current.add(current.token);recordOccurrence(sessionId.current+'/'+current.token,'adventure',current,i as Choice);setRun(r=>r?answerStage(r,current.token,i as Choice):r)}}>{'ABCD'[i]}. {opt}</button>)}</div>
   {chosen!==undefined&&<div className="adventure-feedback" aria-live="polite"><strong>{chosen===current.correctIndex?'Chính xác!':'Cùng xem cách giải nhé!'}</strong><p>{current.question.explanation}</p><button className="primary-button" onClick={()=>{if(run.index===run.questions.length-1){finish(correct,run.questions.length)}setRun(r=>r?nextStageQuestion(r,current.token):r)}}>{run.index===run.questions.length-1?'Nhận kết quả':'Câu tiếp theo →'}</button></div>}</>}
   {done&&<div className="adventure-result"><div className="adventure-big-stars">{stars(starsFor(correct,run.questions.length))}</div><h2>{correct>=3?'Vượt ải thành công!':'Ôn thêm và thử lại nhé!'}</h2><p>Đúng {correct}/{run.questions.length} · {correct>=3?'Đã mở khóa ải tiếp theo':'Cần đúng ít nhất 3 câu'}</p>
    {run.answers.map((a,i)=>a!==run.questions[i]?.correctIndex&&<article key={run.questions[i]!.token}><strong>{run.questions[i]!.question.stem}</strong><p>{run.questions[i]!.question.explanation}</p></article>)}
    <div className="adventure-actions"><button className="primary-button" onClick={backToMap}>Về bản đồ</button><button className="secondary-button" onClick={()=>start(stage)}>Chơi lại</button></div></div>}
  </section>}
 </main>
}
