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
  'astra': {
    name: 'Trưng Trắc', title: 'Trưng Vương • Mê Linh', color: '#8b9dff', accent: '#cde1ff',
    skill: 'Cờ hội Mê Linh', intro: 'Năm 40, Trưng Trắc cùng em là Trưng Nhị phất cờ khởi nghĩa.', quote: 'Cờ hội tung bay!',
  },
  'gale': {
    name: 'Trưng Nhị', title: 'Nữ tướng • Mê Linh', color: '#45d9aa', accent: '#c4fff3',
    skill: 'Vòng khiên đoàn kết', intro: 'Trưng Nhị sát cánh cùng chị trong cuộc khởi nghĩa Hai Bà Trưng.', quote: 'Cùng nhau tiến bước!',
  },
  'ignis': {
    name: 'Quang Trung', title: 'Hoàng đế • Tây Sơn', color: '#53aaff', accent: '#d7eeff',
    skill: 'Nhịp trống Tây Sơn', intro: 'Xuân Kỷ Dậu 1789, Quang Trung dẫn quân tiến vào Thăng Long.', quote: 'Nhịp trống vang xa!',
  },
  'aegis': {
    name: 'Ngô Quyền', title: 'Bạch Đằng • Năm 938', color: '#35cbe9', accent: '#bef7ff',
    skill: 'Sóng Bạch Đằng', intro: 'Năm 938, Ngô Quyền chỉ huy trận thắng trên sông Bạch Đằng.', quote: 'Sóng sông dâng cao!',
  },
  'zero-x': {
    name: 'Nguyễn Trãi', title: 'Nhà văn • Lam Sơn', color: '#98a6ff', accent: '#e2ddff',
    skill: 'Nét bút Lam Sơn', intro: 'Nguyễn Trãi giúp nghĩa quân Lam Sơn và viết Bình Ngô đại cáo.', quote: 'Nét bút mở trang sử!',
  },
  'spark': {
    name: 'Chu Văn An', title: 'Nhà giáo • Thời Trần', color: '#65dfc5', accent: '#d8fff4',
    skill: 'Trang sách mở', intro: 'Thầy Chu Văn An từng dạy học ở Quốc Tử Giám.', quote: 'Mở sách, khám phá điều hay!',
  },
}
