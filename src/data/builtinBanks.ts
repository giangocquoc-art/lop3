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

 // New original question variants. The semester grouping is provisional until textbook review.
const more1:Spec[]=[], more2:Spec[]=[], moreEn:Spec[]=[]
function calculated(stem:string,value:number,alternatives:number[],tag:string,explanation:string,difficulty:Difficulty='normal',speechText?:string):Spec {
 const opts=[value,...new Set(alternatives.filter(n=>n>=0&&n!==value))]
 for(let delta=1;opts.length<4;delta++) if(!opts.includes(value+delta))opts.push(value+delta)
 return {stem,options:opts.slice(0,4).map(String) as unknown as Options,answer:0,tag,explanation,difficulty,...(speechText?{speechText}:{})}
}
for(let i=0;i<80;i++){
 const a=101+i*7,b=21+i%19,x=2+i%8,y=2+Math.floor(i/8),n=20+i,m=3+i%6
 const p=100+i*9,t=1+i%8,k=2+i%7
 more1.push(calculated(`Tìm số còn thiếu: □ + ${b} = ${a+b}`,a,[a+b,a+10,a-10],'Tìm thành phần chưa biết',`Lấy ${a+b} − ${b} = ${a}.`))
 more1.push(calculated(`Tìm số còn thiếu: ${a+b} − □ = ${a}`,b,[a,a+b,b+10],'Tìm thành phần chưa biết',`Lấy ${a+b} − ${a} = ${b}.`))
 more1.push(calculated(`Có ${x} hộp, mỗi hộp ${y} bút chì. Có tất cả bao nhiêu bút?`,x*y,[x+y,x*y+x,x*y-x],'Bài toán phép nhân',`${x} × ${y} = ${x*y} (bút chì).`))
 more1.push(calculated(`Chia ${n*m} nhãn vở thành ${m} phần bằng nhau. Mỗi phần bao nhiêu nhãn?`,n,[n*m,n+m,n-1],'Bài toán phép chia',`${n*m} : ${m} = ${n} (nhãn).`))
 more1.push(calculated(`Số ${p} tăng thêm ${t} đơn vị rồi tăng thêm ${k} đơn vị. Kết quả?`,p+t+k,[p+t,p+k,p+t*k],'Bài toán hai bước',`${p} + ${t} + ${k} = ${p+t+k}.`,'hard'))
 more1.push(calculated(`Dãy số: ${i+5}, ${i+5+k}, ${i+5+2*k}, □. Số tiếp theo?`,i+5+3*k,[i+6+2*k,i+5+4*k,i+4+3*k],'Quy luật dãy số',`Mỗi lần tăng ${k} đơn vị, nên số tiếp theo là ${i+5+3*k}.`))
 more1.push(calculated(`${i+1} cm bằng bao nhiêu mm?`,(i+1)*10,[i+1,(i+1)*100,(i+1)*10+1],'Đo độ dài',`1 cm = 10 mm; ${i+1} cm = ${(i+1)*10} mm.`,'easy'))
 more1.push(calculated(`Số ${200+i*9} làm tròn đến hàng chục được số nào?`,Math.round((200+i*9)/10)*10,[Math.floor((200+i*9)/10)*10,Math.ceil((200+i*9)/10)*10,Math.round((200+i*9)/10)*10+20],'Làm tròn số',`Xét chữ số hàng đơn vị: ${(200+i*9)%10}; kết quả là ${Math.round((200+i*9)/10)*10}.`))
 const c=10000+i*503,d=1000+i*37,l=8+i,w=2+i%6,shares=2+i%7,unit=11+i
 more2.push(calculated(`${c} − ${d} = ?`,c-d,[c+d,c-d+100,c-d-100],'Trừ trong phạm vi 100 000',`${c} − ${d} = ${c-d}.`))
 more2.push(calculated(`${c} + ${d} = ?`,c+d,[c-d,c+d+100,c+d-100],'Cộng trong phạm vi 100 000',`${c} + ${d} = ${c+d}.`))
 more2.push(calculated(`${unit} × ${shares} = ?`,unit*shares,[unit+shares,unit*shares+unit,unit*shares-unit],'Nhân số có nhiều chữ số',`${unit} × ${shares} = ${unit*shares}.`))
 more2.push(calculated(`${unit*shares+1} : ${shares} có thương bằng bao nhiêu?`,unit,[unit+1,unit-1,unit+shares],'Chia có dư',`${unit*shares+1} = ${unit} × ${shares} + 1; thương là ${unit}, dư 1.`,'hard'))
 more2.push(calculated(`Hình vuông cạnh ${l} cm. Chu vi bằng bao nhiêu cm?`,4*l,[l*l,l*2,l*3],'Chu vi hình vuông',`Chu vi = ${l} × 4 = ${4*l} cm.`))
 more2.push(calculated(`Hình vuông cạnh ${l} cm. Diện tích bằng bao nhiêu cm²?`,l*l,[4*l,l*2,l*l+l],'Diện tích hình vuông',`Diện tích = ${l} × ${l} = ${l*l} cm².`))
 more2.push(calculated(`Một cửa hàng có ${l} hộp, mỗi hộp ${w} bánh. Đã bán ${w} bánh. Còn bao nhiêu bánh?`,l*w-w,[l*w,l*w+w,l-w],'Bài toán hai bước',`${l} × ${w} − ${w} = ${l*w-w} (bánh).`,'hard'))
 more2.push(calculated(`Mua ${i+1} quyển vở, mỗi quyển 2 000 đồng. Phải trả bao nhiêu đồng?`,(i+1)*2000,[(i+1)*1000,(i+1)*3000,(i+1)*2000+2000],'Tiền Việt Nam',`${i+1} × 2 000 = ${(i+1)*2000} đồng.`))
 const e=30+i,f=2+i%9
 moreEn.push(calculated(`What is ${e} plus ${f}? (Cộng)`,e+f,[e-f,e+f+10,e+f-1],'English · Addition',`Plus = cộng: ${e} + ${f} = ${e+f}.`,'easy',`What is ${e} plus ${f}?`))
 moreEn.push(calculated(`What is ${e} minus ${f}? (Trừ)`,e-f,[e+f,e-f+10,e-f-1],'English · Subtraction',`Minus = trừ: ${e} − ${f} = ${e-f}.`,'easy',`What is ${e} minus ${f}?`))
 moreEn.push(calculated(`What is ${e} times ${f}? (Nhân)`,e*f,[e+f,e*f+e,e*f-e],'English · Multiplication',`Times = nhân: ${e} × ${f} = ${e*f}.`,'normal',`What is ${e} times ${f}?`))
 moreEn.push(calculated(`What is ${e*f} divided by ${f}? (Chia)`,e,[e*f,e+1,e-1],'English · Division',`Divided by = chia cho: ${e*f} : ${f} = ${e}.`,'normal',`What is ${e*f} divided by ${f}?`))
}

