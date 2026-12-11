// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import type { Pose } from '../data/characters'
import type { CharacterId, Difficulty, Side } from '../engine/battleTypes'
import type { AudioPreference, FightRulesPreference } from '../storage/bankStore'
import { defaultRules } from '../storage/bankStore'
import { shouldMirrorHomeFighter } from './homeStageModel'

export const LOBBY_ATTACK_FLASH_MS = 500

export const DEFAULT_LOBBY_AUDIO: Readonly<AudioPreference> = {
  bgm: true,
  sfx: true,
  voice: true,
  en: true,
  autoRead: false,
}

export interface LobbyAiPill {
  readonly id: Difficulty
  readonly label: string
}

export const LOBBY_AI_PILLS: readonly LobbyAiPill[] = [
  { id: 'easy', label: 'Dễ · Chậm rãi' },
  { id: 'normal', label: 'Vừa · Cân bằng' },
  { id: 'hard', label: 'Khó · Nhanh hơn' },
] as const

export interface MultiplierPreset {
  readonly id: string
  readonly label: string
  readonly note: string
  readonly p1Tenths: number
  readonly p2Tenths: number
}

export const LOBBY_MULTIPLIER_PRESETS: readonly MultiplierPreset[] = [
  { id: '13-8', label: '1,3 lần so với 0,8 lần', note: 'Gần 1,5 lần', p1Tenths: 13, p2Tenths: 8 },
  { id: '17-7', label: '1,7 lần so với 0,7 lần', note: 'Gần 2 lần', p1Tenths: 17, p2Tenths: 7 },
  { id: '10-10', label: '1 lần mỗi bên', note: 'Mức cân bằng', p1Tenths: 10, p2Tenths: 10 },
] as const

/**
 * Bench ordering per side so the 5 unselected fighters always form a balanced
 * 3 (back row) + 2 (mid row) echelon matching the approved Lobby 2.0 layout.
 */
const P1_BENCH_ORDER: readonly CharacterId[] = ['na', 'bac-nhan', 'coc', 'zero-x', 'spark', 'trung-trac']
const P2_BENCH_ORDER: readonly CharacterId[] = ['trung-trac', 'bac-nhan', 'na', 'coc', 'zero-x', 'spark']

export interface LobbyBenchFormation {
  readonly topRow: readonly CharacterId[]
  readonly bottomRow: readonly CharacterId[]
}

export function getLobbyBenchFormation(side: Side, selectedId: CharacterId): LobbyBenchFormation {
  const order = side === 'P1' ? P1_BENCH_ORDER : P2_BENCH_ORDER
  const bench = order.filter((id) => id !== selectedId)
  return {
    topRow: bench.slice(0, 3),
    bottomRow: bench.slice(3, 5),
  }
}

export function shouldMirrorLobbyFighter(id: CharacterId, side: Side): boolean {
  return shouldMirrorHomeFighter(id, side === 'P1' ? 'right' : 'left')
}

export interface SpriteCalibration {
  readonly anchorY: number
  readonly scaleCorrection: number
}

/**
 * Foot baseline anchorY & scaleCorrection extracted from public/assets/characters/sprite-metrics.json
 * (verified by tests/lobbyPage.test.ts) so all 6 fighters stand on the exact floor ring baseline
 * and do not vertically hop during the 500ms attack pose flash.
 */
export const LOBBY_SPRITE_METRICS: Readonly<Record<CharacterId, Readonly<Record<'idle' | 'attack', SpriteCalibration>>>> = {
  'aegis': {
    idle: { anchorY: 0.969072, scaleCorrection: 1.000000 },
    attack: { anchorY: 0.969072, scaleCorrection: 1.050096 },
  },
  'astra': {
    idle: { anchorY: 0.969072, scaleCorrection: 1.000000 },
    attack: { anchorY: 0.969072, scaleCorrection: 1.159574 },
  },
  'gale': {
    idle: { anchorY: 0.969072, scaleCorrection: 1.000000 },
    attack: { anchorY: 0.969072, scaleCorrection: 1.056202 },
  },
  'ignis': {
    idle: { anchorY: 0.969072, scaleCorrection: 1.000000 },
    attack: { anchorY: 0.969072, scaleCorrection: 1.054159 },
  },
  'spark': {
    idle: { anchorY: 0.969072, scaleCorrection: 1.000000 },
    attack: { anchorY: 0.969072, scaleCorrection: 1.000000 },
  },
  'go-kien': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'coc': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'tho-con': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'trung-trac': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'trung-nhi': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'trai-dat': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'na': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'co-li-a': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'dieu': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'meo-anh': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'meo-em': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'chau-chau': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'giun-dat': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'bac-kien': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'chi': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'son': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'thang': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'hai': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'duong': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'an': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'minh': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'bang': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'thu': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'va-li-a': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'ong-dung': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'ba-dung': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'ong-duong': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'bac-si': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'bac-ho': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'nhim': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'de-than': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'nam': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'huy-go': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'cu-gia': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'troi': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'bac-nhan': { idle: { anchorY: .985, scaleCorrection: 1 }, attack: { anchorY: .985, scaleCorrection: 1 } },
  'zero-x': {
    idle: { anchorY: 0.969072, scaleCorrection: 1.000000 },
    attack: { anchorY: 0.969072, scaleCorrection: 1.005535 },
  },
}

const REFERENCE_ANCHOR_Y = 0.95

export function getLobbyFootOffsetPct(id: CharacterId, pose: Extract<Pose, 'idle' | 'attack'>): number {
  const { anchorY } = LOBBY_SPRITE_METRICS[id][pose]
  return Number(((REFERENCE_ANCHOR_Y - anchorY) * 100).toFixed(2))
}

