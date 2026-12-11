// Copyright (c) 2026 lhong. CC BY-NC-SA 4.0.
// Vietnamese grade 3 educational adaptation.
import type { BankSnapshot, Question, Side, Difficulty, Options } from '../engine/battleTypes'
import { LESSON_BANKS } from './lessonBanks'
import { LOCAL_LESSON_BANKS } from './localLessonBanks'
import { DEFAULT_BANK_IDS } from './builtinBankMeta'
export { DEFAULT_BANK_IDS } from './builtinBankMeta'
type Spec = Omit<Question,'id'>
function num(stem:string,value:number,tag:string,explanation:string,difficulty:Difficulty='easy',speechText?:string):Spec {
 return {stem,options:[String(value),String(value+1),String(value>0?value-1:value+2),String(value+3)],answer:0,tag,explanation,difficulty,...(speechText?{speechText}:{})}
}
function choice(stem:string,options:Options,tag:string,explanation:string,speechText?:string):Spec {
 return {stem,options,answer:0,tag,explanation,difficulty:'easy',...(speechText?{speechText}:{})}
}
const hk1: Spec[] = []
const hk2: Spec[] = []
const english: Spec[] = []

// Each series has 20 variants. The two semester banks follow the two maths volumes.
for (let i = 0; i < 20; i++) {
  const groups = 2 + i % 8
  const each = 4 + Math.floor(i / 8)
  const length = 12 + i
  const books = 148 + i * 13
  const more = 27 + i * 2
  const grams = 100 + i * 10
  const filled = 200 + i * 15
  hk1.push(
    num(`Thư viện có ${books} cuốn sách, nhận thêm ${more} cuốn. Có tất cả bao nhiêu cuốn?`, books + more, 'Cộng trong phạm vi 1 000', `${books} + ${more} = ${books + more} (cuốn).`),
    num(`Trong ${books} cây giống có ${more} cây bưởi, còn lại là cây cam. Có bao nhiêu cây cam?`, books - more, 'Trừ trong phạm vi 1 000', `${books} − ${more} = ${books - more} (cây).`),
    num(`Có ${groups} nhóm, mỗi nhóm gấp ${each} con hạc. Cả lớp gấp bao nhiêu con?`, groups * each, 'Bảng nhân', `Mỗi nhóm có số hạc bằng nhau nên lấy ${each} × ${groups} = ${groups * each}.`),
    num(`Chia đều ${groups * each} nhãn vở cho ${groups} bạn. Mỗi bạn nhận mấy nhãn?`, each, 'Bảng chia', `${groups * each} : ${groups} = ${each} (nhãn).`),
    num(`Đường tròn có bán kính ${length} mm. Đường kính dài mấy mi-li-mét?`, length * 2, 'Hình tròn', `Đường kính gấp đôi bán kính. ${length} × 2 = ${length * 2} (mm).`),
    num(`Hai túi hạt, mỗi túi nặng ${grams} g. Cả hai túi nặng bao nhiêu gam?`, grams * 2, 'Gam', `${grams} × 2 = ${grams * 2} (g).`),
    num(`Bình có ${filled} ml nước. Rót ra 50 ml thì còn bao nhiêu mi-li-lít?`, filled - 50, 'Mi-li-lít', `Lượng nước còn lại là ${filled} − 50 = ${filled - 50} (ml).`),
    num(`Mỗi hộp có ${length} bút. Lấy 5 bút từ 3 hộp đầy thì còn mấy bút?`, length * 3 - 5, 'Bài toán hai bước', `Ba hộp có ${length} × 3 = ${length * 3} bút. Bớt 5 còn ${length * 3 - 5} bút.`, 'normal'),
  )

  const price = 2000 + i * 500
  const large = 11403 + i * 3021
  const tens = 132 + 13 * i
  const width = 3 + i % 6
  const minute = 12 + i
  hk2.push(
    num(`Số liền sau của ${large} là số nào?`, large + 1, 'Các số đến 100 000', `Thêm 1 vào ${large} được ${large + 1}.`),
    num(`Làm tròn ${tens} đến hàng chục được bao nhiêu?`, Math.round(tens / 10) * 10, 'Làm tròn số', `Chữ số hàng đơn vị là ${tens % 10}. ${tens % 10 >= 5 ? 'Làm tròn lên' : 'Làm tròn xuống'} được ${Math.round(tens / 10) * 10}.`),
    num(`Một cuốn vở giá ${price} đồng. Trả 20 000 đồng thì được trả lại bao nhiêu đồng?`, 20000 - price, 'Tiền Việt Nam', `20 000 − ${price} = ${20000 - price} (đồng).`),
    num(`Khung ảnh chữ nhật dài ${length} cm, rộng ${width} cm. Chu vi bằng mấy cm?`, 2 * (length + width), 'Chu vi', `(${length} + ${width}) × 2 = ${2 * (length + width)} (cm).`),
    num(`Tấm bìa chữ nhật dài ${length} cm, rộng ${width} cm. Diện tích bằng mấy cm²?`, length * width, 'Diện tích', `${length} × ${width} = ${length * width} (cm²).`),
    num(`Em bắt đầu đọc lúc 8 giờ ${minute} phút và dừng lúc 8 giờ 55 phút. Em đọc mấy phút?`, 55 - minute, 'Xem đồng hồ', `Trong cùng một giờ, lấy 55 − ${minute} = ${55 - minute} (phút).`),
    num(`Tổ Một trồng ${length} cây, tổ Hai trồng ${width} cây. Tổ Một trồng nhiều hơn mấy cây?`, length - width, 'So sánh số liệu', `Hiệu hai số liệu là ${length} − ${width} = ${length - width} (cây).`),
    num(`Kho có ${large} tờ giấy, đã dùng 1 205 tờ. Còn bao nhiêu tờ?`, large - 1205, 'Trừ trong phạm vi 100 000', `${large} − 1 205 = ${large - 1205} (tờ).`, 'normal'),
  )
}

