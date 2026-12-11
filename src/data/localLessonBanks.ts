// Copyright (c) 2026 lhong. CC BY-NC-SA 4.0.
// Original grade-three study questions written from the local GDDP PDFs and
// the named readings in the Kết nối tri thức Vietnamese textbook.
import type { BankSnapshot, Options, Question } from '../engine/battleTypes'

type QuestionDraft = Omit<Question, 'id'>

function q(stem: string, answer: string, distractors: readonly [string, string, string], explanation: string, tag: string): QuestionDraft {
  return { stem, options: [answer, ...distractors] as Options, answer: 0, difficulty: 'easy', explanation, tag }
}

function bank(id: string, name: string, description: string, items: readonly QuestionDraft[]): BankSnapshot {
  return {
    id,
    name,
    description,
    category: 'Bài học địa phương và Tiếng Việt 3',
    builtin: true,
    language: 'vi',
    questions: items.map((item, i) => ({ ...item, id: `${id}-${i + 1}` })),
  }
}

const history = bank(
  'gddp-da-nang-nha-yeu-nuoc',
  'GDDP Đà Nẵng · Nhà yêu nước',
  'Hoàng Diệu, Phan Châu Trinh, Huỳnh Thúc Kháng và phong trào Duy Tân.',
  [
    q('Hoàng Diệu sinh năm nào?', '1828', ['1872', '1876', '1912'], 'Tài liệu ghi Hoàng Diệu sinh ngày 14 tháng 3 năm 1828.', 'GDDP · Hoàng Diệu'),
    q('Theo tài liệu, Hoàng Diệu sinh ở đâu?', 'Làng Xuân Đài, nay thuộc vùng Gò Nổi, Đà Nẵng', ['Phường Sơn Trà, Đà Nẵng', 'Xã đảo Tam Hải', 'Làng Nam Ô'], 'Tài liệu ghi làng Xuân Đài, huyện Diên Phước; nay thuộc xã Gò Nổi, thành phố Đà Nẵng.', 'GDDP · Hoàng Diệu'),
    q('Tài liệu nêu phẩm chất nổi bật nào của Hoàng Diệu?', 'Văn tài, thanh liêm và yêu nước', ['Thích đi biển một mình', 'Làm nghề đan thuyền thúng', 'Sáng tác điệu múa Tung tung - da dá'], 'Bài học giới thiệu ông nổi tiếng văn tài, sống thanh liêm và yêu nước.', 'GDDP · Hoàng Diệu'),
    q('Phan Châu Trinh cùng các nhà yêu nước khởi xướng phong trào Duy Tân vào năm nào?', '1904', ['1882', '1912', '1926'], 'Tài liệu ghi phong trào Duy Tân được khởi xướng năm 1904.', 'GDDP · Duy Tân'),
    q('Phan Châu Trinh chủ trương nâng cao điều gì?', 'Dân trí', ['Độ cao của cây nêu', 'Số lượng thuyền thúng', 'Độ dài bãi cát'], 'Phong trào Duy Tân chú trọng mở trường dạy chữ Quốc ngữ và nâng cao dân trí.', 'GDDP · Duy Tân'),
    q('Ai cùng Phan Châu Trinh và Trần Quý Cáp khởi xướng phong trào Duy Tân?', 'Huỳnh Thúc Kháng', ['Võ Chí Công', 'Hoàng Diệu', 'Bác Nhân'], 'Tài liệu nêu Phan Châu Trinh, Huỳnh Thúc Kháng và Trần Quý Cáp.', 'GDDP · Duy Tân'),
    q('Một việc phong trào Duy Tân khuyến khích là gì?', 'Mở trường dạy chữ Quốc ngữ', ['Khai thác rêu trên đá', 'Đan thuyền bằng giấy', 'Tổ chức đua thuyền thúng'], 'Bài học nêu việc mở trường dạy chữ Quốc ngữ, sống tiết kiệm và phát triển kinh tế.', 'GDDP · Duy Tân'),
    q('Khi thành Hà Nội bị tấn công năm 1882, Hoàng Diệu đã làm gì?', 'Lên mặt thành đốc quân bảo vệ thành', ['Đi tìm mặt trời', 'Ra khơi đánh cá cơm than', 'Mở lớp dạy đan thuyền'], 'Tài liệu kể ông lên mặt thành đốc quân chiến đấu bảo vệ thành Hà Nội.', 'GDDP · Hoàng Diệu'),
  ],
)

