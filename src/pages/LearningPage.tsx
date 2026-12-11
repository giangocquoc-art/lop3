// Copyright (c) 2026 lhong. CC BY-NC-SA 4.0.
import {useState} from 'react'
import {PROFILE_IDS,correct,topicsOf,reviewItems,dueReviews,recommendation,dailyStats} from '../engine/learningProfile'
import {readLearning,selectProfile,clearProfile,learningSaved} from '../storage/learningStore'
import {PracticePage} from './PracticePage'
import type {Question} from '../engine/battleTypes'
import './learning.css'
const labels={new:'Chưa đủ dữ liệu',review:'Cần ôn tập',building:'Đang củng cố',strong:'Tiến bộ tốt'}
const difficultyLabels={easy:'Cơ bản',normal:'Vận dụng',hard:'Thử thách'}
export function LearningPage({onBack}:{onBack:()=>void}){
 const [store,setStore]=useState(readLearning)
 const [study,setStudy]=useState<{title:string;questions:readonly Question[];source:'review'|'adaptive'}|null>(null)
 const [confirmClear,setConfirmClear]=useState(false)
 const rows=store.profiles[store.active],topics=topicsOf(rows),reviews=reviewItems(rows),due=dueReviews(rows),rec=recommendation(rows),days=dailyStats(rows)
 const total=rows.length,good=rows.filter(correct).length,independent=rows.filter(e=>correct(e)&&!e.hint).length
 if(study)return <PracticePage learning={study} onBack={()=>{setStudy(null);setStore(readLearning())}}/>
 return <main className="page-shell learning-page">
 <header className="learning-header"><button className="secondary-button" onClick={onBack}>← Trang chủ</button><span>ĐẤU TRÍ · HỒ SƠ HỌC TẬP</span></header>
 <section className="learning-card"><h1>Hành trình tiến bộ của em</h1><p>Chọn hồ sơ trước khi chơi. Không cần tên thật hay tài khoản.</p>
 <div className="learning-profiles">{PROFILE_IDS.map(id=><button key={id} className="secondary-button" aria-pressed={store.active===id} onClick={()=>{setStore(selectProfile(id));setConfirmClear(false)}}>Hồ sơ {id}</button>)}</div>
 {!learningSaved()&&<p role="status">Không thể lưu dữ liệu trên trình duyệt; kết quả hiện chỉ giữ trong phiên.</p>}
 <div className="learning-metrics"><div><span>Đã trả lời</span><strong>{total}</strong></div><div><span>Tỷ lệ đúng</span><strong>{total?Math.round(good/total*100)+'%':'—'}</strong></div><div><span>Đúng không gợi ý</span><strong>{independent}</strong></div><div><span>Câu đến hạn ôn</span><strong>{due.length}</strong></div></div>
 </section>
 <section className="learning-card"><h2>Gợi ý học hôm nay</h2><div className="learning-recommend"><div><strong>{rec.tag}</strong><p>{rec.difficulty?difficultyLabels[rec.difficulty]:'Mức có sẵn trong bộ câu hỏi'} · {rec.pool.length} câu phù hợp</p><p>{total?'Ưu tiên chủ đề còn cần củng cố dựa trên kết quả gần đây.':'Bắt đầu từ kiến thức cơ bản để làm quen.'}</p></div><button className="primary-button" disabled={!rec.pool.length} onClick={()=>setStudy({title:'Bài tập đề xuất · '+rec.tag,questions:rec.pool,source:'adaptive'})}>Luyện ngay</button></div>
 <div className="learning-recommend"><div><strong>Ôn tập ngắt quãng</strong><p>{due.length} câu đến hạn · sau mỗi lần ôn đúng, tăng khoảng cách 1, 3, 7, 14 ngày.</p></div><button className="primary-button" disabled={!due.length} onClick={()=>setStudy({title:'Ôn câu đến hạn',questions:due.slice(0,10).map(r=>r.question),source:'review'})}>Ôn ngay</button></div></section>
 <section className="learning-card"><h2>Kết quả theo chủ đề</h2><p>Chỉ số tham khảo dựa trên tối đa 10 câu gần nhất của mỗi chủ đề; cần ít nhất 5 lượt trả lời để phân nhóm.</p>{topics.length===0?<p>Chưa có dữ liệu. Hãy thử luyện tập hoặc phiêu lưu.</p>:<div className="learning-topics">{topics.map(t=><article key={t.tag}><div><strong>{t.tag}</strong><span>{labels[t.level]}</span></div><progress max={1} value={t.recent} aria-label={t.tag+' tỷ lệ đúng không gợi ý gần đây'}/><p>{t.correct}/{t.total} đúng · gần đây {Math.round(t.recent*100)}% đúng không gợi ý</p></article>)}</div>}</section>
 <section className="learning-card"><h2>7 ngày gần nhất</h2><div className="learning-days">{days.map(d=><div key={d.key}><span>{d.correct}/{d.total}</span><div className="learning-bar"><i style={{height:(d.total?d.correct/d.total*100:0)+'%'}}/></div><small>{d.label}</small></div>)}</div><p>Đúng / tổng câu mỗi ngày; cột thể hiện tỷ lệ đúng.</p></section>
 <section className="learning-card"><h2>Sổ tay câu sai</h2><p>{reviews.length} câu từng sai · {due.length} câu đến hạn. Các câu giống nhau giữa các bộ được gộp lại.</p>{reviews.length===0?<p>Chưa có câu cần ôn.</p>:<div className="learning-wrong">{reviews.slice(0,50).map(r=><details key={r.key}><summary>{r.question.stem} · sai {r.wrongCount} lần</summary><p>Đáp án: {r.question.options[r.question.answer]}</p><p>{r.question.explanation}</p><p>{r.due<=Date.now()?'Đến hạn ôn': 'Ôn lại ngày '+new Date(r.due).toLocaleDateString('vi-VN')} · {r.streak}/4 lần ôn đúng</p></details>)}{reviews.length>50&&<p>Hiển thị 50 câu ưu tiên theo ngày ôn.</p>}</div>}</section>
 <section className="learning-card"><h2>Dữ liệu trên thiết bị</h2><p>Lưu tối đa 5.000 lượt trả lời gần nhất mỗi hồ sơ (tùy dung lượng trình duyệt). Ghi nhận luyện tập, phiêu lưu, Boss và người chơi khi đấu AI; không ghi nhận PVP để tránh trộn hai người. Hồ sơ không đồng bộ giữa thiết bị. Tiến trình bản đồ vẫn dùng chung trên trình duyệt.</p>
 {confirmClear?<div className="learning-profiles"><button className="secondary-button" onClick={()=>{setStore(clearProfile());setConfirmClear(false)}}>Xác nhận xóa lịch sử hồ sơ {store.active}</button><button className="secondary-button" onClick={()=>setConfirmClear(false)}>Hủy</button></div>:<button className="secondary-button" onClick={()=>setConfirmClear(true)}>Xóa lịch sử hồ sơ này</button>}</section>
 </main>
}