// Each group supplies distractors from the same topic in both language directions.
const wordGroups = [
  [['pen','bút mực'],['pencil','bút chì'],['ruler','thước kẻ'],['book','quyển sách']],
  [['ear','tai'],['eye','mắt'],['nose','mũi'],['hand','bàn tay']],
  [['blue','màu xanh dương'],['green','màu xanh lá'],['white','màu trắng'],['black','màu đen']],
  [['mother','mẹ'],['father','bố'],['brother','anh hoặc em trai'],['sister','chị hoặc em gái']],
  [['cat','con mèo'],['dog','con chó'],['rabbit','con thỏ'],['parrot','con vẹt']],
  [['kite','cái diều'],['doll','búp bê'],['teddy bear','gấu bông'],['toy car','ô tô đồ chơi']],
  [['bedroom','phòng ngủ'],['kitchen','nhà bếp'],['bathroom','phòng tắm'],['living room','phòng khách']],
  [['rice','cơm'],['milk','sữa'],['bread','bánh mì'],['water','nước']],
] as const
for (const group of wordGroups) {
  for (let i = 0; i < group.length; i++) {
    const ordered = [...group.slice(i), ...group.slice(0, i)]
    const [word, meaning] = group[i]!
    const explanation = `“${word}” nghĩa là “${meaning}”.`
    english.push(choice(`“${word}” có nghĩa là gì?`, ordered.map(pair => pair[1]) as unknown as Options, 'Tiếng Anh · Từ vựng', explanation, word))
    english.push(choice(`Từ nào trong tiếng Anh có nghĩa là “${meaning}”?`, ordered.map(pair => pair[0]) as unknown as Options, 'Tiếng Anh · Từ vựng', explanation, undefined))
  }
}
const dialogue: readonly [string, string, string, string, string, string][] = [
  ['Một bạn hỏi tên em.', 'What’s your name?', 'My name is Lan.', 'It is blue.', 'Here it is.', 'I like milk.'],
  ['Bạn hỏi tuổi của em.', 'How old are you?', 'I’m eight years old.', 'I’m in the kitchen.', 'It’s my pen.', 'She is my mum.'],
  ['Bạn hỏi thăm sức khỏe.', 'How are you?', 'I’m fine, thank you.', 'It’s a ruler.', 'I have two cats.', 'I’m eight.'],
  ['Em giới thiệu bạn Mai.', 'Who’s this?', 'This is Mai.', 'It’s green.', 'Open your book.', 'It’s on the desk.'],
  ['Bạn hỏi sở thích của em.', 'What’s your hobby?', 'I like drawing.', 'Here is my hand.', 'That is my mum.', 'The pen is blue.'],
  ['Em đồng ý cho bạn vào lớp.', 'May I come in?', 'Yes, you can.', 'It is a pen.', 'I am nine.', 'She is my friend.'],
  ['Em đang cầm một chiếc thước.', 'What’s this?', 'It’s a ruler.', 'He is my dad.', 'I am happy.', 'I play chess.'],
  ['Chiếc cặp của em màu xanh lá.', 'What colour is your school bag?', 'It’s green.', 'It’s big.', 'It’s here.', 'It’s my bag.'],
  ['Em chơi cờ vào giờ ra chơi.', 'What do you do at break time?', 'I play chess.', 'My bag is blue.', 'It is sunny.', 'He is my brother.'],
  ['Bố em là giáo viên.', 'What does your father do?', 'He’s a teacher.', 'He’s in the kitchen.', 'He’s my father.', 'He’s tall.'],
  ['Em mời bạn uống sữa.', 'What would you like to drink?', 'I’d like some milk.', 'I’m eight.', 'It’s a doll.', 'This is my toy.'],
  ['Quyển sách đang nằm trên bàn.', 'Where is the book?', 'It’s on the table.', 'It’s new.', 'It’s a book.', 'It’s blue.'],
  ['Em có hai chú mèo.', 'How many cats do you have?', 'I have two.', 'They are small.', 'I like cats.', 'It’s a dog.'],
  ['Em trả lời rằng mình có một con diều.', 'Do you have a kite?', 'Yes, I do.', 'It’s red.', 'It is sunny.', 'Here is my school.'],
  ['Mai đang đọc sách.', 'What is Mai doing?', 'She is reading.', 'It is her book.', 'She is my friend.', 'She likes rice.'],
  ['Trời hôm nay có mưa.', 'How’s the weather?', 'It’s rainy.', 'I like milk.', 'It’s a pen.', 'He is my dad.'],
]
for (const [scene, line, a, b, c, d] of dialogue) {
  english.push(choice(`${scene} Trả lời “${line}” thế nào?`, [a,b,c,d], 'Tiếng Anh · Hội thoại', `${line} — ${a}`, line))
}

