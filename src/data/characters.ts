// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import { inlineSprites } from 'virtual:character-assets'
import type { CharacterId } from '../engine/battleTypes'

export const POSES = ['idle', 'attack', 'hurt', 'ult'] as const
export type Pose = typeof POSES[number]

const assets = import.meta.env.BASE_URL + 'assets/characters/'
export const metricsUrl = assets + 'sprite-metrics.json'
export const spriteUrl = (id: CharacterId, pose: Pose = 'idle') =>
  inlineSprites?.[id + '/' + pose] ?? (assets + id + '/' + pose + '.webp')

export interface FighterIdentity {
  name: string
  title: string
  color: string
  accent: string
  skill: string
  intro: string
  quote: string
}

export const CHARACTERS: Record<CharacterId, FighterIdentity> = {
  astra: { name: 'Tinh Ngữ', title: 'Học giả tinh giới', color: '#A855F7', accent: '#F59E0B',
    skill: 'Tinh Vân Bùng Nổ', intro: 'Điểm yếu của bạn đã được ghi trong sách.', quote: 'Các vì sao trở về quỹ đạo — trận đấu kết thúc!' },
  gale: { name: 'Lăng Phong', title: 'Lãng khách bóng xanh', color: '#10B981', accent: '#E2E8F0',
    skill: 'Thanh Minh Tuyệt Ảnh', intro: 'Ra đòn đi, đừng chậm một nhịp.', quote: 'Gió lướt không bóng — một đòn quyết định!' },
  ignis: { name: 'Xích Diễm', title: 'Võ sĩ hỏa quyền', color: '#EF4444', accent: '#FB923C',
    skill: 'Xích Diễm Thăng Long', intro: 'Khởi động xong rồi, đỡ đòn nào!', quote: 'Bùng cháy nào — Xích Diễm Thăng Long!' },
  aegis: { name: 'Lôi Thuẫn', title: 'Kỹ sư giáp thép', color: '#38BDF8', accent: '#CBD5E1',
    skill: 'Pháo điện từ Thiên Khung', intro: 'Phòng tuyến đã sẵn sàng, hãy tấn công đi.', quote: 'Quá tải năng lượng — Pháo Thiên Khung!' },
  'zero-x': { name: 'Robot số 0', title: 'Chiến binh xung điện', color: '#FACC15', accent: '#64748B',
    skill: 'Quá tải độ không', intro: 'Đã khóa mục tiêu, đang tính tỷ lệ thắng… 99,8%.', quote: 'Kích hoạt giao thức kết thúc — Quá tải độ không!' },
  spark: { name: 'Tia Chớp Nhỏ', title: 'Thiếu niên tốc điện', color: '#EC4899', accent: '#22D3EE',
    skill: 'Liên kích siêu quang', intro: 'Đừng xem thường mình nhỏ bé, bạn chưa chắc trả lời nhanh bằng mình đâu!', quote: 'Siêu tích lực — ánh sáng bùng nổ!' },
}
