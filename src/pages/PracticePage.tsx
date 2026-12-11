// Copyright (c) 2026 lhong. CC BY-NC-SA 4.0.
// Vietnamese educational adaptation.
import { useRef,useState } from 'react'
import { BUILTIN_BANKS } from '../data/builtinBanks'
import { createDeck, drawQuestion } from '../engine/questionDeck'
import type { Choice, QuestionOccurrence,Question } from '../engine/battleTypes'
import {learningSessionId,recordOccurrence} from '../storage/learningStore'
import './practice.css'

function hintFor(tag:string|undefined):string {
 const t=tag??''
 if(/English/.test(t))return 'Đọc từ khóa tiếng Anh và phần gợi ý tiếng Việt. Plus: cộng; minus: trừ; times: nhân; divided by: chia.'
 if(/Diện tích/.test(t))return 'Tìm số ô vuông đơn vị: lấy chiều dài nhân chiều rộng (hình vuông có hai cạnh bằng nhau).'
 if(/Chu vi/.test(t))return 'Tính tổng độ dài tất cả các cạnh.'
 if(/Làm tròn/.test(t))return 'Xét hàng đơn vị: dưới 5 thì làm tròn xuống; từ 5 trở lên thì làm tròn lên.'
 if(/Tìm thành phần/.test(t))return 'Dùng phép tính ngược để tìm số còn thiếu.'
 if(/Đo độ dài/.test(t))return 'Nhớ: 1 cm = 10 mm.'
 if(/Quy luật/.test(t))return 'So sánh hai số liên tiếp để tìm quy luật.'
 if(/hai bước/.test(t))return 'Xác định việc cần tính trước, rồi dùng kết quả để tính tiếp.'
 if(/Chia/.test(t))return 'Chia thành các nhóm bằng nhau. Có thể dùng bảng nhân để kiểm tra.'
 if(/Nhân|nhân|Tiền/.test(t))return 'Cộng các nhóm bằng nhau hoặc dùng phép nhân.'
 return 'Đọc kỹ đề, xác định phép tính và kiểm tra kết quả trước khi chọn.'
}
export function PracticePage({onBack,learning}:{onBack:()=>void;learning?:{title:string;questions:readonly Question[];source:'review'|'adaptive'}}){
 const sessionId=useRef('')
 const answeredTokens=useRef(new Set<string>())
 const usedHint=useRef(false)
 const [bankId,setBankId]=useState('grade3-mixed')
 const [topic,setTopic]=useState('')
 const [level,setLevel]=useState('')
 const [session,setSession]=useState<QuestionOccurrence[]>([])
 const [index,setIndex]=useState(0)
 const [chosen,setChosen]=useState<Choice|null>(null)
 const [showHint,setShowHint]=useState(false)
 const [answers,setAnswers]=useState<readonly {q:QuestionOccurrence;choice:Choice}[]>([])
 const bank=BUILTIN_BANKS.find(b=>b.id===bankId)??BUILTIN_BANKS[0]!
 const topics=[...new Set(bank.questions.map(q=>q.tag??'Khác'))].sort()
 const pool=learning?.questions??bank.questions.filter(q=>(!topic||(q.tag??'Khác')===topic)&&(!level||(q.difficulty??'easy')===level))
 const current=session[index]
 const finished=session.length>0&&index===session.length
 const score=answers.filter(a=>a.choice===a.q.correctIndex).length
 const wrong=answers.filter(a=>a.choice!==a.q.correctIndex)
 const reset=()=>{setSession([]);setAnswers([]);setIndex(0);setChosen(null);setShowHint(false)}
 const start=()=>{
  if(!pool.length)return
  sessionId.current=learningSessionId();answeredTokens.current.clear();usedHint.current=false
  let deck=createDeck(crypto.getRandomValues(new Uint32Array(1))[0]!,'P1')
  const items:QuestionOccurrence[]=[]
  for(let i=0;i<Math.min(10,pool.length);i++){const draw=drawQuestion(deck,pool,'practice','P1');items.push(draw.current);deck=draw.deck}
  setSession(items);setAnswers([]);setIndex(0);setChosen(null);setShowHint(false)
 }
 const answer=(choice:Choice)=>{
  if(!current||chosen!==null||answeredTokens.current.has(current.token))return
  answeredTokens.current.add(current.token)
  recordOccurrence(sessionId.current+'/'+current.token,learning?.source??'practice',current,choice,usedHint.current)
  setChosen(choice);setAnswers(prev=>[...prev,{q:current,choice}])
 }
 return <main className="page-shell grade3-practice">
  <header className="grade3-practice-header"><button className="secondary-button" onClick={onBack}>← {learning?'Hồ sơ học tập':'Trang chủ'}</button><span>TOÁN 3 · LUYỆN TẬP</span></header>
  <section className="grade3-practice-card">
   <h1>{learning?.title??'Phòng luyện tập'}</h1><p>Không tính giờ · Gợi ý từng bước · Học từ câu sai</p>
   {!session.length&&<>
    {!learning&&<><label>Bộ câu hỏi<select value={bankId} onChange={e=>{setBankId(e.target.value);setTopic('')}}>{BUILTIN_BANKS.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
    <label>Chủ đề<select value={topic} onChange={e=>setTopic(e.target.value)}><option value="">Tất cả chủ đề</option>{topics.map(t=><option key={t}>{t}</option>)}</select></label>
    <label>Độ khó<select value={level} onChange={e=>setLevel(e.target.value)}><option value="">Tất cả</option><option value="easy">Cơ bản</option><option value="normal">Vận dụng</option><option value="hard">Thử thách</option></select></label></>}
    <p>{pool.length} câu phù hợp · Mỗi lượt tối đa 10 câu.</p>
    <button className="primary-button" disabled={!pool.length} onClick={start}>Bắt đầu luyện tập</button>
   </>}
   {current&&<><p>Câu {index+1}/{session.length} · Đúng {score}</p><progress max={session.length} value={index}/><h2>{current.question.stem}</h2>
    <div className="grade3-practice-options">{current.shown.map((opt,i)=><button key={i} className="secondary-button" data-result={chosen===null?'':i===current.correctIndex?'correct':i===chosen?'wrong':''} disabled={chosen!==null} onClick={()=>answer(i as Choice)}>{'ABCD'[i]}. {opt}</button>)}</div>
    {chosen===null&&<><button className="secondary-button" onClick={()=>{usedHint.current=true;setShowHint(v=>!v)}}>{showHint?'Ẩn gợi ý':'💡 Xem gợi ý'}</button>{showHint&&<p role="status">{hintFor(current.question.tag)}</p>}</>}
    {chosen!==null&&<div aria-live="polite"><h3>{chosen===current.correctIndex?'Chính xác!':'Chưa chính xác, cùng xem cách giải nhé!'}</h3><p>Đáp án: {current.shown[current.correctIndex]}</p><p>{current.question.explanation}</p><button className="primary-button" onClick={()=>{setIndex(i=>i+1);setChosen(null);setShowHint(false);usedHint.current=false}}>{index+1===session.length?'Xem kết quả':'Câu tiếp theo'}</button></div>}
   </>}
   {finished&&<><h2>Hoàn thành! {score}/{session.length} câu đúng</h2><p>{wrong.length? 'Cùng xem lại các câu cần ôn nhé.':'Tuyệt vời! Em đã trả lời đúng tất cả.'}</p>{wrong.map(({q,choice})=><article key={q.token}><strong>{q.question.stem}</strong><p>Em chọn: {q.shown[choice]} · Đáp án: {q.shown[q.correctIndex]}</p><p>{q.question.explanation}</p></article>)}<button className="primary-button" onClick={learning?onBack:reset}>{learning?'Về hồ sơ học tập':'Luyện tập tiếp'}</button></>}
  </section>
 </main>
}
