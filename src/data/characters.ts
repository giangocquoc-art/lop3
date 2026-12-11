// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import { inlineSprites } from 'virtual:character-assets'
import type { CharacterId } from '../engine/battleTypes'

export const POSES = ['idle', 'attack', 'hurt', 'ult'] as const
export type Pose = typeof POSES[number]

const assets = import.meta.env.BASE_URL + 'assets/characters/'
export const metricsUrl = assets + 'sprite-metrics.json'
export const spriteUrl = (id: CharacterId, _pose: Pose = 'idle') =>
  inlineSprites?.[id + '/idle'] ?? (assets + id + '/idle.webp')

export interface FighterIdentity {
  name: string
  title: string
  color: string
  accent: string
  highlight: string
  fact: string
}

export const CHARACTERS: Record<CharacterId, FighterIdentity> = {
  'astra': {
    name: 'Hoàng Diệu', title: 'Nhà yêu nước • Đà Nẵng', color: '#7187c9', accent: '#cbd9ff',
    highlight: 'Tinh thần trách nhiệm', fact: 'Hoàng Diệu sinh năm 1828 tại làng Xuân Đài, nay thuộc Gò Nổi, Đà Nẵng. Ông nổi tiếng văn tài, sống thanh liêm và kiên quyết bảo vệ thành Hà Nội năm 1882.',
  },
  'gale': {
    name: 'Phan Châu Trinh', title: 'Nhà yêu nước • Đà Nẵng', color: '#48c4b3', accent: '#b9fff0',
    highlight: 'Phong trào Duy Tân', fact: 'Năm 1904, Phan Châu Trinh cùng Huỳnh Thúc Kháng và Trần Quý Cáp khởi xướng phong trào Duy Tân, chú trọng mở trường và nâng cao dân trí.',
  },
  'ignis': {
    name: 'Huỳnh Thúc Kháng', title: 'Nhà yêu nước • Đà Nẵng', color: '#7f9fc8', accent: '#d4e9ff',
    highlight: 'Học tập và khai mở', fact: 'Huỳnh Thúc Kháng (1876–1947) cùng Phan Châu Trinh và Trần Quý Cáp khởi xướng phong trào Duy Tân ở Quảng Nam.',
  },
  'aegis': {
    name: 'Võ Chí Công', title: 'Nhà yêu nước • Đà Nẵng', color: '#42b8d0', accent: '#c5f5ff',
    highlight: 'Gương mặt trong bài học địa phương', fact: 'Võ Chí Công (1912–2011) được giới thiệu trong tài liệu GDDP lớp 3 về những nhà yêu nước gắn với thành phố Đà Nẵng.',
  },
  'go-kien': {"name": "Gõ Kiến", "title": "Đi tìm mặt trời • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Tiếng gọi muôn loài", "fact": "Gõ Kiến đi hỏi các bạn xem ai có thể lên đường tìm mặt trời."},
  'coc': {"name": "Cóc", "title": "Cóc kiện Trời • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Gọi mưa", "fact": "Cóc cùng các bạn lên gặp Trời để xin mưa khi muôn loài chịu hạn."},
  'tho-con': {"name": "Thỏ con", "title": "Quả hồng của thỏ con • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Quả hồng sẻ chia", "fact": "Thỏ con chăm cây hồng và chia sẻ quả chín với đàn chim."},
  'trung-trac': {"name": "Trưng Trắc", "title": "Hai Bà Trưng • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Lá cờ đoàn kết", "fact": "Trưng Trắc cùng em là Trưng Nhị đứng lên chống ách đô hộ."},
  'trung-nhi': {"name": "Trưng Nhị", "title": "Hai Bà Trưng • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Cùng chị lên đường", "fact": "Trưng Nhị cùng chị là Trưng Trắc lãnh đạo cuộc khởi nghĩa."},
  'trai-dat': {"name": "Ông Trái Đất", "title": "Thư của ông Trái Đất gửi các bạn nhỏ • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Hành tinh xanh", "fact": "Ông Trái Đất gửi thư nhờ các bạn nhỏ cùng chăm sóc hành tinh."},
  'na': {"name": "Na", "title": "Tia nắng bé nhỏ • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Tia nắng của bà", "fact": "Na hứng nắng trong vạt áo vì muốn mang ánh nắng đến cho bà nội."},
  'co-li-a': {"name": "Cô-li-a", "title": "Bài tập làm văn • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Giúp mẹ", "fact": "Cô-li-a nhận lời giặt quần áo khi mẹ nhờ, đúng như điều em đã viết trong bài văn."},
  'dieu': {"name": "Diệu", "title": "Tạm biệt mùa hè • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Kỉ niệm mùa hè", "fact": "Trước ngày khai giảng, Diệu nhớ lại những trải nghiệm trong mùa hè của mình."},
  'meo-anh': {"name": "Mèo anh", "title": "Mèo đi câu cá • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Cần câu tre", "fact": "Mèo anh ngủ quên vì nghĩ đã có em đi câu."},
  'meo-em': {"name": "Mèo em", "title": "Mèo đi câu cá • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Giỏ cá nhỏ", "fact": "Mèo em mải chơi vì nghĩ anh sẽ câu cá cho cả hai."},
  'chau-chau': {"name": "Châu chấu", "title": "Ngày như thế nào là đẹp? • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Nắng trên đồng", "fact": "Châu chấu thích ngày nắng đẹp và trời quang mây."},
  'giun-dat': {"name": "Giun đất", "title": "Ngày như thế nào là đẹp? • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Hạt mưa", "fact": "Giun đất thích ngày có mưa bụi và những vũng nước."},
  'bac-kien': {"name": "Bác kiến", "title": "Ngày như thế nào là đẹp? • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Chăm chỉ", "fact": "Với bác kiến, ngày đẹp là ngày bác làm tốt công việc của mình."},
  'chi': {"name": "Chi", "title": "Ngày gặp lại • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Niềm vui mùa hè", "fact": "Chi kể cho Sơn nghe những niềm vui trong mùa hè ở nhà."},
  'son': {"name": "Sơn", "title": "Ngày gặp lại • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Chuyện ở quê", "fact": "Trở về sau kì nghỉ ở quê, Sơn vui mừng gặp lại Chi."},
  'thang': {"name": "Thắng", "title": "Lần đầu ra biển • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Khám phá biển", "fact": "Trong lần đầu đến biển Quy Nhơn, Thắng làm quen với Hải."},
  'hai': {"name": "Hải", "title": "Lần đầu ra biển • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Bạn bên bờ biển", "fact": "Hải dẫn Thắng đi dọc bờ biển và hẹn bạn cùng chơi bóng."},
  'duong': {"name": "Dương", "title": "Để cháu nắm tay ông • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Bàn tay yêu thương", "fact": "Khi thấy ông ngoại đi chậm, Dương muốn nắm tay và chăm sóc ông."},
  'an': {"name": "An", "title": "A lô, tớ đây • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Cuộc gọi của bạn", "fact": "An gọi điện cho Minh để trò chuyện sau giờ học."},
  'minh': {"name": "Minh", "title": "A lô, tớ đây • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Lắng nghe bạn", "fact": "Minh trò chuyện với An qua điện thoại và học cách giữ âm lượng vừa đủ."},
  'bang': {"name": "Bằng", "title": "Chuyện bên cửa sổ • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Người bạn của chim", "fact": "Bằng nhận ra rằng đàn chim chỉ ở lại nơi chúng cảm thấy an toàn."},
  'thu': {"name": "Thư", "title": "Trò chuyện cùng mẹ • Tiếng Việt 3", "color": "#589ab7", "accent": "#d4f1f4", "highlight": "Chuyện trong ngày", "fact": "Thư cùng Hân kể cho mẹ nghe chuyện trong ngày trước khi ngủ."},
  'va-li-a': {"name": "Va-li-a", "title": "Học nghề • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Bước đầu học nghề", "fact": "Va-li-a tập chăm sóc ngựa khi bắt đầu học nghề ở rạp xiếc."},
  'ong-dung': {"name": "Ông Đùng", "title": "Sự tích ông Đùng, bà Đùng • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Góp sức dựng núi", "fact": "Ông Đùng cùng bà Đùng giúp dân làng làm nên cảnh núi non trong truyện."},
  'ba-dung': {"name": "Bà Đùng", "title": "Sự tích ông Đùng, bà Đùng • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Chung tay giúp làng", "fact": "Bà Đùng cùng ông Đùng góp sức giúp dân làng."},
  'ong-duong': {"name": "Cố Đương", "title": "Những bậc đá chạm mây • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Bậc đá lên núi", "fact": "Cố Đương kiên trì ghép đá thành những bậc thang cho dân làng đi lại."},
  'bac-si': {"name": "Bác sĩ Y-éc-xanh", "title": "Bác sĩ Y-éc-xanh • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Chăm sóc mọi người", "fact": "Bác sĩ Y-éc-xanh gắn bó với Nha Trang và tận tâm chăm sóc người bệnh."},
  'bac-ho': {"name": "Bác Hồ", "title": "Cùng Bác qua suối • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Bước qua suối", "fact": "Trong chuyến đi qua suối, Bác nhắc mọi người kê lại hòn đá để người sau bước cho vững."},
  'nhim': {"name": "Nhím", "title": "Những chiếc áo ấm • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Chung tay may áo", "fact": "Nhím nghĩ ra cách cùng các bạn may áo ấm cho muôn loài."},
  'de-than': {"name": "Dế than", "title": "Ngôi nhà trong cỏ • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Khúc hát đồng cỏ", "fact": "Tiếng hát của dế than thu hút những người bạn đến thăm ngôi nhà trong cỏ."},
  'nam': {"name": "Nấm", "title": "Những cái tên đáng yêu • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Tên gọi thân thương", "fact": "Các bạn gọi nấm bằng những cái tên khác nhau trong từng cuộc gặp."},
  'huy-go': {"name": "Vích-to Huy-gô", "title": "Lời giải toán đặc biệt • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Lời giải bằng thơ", "fact": "Cậu học trò Huy-gô viết lời giải bài toán thành thơ."},
  'cu-gia': {"name": "Cụ già", "title": "Cây bút thần • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Món quà trong mơ", "fact": "Trong giấc mơ, cụ già trao cây bút thần cho Mã Lương."},
  'troi': {"name": "Trời", "title": "Cóc kiện Trời • Tiếng Việt 3", "color": "#598fa9", "accent": "#c8f0ed", "highlight": "Gửi mưa xuống đất", "fact": "Trời lắng nghe lời Cóc và cho mưa xuống trần gian."},
  'bac-nhan': {
    name: 'Bác Nhân', title: 'Người làm đồ chơi • Tiếng Việt 3', color: '#688cb4', accent: '#c8eaff',
    highlight: 'Đôi tay khéo léo', fact: 'Trong bài Người làm đồ chơi, bác Nhân nặn những món đồ chơi bằng bột màu cho trẻ em.',
  },
  'zero-x': {
    name: 'Mã Lương', title: 'Bạn nhỏ yêu hội họa • Tiếng Việt 3', color: '#8d91dc', accent: '#dfe4ff',
    highlight: 'Nét vẽ sẻ chia', fact: 'Trong bài đọc “Cây bút thần”, Mã Lương dùng cây bút vẽ để giúp những người nghèo trong làng.',
  },
  'spark': {
    name: 'Gà Trống', title: 'Người bạn của muôn loài • Tiếng Việt 3', color: '#8db9d9', accent: '#e1f6ff',
    highlight: 'Hành trình tìm mặt trời', fact: 'Trong bài đọc “Đi tìm mặt trời”, Gà Trống nhận lời đi tìm mặt trời để đem ánh sáng về cho muôn loài.',
  },
}