const communities = bank(
  'gddp-da-nang-cong-dong',
  'GDDP Đà Nẵng · Cộng đồng và lễ hội',
  'Các cộng đồng dân tộc, điệu múa Tung tung - da dá và cây nêu.',
  [
    q('Điệu múa Tung tung - da dá là nét văn hóa truyền thống của đồng bào nào?', 'Cơ Tu', ['Hoa', 'Kinh', 'Giẻ Triêng'], 'Bài học giới thiệu Tung tung - da dá là điệu múa truyền thống của đồng bào Cơ Tu.', 'GDDP · Cơ Tu'),
    q('Tung tung - da dá được đưa vào danh mục nào?', 'Di sản văn hóa phi vật thể cấp quốc gia', ['Danh mục bãi biển an toàn', 'Danh sách làng nghề nước mắm', 'Bộ môn thể thao học đường'], 'Tài liệu nêu điệu múa được ghi danh là di sản văn hóa phi vật thể cấp quốc gia.', 'GDDP · Cơ Tu'),
    q('Cây nêu của người Co thường được làm từ vật liệu nào?', 'Gỗ cây chò', ['Nan tre đan', 'Đá đen ven biển', 'Chum sành'], 'Tài liệu ghi cây nêu thường làm bằng gỗ cây chò.', 'GDDP · Người Co'),
    q('Cây nêu trong bài học thường cao khoảng bao nhiêu?', '4 m đến 9 m', ['1 cm đến 2 cm', '12 m đến 18 m', '40 m đến 90 m'], 'Bài học nêu chiều cao cây nêu khoảng 4 m–9 m.', 'GDDP · Người Co'),
    q('Trên đỉnh cây nêu của người Co có hình con vật nào?', 'Chim chèo bẻo bằng gỗ', ['Cá cơm than', 'Gà trống bằng tre', 'Chim hải âu bằng đá'], 'Tài liệu mô tả đỉnh cây nêu có hình chim chèo bẻo làm bằng gỗ.', 'GDDP · Người Co'),
    q('Cây nêu có bao nhiêu màu sắc được nhắc trong bài?', 'Năm màu', ['Hai màu', 'Ba màu', 'Mười hai màu'], 'Năm màu là đỏ, xanh lam, đen, trắng và vàng.', 'GDDP · Người Co'),
    q('Theo bài học, cây nêu thể hiện mong ước nào của cộng đồng?', 'Cuộc sống yên bình, no đủ', ['Biển có sóng thật lớn', 'Mọi người đi xa khỏi làng', 'Mùa hè kéo dài quanh năm'], 'Cây nêu biểu tượng cho lòng thành kính và mong ước làng được yên bình, no đủ.', 'GDDP · Người Co'),
    q('Tài liệu nêu những cộng đồng nào cùng sinh sống ở Đà Nẵng?', 'Kinh, Cơ Tu, Co, Giẻ Triêng, Xơ Đăng và Hoa', ['Chỉ có Kinh và Hoa', 'Chỉ có Cơ Tu và Co', 'Chỉ có Xơ Đăng và Giẻ Triêng'], 'Bài học liệt kê sáu cộng đồng: Kinh, Cơ Tu, Co, Giẻ Triêng, Xơ Đăng và Hoa.', 'GDDP · Cộng đồng'),
  ],
)

