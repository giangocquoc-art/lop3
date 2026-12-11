// Copyright (c) 2026 lhong. CC BY-NC-SA 4.0.
// Vietnamese educational adaptation: turn-based, untimed mathematics boss.
import type { CharacterId, Choice, DeckState, Question, QuestionOccurrence } from './battleTypes'
import { createDeck, drawQuestion } from './questionDeck'
export const BOSSES = [
 {id:'stone',name:'Vệ Binh Số Học',sprite:'aegis',hp:480,turns:24,baseDamage:18,period:4,description:'Cơ bản · Phá khiên bằng câu trả lời đúng'},
 {id:'storm',name:'Bão Tố Phép Tính',sprite:'gale',hp:640,turns:28,baseDamage:22,period:3,description:'Vận dụng · Ngăn đòn tích lực của Boss'},
 {id:'zero',name:'Robot Đại Thử Thách',sprite:'zero-x',hp:800,turns:32,baseDamage:25,period:3,description:'Thử thách · Kết hợp khiên và tuyệt chiêu'},
] as const
export type BossId = typeof BOSSES[number]['id']
export type BossPattern = 'normal'|'guard'|'charge'|'recover'
export const SKILLS:Record<CharacterId,{name:string;damage:number;heal:number;shield:boolean}> = {
 astra:{name:'Tinh Vân Bùng Nổ',damage:150,heal:0,shield:false},
 gale:{name:'Thanh Minh Tuyệt Ảnh',damage:130,heal:15,shield:false},
 ignis:{name:'Xích Diễm Thăng Long',damage:160,heal:0,shield:false},
 aegis:{name:'Pháo điện từ Thiên Khung',damage:105,heal:0,shield:true},
 'zero-x':{name:'Quá tải độ không',damage:140,heal:10,shield:false},
 spark:{name:'Liên kích siêu quang',damage:115,heal:30,shield:false},
}
export const PLAYER_MAX_HP=100
export const CHARGE_MAX=4
export interface BossState {
 readonly bossId:BossId; readonly character:CharacterId; readonly hp:number; readonly bossHp:number;
 readonly turn:number; readonly combo:number; readonly bestCombo:number; readonly shield:boolean;
 readonly charge:number; readonly correct:number; readonly answered:number; readonly ults:number;
 readonly deck:DeckState; readonly current:QuestionOccurrence; readonly questions:readonly Question[];
 readonly selected:Choice|null; readonly wrong:readonly {question:QuestionOccurrence;choice:Choice}[];
 readonly status:'playing'|'won'|'lost'; readonly message:string; readonly matchId:string;
}
export function bossSpec(id:BossId){return BOSSES.find(b=>b.id===id)??BOSSES[0]}
export function bossPhase(s:BossState):1|2|3{
 const fraction=s.bossHp/bossSpec(s.bossId).hp
 return fraction>2/3?1:fraction>1/3?2:3
}
export function bossPattern(s:BossState):BossPattern{
 const phase=bossPhase(s), spec=bossSpec(s.bossId)
 if(s.turn%spec.period===0)return 'charge'
 if(s.turn%3===1&&phase>=2)return 'guard'
 if(s.turn%5===0&&phase===3)return 'recover'
 return 'normal'
}
export function createBoss(bossId:BossId,character:CharacterId,questions:readonly Question[],seed:number):BossState{
 if(questions.length<4)throw new Error('Cần ít nhất bốn câu hỏi')
 const matchId='boss-'+seed
 const d=drawQuestion(createDeck(seed,'P1'),questions,matchId,'P1')
 return {bossId,character,hp:PLAYER_MAX_HP,bossHp:bossSpec(bossId).hp,turn:1,combo:0,bestCombo:0,shield:false,charge:0,correct:0,answered:0,ults:0,deck:d.deck,current:d.current,questions,selected:null,wrong:[],status:'playing',message:'Chọn đáp án đúng để tấn công!',matchId}
}
export type BossAction={type:'answer';token:string;choice:Choice}|{type:'next';token:string}|{type:'ultimate';token:string}
function statusOf(s:BossState):BossState['status'] {
 return s.bossHp===0?'won':s.hp===0?'lost':'playing'
}
export function bossReducer(s:BossState,a:BossAction):BossState{
 if(s.status!=='playing'||a.token!==s.current.token)return s
 const spec=bossSpec(s.bossId)
 if(a.type==='next'){
  if(s.selected===null)return s
  if(s.turn>=spec.turns)return {...s,status:'lost',message:'Hết lượt. Ôn lại các câu sai rồi thử lại nhé!'}
  const draw=drawQuestion(s.deck,s.questions,s.matchId,'P1')
  return {...s,turn:s.turn+1,selected:null,deck:draw.deck,current:draw.current,message:'Chọn đáp án đúng để ra đòn.'}
 }
 if(a.type==='ultimate'){
  if(s.selected===null||s.charge!==CHARGE_MAX)return s
  const skill=SKILLS[s.character]
  const next={...s,bossHp:Math.max(0,s.bossHp-skill.damage),hp:Math.min(PLAYER_MAX_HP,s.hp+skill.heal),shield:s.shield||skill.shield,charge:0,ults:s.ults+1,message:skill.name+'! −'+skill.damage+' năng lượng Boss.'}
  return {...next,status:statusOf(next)}
 }
 if(s.selected!==null||!Number.isInteger(a.choice)||a.choice<0||a.choice>3)return s
 const correct=a.choice===s.current.correctIndex
 const pattern=bossPattern(s),phase=bossPhase(s)
 if(correct){
  const combo=s.combo+1
  const damage=50+(combo%3===0?25:0)+(pattern==='guard'?20:pattern==='charge'?15:pattern==='recover'?10:0)
  const next={...s,selected:a.choice,bossHp:Math.max(0,s.bossHp-damage),combo,bestCombo:Math.max(s.bestCombo,combo),shield:s.shield||combo%3===0,charge:Math.min(CHARGE_MAX,s.charge+1),correct:s.correct+1,answered:s.answered+1,message:(pattern==='guard'?'Phá khiên! ':pattern==='charge'?'Chặn đòn tích lực! ':pattern==='recover'?'Ngăn hồi năng lượng! ':'Chính xác! ')+(combo%3===0?'Combo 3: tạo khiên! ':'')+'−'+damage+' năng lượng Boss.'}
  return {...next,status:statusOf(next)}
 }
 const damage=spec.baseDamage+(pattern==='charge'?12:0)+(phase-1)*3
 const healed=pattern==='recover'?Math.min(spec.hp,s.bossHp+30):s.bossHp
 const next={...s,selected:a.choice,hp:Math.max(0,s.hp-(s.shield?0:damage)),bossHp:healed,shield:false,combo:0,answered:s.answered+1,wrong:[...s.wrong,{question:s.current,choice:a.choice}],message:s.shield?'Khiên đã bảo vệ em. Cùng xem lời giải!':'Boss phản công. Cùng xem lời giải và cố gắng ở câu sau!'}
 return {...next,status:statusOf(next)}
}
