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
  'zero-x': {
    name: 'Mã Lương', title: 'Bạn nhỏ yêu hội họa • Tiếng Việt 3', color: '#8d91dc', accent: '#dfe4ff',
    highlight: 'Nét vẽ sẻ chia', fact: 'Trong bài đọc “Cây bút thần”, Mã Lương dùng cây bút vẽ để giúp những người nghèo trong làng.',
  },
  'spark': {
    name: 'Gà Trống', title: 'Người bạn của muôn loài • Tiếng Việt 3', color: '#8db9d9', accent: '#e1f6ff',
    highlight: 'Hành trình tìm mặt trời', fact: 'Trong bài đọc “Đi tìm mặt trời”, Gà Trống nhận lời đi tìm mặt trời để đem ánh sáng về cho muôn loài.',
  },
}