const beaches = bank(
  'gddp-da-nang-bien',
  'GDDP Đà Nẵng · Biển Mỹ Khê và Bàn Than',
  'Địa điểm, cảnh quan, hoạt động và an toàn khi vui chơi ở biển.',
  [
    q('Theo tài liệu, biển Mỹ Khê thuộc phường nào?', 'Phường Sơn Trà', ['Phường Hải Vân', 'Phường Thọ Quang', 'Xã Tam Hải'], 'Bài học ghi bãi biển Mỹ Khê thuộc phường Sơn Trà, thành phố Đà Nẵng.', 'GDDP · Mỹ Khê'),
    q('Đặc điểm nào được nêu về bãi biển Mỹ Khê?', 'Bờ cát dài và phẳng', ['Bờ biển toàn đá đen', 'Có nhiều chum sành', 'Nằm ở cửa sông Cu Đê'], 'Tài liệu mô tả bờ cát Mỹ Khê dài và phẳng.', 'GDDP · Mỹ Khê'),
    q('Điều gì giúp việc vui chơi ở Mỹ Khê phù hợp?', 'Ánh nắng và mức sóng phù hợp', ['Không có lực lượng cứu hộ', 'Bờ biển chỉ có đá dựng đứng', 'Không có bãi cát'], 'Bài học nhắc ánh nắng và mức sóng phù hợp cho vui chơi, giải trí.', 'GDDP · Mỹ Khê'),
    q('Trước khi xuống biển, em nên làm gì để an toàn?', 'Đi cùng người lớn và làm theo hướng dẫn cứu hộ', ['Tự bơi ra xa bờ', 'Bơi qua cờ báo hiệu', 'Xuống biển khi không có ai biết'], 'Tài liệu nhắc chỉ tắm biển khi có người lớn và chú ý vùng an toàn, cờ báo hiệu.', 'GDDP · An toàn'),
    q('Biển Bàn Than thuộc địa phương nào theo tài liệu?', 'Xã đảo Tam Hải', ['Phường Sơn Trà', 'Phường Hải Vân', 'Xã Gò Nổi'], 'Bài học ghi biển Bàn Than thuộc xã đảo Tam Hải.', 'GDDP · Bàn Than'),
    q('Cảnh quan nào đặc trưng ở Bàn Than?', 'Những dãy đá đen và rêu xanh', ['Bờ cát trắng dài toàn bãi', 'Rừng toàn cây chò', 'Những chum cá đang ủ'], 'Tài liệu nhấn mạnh các dãy đá đen có hình dáng độc đáo và rêu xanh phủ trên đá.', 'GDDP · Bàn Than'),
    q('Hoạt động nào được nhắc ở Bàn Than?', 'Câu cá và khai thác rong biển', ['Lọc nước mắm bằng vuột tre', 'Dệt chiếu Cẩm Nê', 'Múa Tung tung - da dá'], 'Bài học có hình câu cá, khai thác rong biển và hải sản ở Bàn Than.', 'GDDP · Bàn Than'),
    q('Ở bãi biển Mỹ Khê, bộ phận nào sẵn sàng hướng dẫn khi cần?', 'Lực lượng cứu hộ', ['Thợ làm nước mắm', 'Người đan thuyền', 'Người làm đồ chơi'], 'Bài học mô tả lực lượng cứu hộ túc trực bên cạnh chòi canh, phao và cờ báo hiệu.', 'GDDP · An toàn'),
  ],
)

