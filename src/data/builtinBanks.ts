// Copyright (c) 2026 lhong. CC BY-NC-SA 4.0.
// Vietnamese grade 3 educational adaptation.
import type { BankSnapshot, Question, Side, Difficulty, Options } from '../engine/battleTypes'
import { DEFAULT_BANK_IDS } from './builtinBankMeta'
export { DEFAULT_BANK_IDS } from './builtinBankMeta'
type Spec = Omit<Question,'id'>
function num(stem:string,value:number,tag:string,explanation:string,difficulty:Difficulty='easy',speechText?:string):Spec {
 return {stem,options:[String(value),String(value+1),String(value>0?value-1:value+2),String(value+3)],answer:0,tag,explanation,difficulty,...(speechText?{speechText}:{})}
}
function choice(stem:string,options:Options,tag:string,explanation:string,speechText?:string):Spec {
 return {stem,options,answer:0,tag,explanation,difficulty:'easy',...(speechText?{speechText}:{})}
}
const hk1:Spec[]=[], hk2:Spec[]=[], english:Spec[]=[]
for(let i=0;i<40;i++){
 const a=24+i*11,b=12+i*3
 hk1.push(num(`${a} + ${b} = ?`,a+b,'Cộng trong phạm vi 1 000',`${a} + ${b} = ${a+b}.`))
 hk1.push(num(`${a+b} − ${b} = ?`,a,'Trừ trong phạm vi 1 000',`${a+b} − ${b} = ${a}.`))
 const x=2+Math.floor(i/8),y=3+i%8
 hk1.push(num(`${x} × ${y} = ?`,x*y,'Bảng nhân',`${x} × ${y} = ${x*y}.`))
 hk1.push(num(`${x*y} : ${x} = ?`,y,'Bảng chia',`Vì ${x} × ${y} = ${x*y}, nên ${x*y} : ${x} = ${y}.`))
 const c=1200+i*207,d=300+i*17
 hk2.push(num(`${c} + ${d} = ?`,c+d,'Cộng số có nhiều chữ số',`${c} + ${d} = ${c+d}.`,'normal'))
 const k=3+i,m=2+i%7
 hk2.push(num(`${k*m} viên bi chia đều cho ${m} bạn. Mỗi bạn có mấy viên?`,k,'Chia đều',`${k*m} : ${m} = ${k} (viên bi).`,'normal'))
 const l=5+i,w=2+i%4
 hk2.push(num(`Hình chữ nhật dài ${l} cm, rộng ${w} cm. Chu vi (cm)?`,2*(l+w),'Chu vi',`(${l} + ${w}) × 2 = ${2*(l+w)} cm.`,'normal'))
 hk2.push(num(`Hình chữ nhật dài ${l} cm, rộng ${w} cm. Diện tích (cm²)?`,l*w,'Diện tích',`${l} × ${w} = ${l*w} cm².`,'normal'))
}
for(let i=0;i<20;i++){
 const a=3+i,b=2+i%8,s=a+b
 english.push(num(`What is ${a} + ${b}? (Tính tổng)`,s,'English · Addition',`Plus = cộng. ${a} + ${b} = ${s}.`,'easy',`What is ${a} plus ${b}?`))
 english.push(num(`What is ${s} − ${b}? (Tính hiệu)`,a,'English · Subtraction',`Minus = trừ. ${s} − ${b} = ${a}.`,'easy',`What is ${s} minus ${b}?`))
 const x=2+Math.floor(i/5),y=2+i%5
 english.push(num(`What is ${x} × ${y}? (Tính tích)`,x*y,'English · Multiplication',`Times = nhân. ${x} × ${y} = ${x*y}.`,'easy',`What is ${x} times ${y}?`))
}
const words:readonly [string,string,string,string,string][]=[
 ['one','1','2','3','4'],['two','2','1','3','4'],['three','3','2','4','5'],['four','4','3','5','6'],['five','5','4','6','7'],['six','6','5','7','8'],['seven','7','6','8','9'],['eight','8','7','9','10'],['nine','9','8','10','11'],['ten','10','9','11','12'],
 ['circle','Hình tròn','Hình vuông','Hình tam giác','Hình chữ nhật'],['square','Hình vuông','Hình tròn','Hình tam giác','Hình chữ nhật'],['triangle','Hình tam giác','Hình vuông','Hình tròn','Hình chữ nhật'],['rectangle','Hình chữ nhật','Hình tròn','Hình tam giác','Hình vuông'],
 ['plus','Cộng','Trừ','Nhân','Chia'],['minus','Trừ','Cộng','Nhân','Chia'],['times','Nhân','Cộng','Trừ','Chia'],['divide','Chia','Cộng','Trừ','Nhân'],['half','Một nửa','Gấp đôi','Một phần ba','Một phần tư'],['double','Gấp đôi','Một nửa','Một phần ba','Một phần tư']
]
for(const [word,a,b,c,d] of words) english.push(choice(`“${word}” nghĩa là gì?`,[a,b,c,d],'English · Từ vựng Toán',`“${word}” nghĩa là ${a}.`,word))
const math=[...hk1,...hk2]
function bank(id:string,name:string,description:string,items:readonly Spec[],language:'en'|'zh'):BankSnapshot{
 return {id,name,description,builtin:true,language,questions:items.map((q,i)=>({...q,id:`${id}-${i+1}`}))}
}
export const MIXED=bank('grade3-mixed','Toán 3 + English','400 câu: 320 câu Toán tiếng Việt và 80 câu Toán/từ vựng tiếng Anh; xáo ngẫu nhiên.',[...math,...english],'en')
export const SEMESTER1=bank('grade3-hk1','Toán 3 · Học kỳ I','160 câu luyện cộng, trừ, bảng nhân và bảng chia.',hk1,'zh')
export const SEMESTER2=bank('grade3-hk2','Toán 3 · Học kỳ II','160 câu số nhiều chữ số, chia đều, chu vi và diện tích.',hk2,'zh')
export const MATH_ONLY=bank('grade3-math','Toán 3 · Tiếng Việt','320 câu Toán tiếng Việt.',math,'zh')
export const BUILTIN_BANKS:readonly BankSnapshot[]=[MIXED,SEMESTER1,SEMESTER2,MATH_ONLY]
export const ENGLISH=MIXED,ARITHMETIC=SEMESTER1,POETRY=SEMESTER2,SCIENCE=MATH_ONLY
export function getDefaultBank(_side:Side):BankSnapshot{return MIXED}
export function resolveBank(bankId:string,custom:readonly BankSnapshot[],side:Side,isValid:(value:unknown)=>boolean=()=>true):BankSnapshot{
 const found=BUILTIN_BANKS.find(b=>b.id===bankId)??custom.find(b=>b.id===bankId)
 return found&&isValid(found)?found:getDefaultBank(side)
}