const reading: Spec[] = [
  choice('“Mặt hồ phẳng như tấm gương.” Mặt hồ được so sánh với gì?', ['Tấm gương','Mặt trời','Đám mây','Chiếc lá'], 'Tiếng Việt · So sánh', 'Từ “như” nối hình ảnh mặt hồ với tấm gương.'),
  choice('Trong câu “Bé tưới luống rau xanh”, từ nào chỉ hoạt động?', ['tưới','bé','rau','xanh'], 'Tiếng Việt · Từ ngữ', '“Tưới” cho biết bé đang làm gì.'),
  choice('Điền dấu cuối câu “Bạn có thích đọc truyện không…”', ['Dấu hỏi','Dấu chấm','Dấu phẩy','Dấu hai chấm'], 'Tiếng Việt · Dấu câu', 'Đây là câu dùng để hỏi nên kết thúc bằng dấu hỏi.'),
  choice('Câu nào dùng để đề nghị?', ['Bạn cho mình mượn bút nhé!','Bạn có mấy chiếc bút?','Bút này màu tím.','Ôi, chiếc bút đẹp quá!'], 'Tiếng Việt · Mục đích nói', 'Người nói muốn bạn cho mượn bút.'),
  choice('“Tan học, Nam nhặt chiếc ví rồi gửi bác bảo vệ.” Nam đã làm gì ngay sau khi nhặt ví?', ['Gửi bác bảo vệ','Chạy về nhà','Mua bút chì','Mở ví ra'], 'Tiếng Việt · Đọc hiểu', 'Từ “rồi” cho biết hành động tiếp theo là gửi ví cho bác bảo vệ.'),
  choice('Từ nào có nghĩa trái với “chăm chỉ”?', ['Lười biếng','Siêng năng','Cần cù','Chịu khó'], 'Tiếng Việt · Từ ngữ', '“Lười biếng” và “chăm chỉ” có nghĩa trái ngược.'),
  choice('Tên riêng nào được viết đúng?', ['Ngô Quyền','ngô Quyền','Ngô quyền','ngô quyền'], 'Tiếng Việt · Viết tên riêng', 'Tên người Việt Nam được viết hoa chữ cái đầu của mỗi tiếng.'),
  choice('“Vì trời mưa, Hà mang áo mưa.” Cụm “vì trời mưa” trả lời câu hỏi nào?', ['Vì sao?','Ở đâu?','Khi nào trời tạnh?','Bằng gì?'], 'Tiếng Việt · Nguyên nhân', 'Cụm từ nêu lý do Hà mang áo mưa.'),
]
const nature: Spec[] = [
  choice('Bộ phận nào thường hút nước từ đất cho cây?', ['Rễ','Hoa','Quả','Hạt'], 'TNXH · Thực vật', 'Rễ hút nước và chất khoáng từ đất.'),
  choice('Trong các con vật sau, con nào có sáu chân?', ['Con kiến','Con nhện','Con mèo','Con gà'], 'TNXH · Động vật', 'Kiến là côn trùng, có ba đôi chân.'),
  choice('Bộ phận nào của cây táo chứa hạt?', ['Quả','Rễ','Thân','Lá'], 'TNXH · Thực vật', 'Bên trong quả táo có hạt.'),
  choice('Chị gái của mẹ thuộc họ nào của em?', ['Họ ngoại','Họ nội','Cả hai họ','Không thuộc họ nào'], 'TNXH · Họ hàng', 'Những người có quan hệ họ hàng bên mẹ thuộc họ ngoại.', undefined),
  choice('Khi thăm một di tích, em nên làm gì?', ['Đọc biển giới thiệu','Khắc tên lên tường','Hái hoa trong vườn','Vẽ lên hiện vật'], 'TNXH · Cộng đồng', 'Đọc biển giới thiệu giúp tìm hiểu và giữ gìn di tích.'),
  choice('Để biết phương hướng, kim của dụng cụ nào giúp chỉ hướng bắc?', ['La bàn','Đồng hồ cát','Nhiệt kế','Thước dây'], 'TNXH · Phương hướng', 'Đầu chỉ bắc của kim la bàn giúp ta xác định hướng bắc.'),
  choice('Vì sao ở một nơi trên Trái Đất có ngày và đêm luân phiên?', ['Trái Đất tự quay','Mặt Trăng tắt sáng','Mây che Mặt Trời','Mặt Trời quay quanh nơi đó'], 'TNXH · Trái Đất', 'Khi Trái Đất quay, nơi đó lần lượt hướng về phía Mặt Trời rồi khuất ánh sáng.'),
  choice('Bộ phận nào nghiền nhỏ thức ăn khi em nhai?', ['Răng','Tai','Phổi','Mắt'], 'TNXH · Cơ thể người', 'Răng cắt, xé và nghiền nhỏ thức ăn trong miệng.'),
]