const nuocMam = bank(
  'gddp-da-nang-nam-o',
  'GDDP Đà Nẵng · Nước mắm Nam Ô',
  'Làng nghề, nguyên liệu, quy trình ủ và giá trị sản phẩm.',
  [
    q('Làng Nam Ô nằm ở đâu?', 'Cửa sông Cu Đê, dưới chân đèo Hải Vân', ['Xã đảo Tam Hải', 'Bên bãi biển Bàn Than', 'Trên đỉnh núi Ngũ Hành Sơn'], 'Bài học giới thiệu Nam Ô là làng cổ ở cửa sông Cu Đê, dưới chân đèo Hải Vân.', 'GDDP · Nam Ô'),
    q('Nghề truyền thống nổi tiếng của Nam Ô là nghề gì?', 'Làm nước mắm', ['Đan thuyền thúng', 'Dệt chiếu', 'Làm chum sành'], 'Nghề làm nước mắm truyền thống hình thành và phát triển ở Nam Ô.', 'GDDP · Nam Ô'),
    q('Nghề làm nước mắm Nam Ô được đưa vào danh mục di sản văn hóa phi vật thể quốc gia năm nào?', '2019', ['1828', '1904', '2026'], 'Tài liệu ghi nhận nghề làm nước mắm Nam Ô năm 2019.', 'GDDP · Nam Ô'),
    q('Nguyên liệu chính được đánh bắt để làm nước mắm Nam Ô là gì?', 'Cá cơm than', ['Cá voi', 'Tôm hùm', 'Rong biển'], 'Bài học nhắc những đàn cá cơm than đến vịnh Đà Nẵng khoảng tháng Giêng đến tháng Ba âm lịch.', 'GDDP · Nguyên liệu'),
    q('Cá đã ướp muối được ủ trong chum khoảng bao lâu?', '12 đến 18 tháng', ['3 đến 4 ngày', '4 đến 9 giờ', '40 đến 90 năm'], 'Tài liệu ghi cá được ủ trong chum từ 12 đến 18 tháng.', 'GDDP · Quy trình'),
    q('Sau khi ủ cá đủ thời gian, người làm mắm làm gì tiếp theo?', 'Lọc để lấy nước mắm', ['Đan cá thành thuyền', 'Phơi cá trên đá đen', 'Dệt cá thành chiếu'], 'Sau khi ủ đúng thời gian, cá được lọc để lấy nước mắm.', 'GDDP · Quy trình'),
    q('Dụng cụ nào được dùng để lọc nước mắm theo tài liệu?', 'Vuột tre lót vải sạch, bên dưới đặt thau', ['Lưới đánh cá và cây nêu', 'Chòi canh và phao cứu sinh', 'Khuôn làm đồ chơi bằng bột'], 'Bài học mô tả vuột tre giống cái phễu, có vải sạch và thau hứng.', 'GDDP · Quy trình'),
    q('Vì sao gọi nước mắm Nam Ô là “sản phẩm kết tinh từ biển”?', 'Cá cơm than và muối biển góp phần tạo nên sản phẩm', ['Vì được làm từ cát và đá', 'Vì chỉ dùng nước mưa', 'Vì được vẽ bằng bút thần'], 'Nguyên liệu biển, nhất là cá cơm than và muối, tạo nên hương vị nước mắm.', 'GDDP · Nguyên liệu'),
  ],
)

const thuyenThung = bank(
  'gddp-da-nang-thuyen-thung',
  'GDDP Đà Nẵng · Thuyền thúng Sơn Trà',
  'Nguyên liệu tre, cách đan, công đoạn hoàn thiện và công dụng.',
  [
    q('Thuyền thúng còn được gọi là gì?', 'Thúng chai', ['Thuyền giấy', 'Thuyền buồm', 'Chum thúng'], 'Bài học gọi thuyền thúng là thúng chai.', 'GDDP · Thuyền thúng'),
    q('Thuyền thúng thường có hình dạng gì?', 'Hình tròn', ['Hình tam giác', 'Hình ngôi sao', 'Hình chữ nhật dài'], 'Tài liệu mô tả thuyền thúng có hình dạng tròn.', 'GDDP · Thuyền thúng'),
    q('Nguyên liệu chính để làm thuyền thúng là gì?', 'Tre', ['Đá đen', 'Vải lụa', 'Gỗ cây chò'], 'Nan tre được cưa, chẻ, chuốt và phơi khô trước khi đan.', 'GDDP · Nguyên liệu'),
    q('Sau khi cưa chẻ và chuốt nan tre, người thợ làm gì?', 'Đan nan thành thân thúng', ['Ủ nan trong chum sành', 'Lọc nan qua vuột tre', 'Nhuộm nan bằng nước mắm'], 'Các nan tre được đan tạo thành thân thúng.', 'GDDP · Quy trình'),
    q('Người thợ phủ gì lên bề mặt thuyền để chống thấm?', 'Dầu rái', ['Nước mắm Nam Ô', 'Muối Đề Gi', 'Mực tàu'], 'Tài liệu ghi dầu rái được phủ lên thuyền để chống thấm và tăng độ bền.', 'GDDP · Quy trình'),
    q('Thuyền được phơi nắng khoảng bao lâu sau khi phủ dầu rái?', '3 đến 4 ngày', ['12 đến 18 tháng', '4 đến 9 giờ', '40 đến 50 ngày'], 'Bài học nêu phơi nắng 3–4 ngày cho dầu khô.', 'GDDP · Quy trình'),
    q('Một ưu điểm của thuyền thúng là gì?', 'Dễ xoay trở trong không gian hẹp', ['Chỉ đi được trên núi', 'Làm hoàn toàn bằng giấy', 'Không thể dùng gần bờ'], 'Thuyền thúng khó bị lật và dễ xoay trở ở chỗ hẹp, thuận tiện đánh bắt gần bờ.', 'GDDP · Công dụng'),
    q('Nghề đan thuyền thúng ở Sơn Trà hiện được tài liệu nhắc tại đâu?', 'Phường Thọ Quang', ['Xã Gò Nổi', 'Phường Sơn Trà, bãi Mỹ Khê', 'Cửa sông Cu Đê'], 'Bài học nêu làng Thọ Quang ở phường Sơn Trà là một nơi còn duy trì nghề.', 'GDDP · Làng nghề'),
  ],
)