export function getLobbyPoseScale(id: CharacterId, pose: Extract<Pose, 'idle' | 'attack'>): number {
  return LOBBY_SPRITE_METRICS[id][pose].scaleCorrection
}

export interface MultiplierDisplayInfo {
  readonly formatted: string
  readonly isDefault: boolean
  readonly badgeText: string
  readonly hintText: string
  readonly popoverBadge: string
}

export function formatMultiplierInfo(tenths: number, side: Side): MultiplierDisplayInfo {
  const formatted = `${(tenths / 10).toFixed(1)}x`
  if (tenths === 10) {
    return {
      formatted,
      isDefault: true,
      badgeText: 'Sát thương chuẩn',
      hintText: side === 'P1' ? 'Mức cân bằng mặc định · Có thể tùy chỉnh' : 'Điều chỉnh độc lập từ 0,5x đến 2,0x',
      popoverBadge: `${formatted} · Sát thương chuẩn`,
    }
  }
  if (tenths > 10) {
    const pct = Math.round((tenths - 10) * 10)
    return {
      formatted,
      isDefault: false,
      badgeText: `+${pct}% Sát thương`,
      hintText: `Hỗ trợ câu khó +${pct}% · phù hợp câu dài`,
      popoverBadge: `${formatted} · +${pct}% Sát thương`,
    }
  }
  const pct = Math.round((10 - tenths) * 10)
  return {
    formatted,
    isDefault: false,
    badgeText: `-${pct}% Sát thương`,
    hintText: `Điều chỉnh cân bằng -${pct}% · phù hợp tính nhẩm nhanh`,
    popoverBadge: `${formatted} · -${pct}% Sát thương`,
  }
}

export function formatAudioSummary(audio: AudioPreference): { shortText: string; detailText: string } {
  const detailText = [
    `Nhạc nền ${audio.bgm ? 'Bật' : 'Tắt'}`,
    `Âm thanh ${audio.sfx ? 'Bật' : 'Tắt'}`,
    `Giọng thông báo ${audio.voice ? 'Bật' : 'Tắt'}`,
    `Đọc tiếng Anh ${audio.en ? 'Bật' : 'Tắt'}`,
    `Tự động đọc ${audio.autoRead ? 'Bật' : 'Tắt'}`,
  ].join(' · ')

  const coreOn = Number(audio.bgm) + Number(audio.sfx) + Number(audio.voice) + Number(audio.en)
  if (coreOn === 4 && !audio.autoRead) {
    return { shortText: 'Bật', detailText }
  }
  if (coreOn === 4 && audio.autoRead) {
    return { shortText: 'Bật · Tự động đọc', detailText }
  }
  if (coreOn === 0 && !audio.autoRead) {
    return { shortText: 'Tắt hết', detailText }
  }
  if (coreOn === 0 && audio.autoRead) {
    return { shortText: 'Chỉ tự động đọc', detailText }
  }
  return {
    shortText: `${coreOn}/4 bật${audio.autoRead ? ' · Tự động đọc' : ''}`,
    detailText,
  }
}

export interface CustomRulesAnalysis {
  readonly customCount: number
  readonly hasCustom: boolean
  readonly items: readonly string[]
  readonly summaryText: string
}

export function analyzeCustomRules(
  rules: FightRulesPreference,
  audio: AudioPreference,
): CustomRulesAnalysis {
  const defaults = defaultRules()
  const items: string[] = []

  if (rules.matchFormat !== defaults.matchFormat) {
    items.push(`Thể thức ${rules.matchFormat === 'BO3' ? 'Thắng 2 trong 3 hiệp' : 'Một hiệp'}`)
  }
  if (rules.maxHp !== defaults.maxHp) {
    items.push(`Máu ${rules.maxHp}`)
  }
  if (rules.roundMs !== defaults.roundMs) {
    items.push(`Thời lượng ${rules.roundMs === null ? 'Đấu không giới hạn' : `${rules.roundMs / 1000} giây`}`)
  }
  if (rules.questionMs !== defaults.questionMs) {
    items.push(`Thời gian mỗi câu ${rules.questionMs === null ? 'Tắt' : `${rules.questionMs / 1000} giây`}`)
  }
  if (rules.mistakeHeal !== defaults.mistakeHeal) {
    items.push('Câu sai hiện đáp án đúng')
  }

  if (audio.bgm !== DEFAULT_LOBBY_AUDIO.bgm) items.push(`Nhạc nền ${audio.bgm ? 'Bật' : 'Tắt'}`)
  if (audio.sfx !== DEFAULT_LOBBY_AUDIO.sfx) items.push(`Âm thanh arcade ${audio.sfx ? 'Bật' : 'Tắt'}`)
  if (audio.voice !== DEFAULT_LOBBY_AUDIO.voice) items.push(`Giọng thông báo ${audio.voice ? 'Bật' : 'Tắt'}`)
  if (audio.en !== DEFAULT_LOBBY_AUDIO.en) items.push(`Đọc tiếng Anh ${audio.en ? 'Bật' : 'Tắt'}`)
  if (audio.autoRead !== DEFAULT_LOBBY_AUDIO.autoRead) items.push(`Tự đọc tiếng Anh ${audio.autoRead ? 'Bật' : 'Tắt'}`)

  const customCount = items.length
  if (customCount === 0) {
    return {
      customCount: 0,
      hasCustom: false,
      items,
      summaryText: 'Đang dùng luật mặc định',
    }
  }
  if (customCount <= 2) {
    return {
      customCount,
      hasCustom: true,
      items,
      summaryText: `Đã tùy chỉnh ${customCount} mục: ${items.join(' · ')}`,
    }
  }
  return {
    customCount,
    hasCustom: true,
    items,
    summaryText: `Đã tùy chỉnh ${customCount} mục`,
  }
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}