const math=[...hk1,...hk2,...more1,...more2]
function bank(id:string,name:string,description:string,items:readonly Spec[],language:'en'|'zh'):BankSnapshot{
 return {id,name,description,builtin:true,language,questions:items.map((q,i)=>({...q,id:`${id}-${i+1}`}))}
}
export const MIXED=bank('grade3-mixed','Toán 3 + English','2 000 câu: 1 600 câu Toán tiếng Việt, 400 câu tiếng Anh; khoảng 20% tiếng Anh.',[...hk1,...hk2,...english,...more1,...more2,...moreEn],'en')
export const SEMESTER1=bank('grade3-hk1','Toán 3 · Học kỳ I','800 câu luyện số, phép tính, đo lường và bài toán; phân kỳ dự kiến.',[...hk1,...more1],'zh')
export const SEMESTER2=bank('grade3-hk2','Toán 3 · Học kỳ II','800 câu số nhiều chữ số, hình học, tiền và bài toán; phân kỳ dự kiến.',[...hk2,...more2],'zh')
export const MATH_ONLY=bank('grade3-math','Toán 3 · Tiếng Việt','1 600 câu Toán tiếng Việt.',math,'zh')
export const BUILTIN_BANKS:readonly BankSnapshot[]=[MIXED,SEMESTER1,SEMESTER2,MATH_ONLY]
export const ENGLISH=MIXED,ARITHMETIC=SEMESTER1,POETRY=SEMESTER2,SCIENCE=MATH_ONLY
export function getDefaultBank(_side:Side):BankSnapshot{return MIXED}
export function resolveBank(bankId:string,custom:readonly BankSnapshot[],side:Side,isValid:(value:unknown)=>boolean=()=>true):BankSnapshot{
 const found=BUILTIN_BANKS.find(b=>b.id===bankId)??custom.find(b=>b.id===bankId)
 return found&&isValid(found)?found:getDefaultBank(side)
}