const vietnameseReaders = bank(
  'tieng-viet-3-nhan-vat-bai-doc',
  'Tiếng Việt 3 · Nhân vật bài đọc',
  'Câu hỏi đọc hiểu từ “Cây bút thần”, “Đi tìm mặt trời” và “Người làm đồ chơi”.',
  [
    q('Trong bài “Cây bút thần”, Mã Lương yêu thích việc gì?', 'Vẽ', ['Đan thuyền', 'Làm nước mắm', 'Leo núi'], 'Mã Lương rất thích vẽ và luôn tập vẽ trên đất, trên đá.', 'Tiếng Việt 3 · Cây bút thần'),
    q('Ai tặng Mã Lương cây bút thần trong giấc mơ?', 'Một cụ già tóc bạc', ['Bác Nhân', 'Gõ kiến', 'Người cứu hộ'], 'Trong giấc mơ, một cụ già tóc bạc đưa Mã Lương cây bút sáng lấp lánh.', 'Tiếng Việt 3 · Cây bút thần'),
    q('Mã Lương dùng cây bút thần để làm gì cho người trong làng?', 'Vẽ những vật họ cần và giúp người nghèo', ['Vẽ vũ khí', 'Vẽ biển báo cấm tắm', 'Vẽ các bạn biến mất'], 'Bài đọc kể Mã Lương dùng bút vẽ cày và những vật cần thiết cho người nghèo.', 'Tiếng Việt 3 · Cây bút thần'),
    q('Trong bài “Đi tìm mặt trời”, ai nhận lời đi tìm mặt trời?', 'Gà Trống', ['Công', 'Liếu điếu', 'Chích chòe'], 'Gõ kiến hỏi nhiều bạn; chỉ Gà Trống nhận lời đi tìm mặt trời.', 'Tiếng Việt 3 · Đi tìm mặt trời'),
    q('Gõ kiến được giao việc gì trong câu chuyện?', 'Đi hỏi xem ai có thể đi tìm mặt trời', ['Đan một chiếc thuyền thúng', 'Ủ cá trong chum', 'Dựng cây nêu'], 'Gõ kiến đến từng nhà hỏi xem ai có thể giúp tìm mặt trời.', 'Tiếng Việt 3 · Đi tìm mặt trời'),
    q('Mặt trời tặng Gà Trống điều gì sau hành trình?', 'Một cụm lửa hồng trên đầu', ['Một chiếc chum sành', 'Một cây bút vẽ', 'Một vòng hoa biển'], 'Cuối câu chuyện, mặt trời tặng Gà Trống một cụm lửa hồng.', 'Tiếng Việt 3 · Đi tìm mặt trời'),
    q('Bác Nhân trong bài “Người làm đồ chơi” làm đồ chơi bằng gì?', 'Bột màu', ['Nan tre', 'Đá đen', 'Cá cơm than'], 'Bác Nhân là người làm đồ chơi bằng bột màu.', 'Tiếng Việt 3 · Người làm đồ chơi'),
    q('Các bạn nhỏ đã làm gì để giúp bác Nhân?', 'Cùng mua đồ chơi của bác', ['Giấu đồ chơi của bác', 'Đem thuyền thúng đi bán', 'Đổ nước vào chum mắm'], 'Câu chuyện kể bạn nhỏ rủ các bạn mua giúp đồ chơi của bác Nhân.', 'Tiếng Việt 3 · Người làm đồ chơi'),
  ],
)

export const LOCAL_LESSON_BANKS: readonly BankSnapshot[] = [
  history,
  communities,
  beaches,
  nuocMam,
  thuyenThung,
  vietnameseReaders,
]