const math=[...hk1,...hk2]
function bank(id:string,name:string,description:string,items:readonly Spec[],language:'en'|'vi'):BankSnapshot{
 return {id,name,description,builtin:true,language,questions:items.map((q,i)=>({...q,id:`${id}-${i+1}`}))}
}
export const MIXED=bank('grade3-mixed','Kết nối tri thức · Tổng hợp','416 câu luyện Toán, Tiếng Việt, Tự nhiên và Xã hội, Tiếng Anh lớp 3.',[...math,...reading,...nature,...english],'en')
export const SEMESTER1=bank('grade3-hk1','Toán 3 · Học kỳ I','160 câu về số trong phạm vi 1 000, hình tròn, đo lường và bài toán hai bước.',hk1,'vi')
export const SEMESTER2=bank('grade3-hk2','Toán 3 · Học kỳ II','160 câu về số đến 100 000, chu vi, diện tích, thời gian, tiền và số liệu.',hk2,'vi')
export const MATH_ONLY=bank('grade3-math','Toán 3 · Tiếng Việt','320 câu Toán tiếng Việt.',math,'vi')
export const GENERAL_BANKS:readonly BankSnapshot[]=[MIXED,SEMESTER1,SEMESTER2,MATH_ONLY]
export const BUILTIN_BANKS:readonly BankSnapshot[]=[...GENERAL_BANKS,...LESSON_BANKS,...LOCAL_LESSON_BANKS]
export const ENGLISH=MIXED,ARITHMETIC=SEMESTER1,POETRY=SEMESTER2,SCIENCE=MATH_ONLY
export function getDefaultBank(_side:Side):BankSnapshot{return MIXED}
export function resolveBank(bankId:string,custom:readonly BankSnapshot[],side:Side,isValid:(value:unknown)=>boolean=()=>true):BankSnapshot{
 const found=BUILTIN_BANKS.find(b=>b.id===bankId)??custom.find(b=>b.id===bankId)
 return found&&isValid(found)?found:getDefaultBank(side)
}
