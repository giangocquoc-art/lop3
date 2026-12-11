// Copyright (c) 2026 lhong. CC BY-NC-SA 4.0.
import {useRef,useState} from 'react'
import {BUILTIN_BANKS} from '../data/builtinBanks'
import {CHARACTERS,spriteUrl} from '../data/characters'
import {CHARACTER_IDS} from '../engine/battleTypes'
import type {CharacterId,Choice,Question} from '../engine/battleTypes'
import {BOSSES,CHARGE_MAX,PLAYER_MAX_HP,SKILLS,bossPhase,bossPattern,bossReducer,bossSpec,createBoss} from '../engine/bossEngine'
import type {BossId,BossState} from '../engine/bossEngine'
import {learningSessionId,recordOccurrence} from '../storage/learningStore'
import './boss.css'
const patternText={normal:'Boss đang quan sát. Trả lời đúng để tấn công.',guard:'Boss dựng khiên! Trả lời đúng để phá khiên và nhận thêm sức mạnh.',charge:'Boss đang tích lực! Trả lời đúng để chặn đòn và phản công.',recover:'Boss chuẩn bị hồi năng lượng. Trả lời đúng để ngăn chặn.'} as const
export function BossPage({onBack,adventure}:{onBack:()=>void;adventure?:{boss:BossId;questions:readonly Question[];onFinish:(correct:number,total:number,won:boolean)=>void}}){
 const sessionId=useRef('')
 const answeredTokens=useRef(new Set<string>())
 const [boss,setBoss]=useState<BossId>(adventure?.boss??'stone')
 const [character,setCharacter]=useState<CharacterId>('astra')
 const [bankId,setBankId]=useState('grade3-mixed')
 const [state,setState]=useState<BossState|null>(null)
 const bank=BUILTIN_BANKS.find(b=>b.id===bankId)??BUILTIN_BANKS[0]!
 const start=()=>{sessionId.current=learningSessionId();answeredTokens.current.clear();setState(createBoss(boss,character,adventure?.questions??bank.questions,crypto.getRandomValues(new Uint32Array(1))[0]!))}
 const spec=state?bossSpec(state.bossId):bossSpec(boss)
 return <main className="page-shell boss-page">
  <header className="boss-header"><button className="secondary-button" onClick={onBack}>← {adventure?'Bản đồ':'Trang chủ'}</button><span>ĐẤU TRÍ · BOSS TOÁN HỌC</span></header>
  {!state?<section className="boss-setup"><h1>Thử thách Boss Toán học</h1><p>Giải Toán để ra đòn, tạo khiên và tung tuyệt chiêu. Không giới hạn thời gian mỗi câu.</p>
   <h2>1. {adventure?'Boss của vùng đất':'Chọn thử thách'}</h2><div className="boss-select-grid">{BOSSES.filter(b=>!adventure||b.id===adventure.boss).map(b=><button key={b.id} className="boss-select" aria-pressed={boss===b.id} onClick={()=>setBoss(b.id)}><img src={spriteUrl(b.sprite)} alt="" /><strong>{b.name}</strong><small>{b.description}</small><span>{b.hp} năng lượng · {b.turns} lượt</span></button>)}</div>
   <h2>2. Chọn chiến binh</h2><div className="boss-character-grid">{CHARACTER_IDS.map(id=><button key={id} className="boss-select" aria-pressed={character===id} onClick={()=>setCharacter(id)}><img src={spriteUrl(id)} alt="" /><strong>{CHARACTERS[id].name}</strong><small>{SKILLS[id].damage} sát thương{SKILLS[id].heal?' · hồi '+SKILLS[id].heal:''}{SKILLS[id].shield?' · tạo khiên':''}</small></button>)}</div>
   {!adventure&&<label>3. Bộ câu hỏi<select value={bankId} onChange={e=>setBankId(e.target.value)}>{BUILTIN_BANKS.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>}
   <button className="primary-button" onClick={start}>Bắt đầu vượt ải</button>
  </section>:<section className="boss-game">
   <div className="boss-fighters">
    <article><strong>{CHARACTERS[state.character].name}</strong><span>{state.hp}/{PLAYER_MAX_HP} năng lượng {state.shield?' · Có khiên':''}</span><progress value={state.hp} max={PLAYER_MAX_HP} aria-label="Năng lượng chiến binh"/><img src={spriteUrl(state.character,state.selected===null?'idle':state.selected===state.current.correctIndex?'attack':'hurt')} alt="" /></article>
    <div className="boss-versus"><strong>VS</strong><span>Giai đoạn {bossPhase(state)}/3</span><span>Lượt {state.turn}/{spec.turns}</span></div>
    <article><strong>{spec.name}</strong><span>{state.bossHp}/{spec.hp} năng lượng</span><progress value={state.bossHp} max={spec.hp} aria-label="Năng lượng Boss"/><img src={spriteUrl(spec.sprite,state.selected===null?'idle':state.selected===state.current.correctIndex?'hurt':'attack')} alt="" /></article>
   </div>
   <div className="boss-stats"><span>Combo {state.combo}</span><span>Đúng {state.correct}/{state.answered}</span><span>⚡ Tuyệt chiêu {state.charge}/{CHARGE_MAX}</span></div>
   <div className="boss-question"><p role="status">{state.selected===null?patternText[bossPattern(state)]:state.message}</p>
   <h2>{state.current.question.stem}</h2>
   <div className="boss-options">{state.current.shown.map((opt,i)=><button key={i} className="secondary-button" data-result={state.selected===null?'':i===state.current.correctIndex?'correct':i===state.selected?'wrong':''} disabled={state.selected!==null||state.status!=='playing'} onClick={()=>{if(state.selected!==null||state.status!=='playing'||answeredTokens.current.has(state.current.token))return;answeredTokens.current.add(state.current.token);recordOccurrence(sessionId.current+'/'+state.current.token,'boss',state.current,i as Choice);setState(s=>s?bossReducer(s,{type:'answer',token:state.current.token,choice:i as Choice}):s)}}>{'ABCD'[i]}. {opt}</button>)}</div>
   {state.selected!==null&&<div className="boss-feedback" aria-live="polite"><strong>Đáp án: {state.current.shown[state.current.correctIndex]}</strong><p>{state.current.question.explanation??'Kiểm tra lại phép tính và đáp án.'}</p>
    {state.status==='playing'&&<div className="boss-actions"><button className="primary-button" disabled={state.charge!==CHARGE_MAX} onClick={()=>setState(s=>s?bossReducer(s,{type:'ultimate',token:state.current.token}):s)}>⚡ {SKILLS[state.character].name}</button><button className="secondary-button" onClick={()=>setState(s=>s?bossReducer(s,{type:'next',token:state.current.token}):s)}>{state.turn===spec.turns?'Kết thúc':'Câu tiếp theo →'}</button></div>}
   </div>}
   {state.status!=='playing'&&<section className="boss-summary"><h2>{state.status==='won'?'Vượt ải thành công!':'Cố gắng thêm nhé!'}</h2><p>Đúng {state.correct}/{state.answered} · Combo cao nhất {state.bestCombo} · Tuyệt chiêu {state.ults}</p>
    {state.wrong.length>0&&<details><summary>Ôn lại {state.wrong.length} câu sai</summary>{state.wrong.map(({question:q,choice})=><article key={q.token}><strong>{q.question.stem}</strong><p>Em chọn: {q.shown[choice]} · Đáp án: {q.shown[q.correctIndex]}</p><p>{q.question.explanation}</p></article>)}</details>}
    <div className="boss-actions">{adventure?<button className="primary-button" onClick={()=>adventure.onFinish(state.correct,state.answered,state.status==='won')}>Lưu kết quả và về bản đồ</button>:<><button className="primary-button" onClick={start}>Thử lại</button><button className="secondary-button" onClick={()=>setState(null)}>Chọn thử thách khác</button></>}</div>
   </section>}
   </div><p className="boss-rules">Đúng: +1 năng lượng tuyệt chiêu · Mỗi 3 câu đúng liên tiếp: combo và khiên · 4 năng lượng: tung tuyệt chiêu · Sai: đọc lời giải, không bị trừ thời gian.</p>
  </section>}
 </main>
}
