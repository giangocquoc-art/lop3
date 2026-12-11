// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import { AI_PRESETS, RULES, STEP_MS } from '../config/tuning'
import { CHARACTERS } from '../data/characters'
import { otherSide } from '../engine/battleTypes'
import type { BattleMode, CharacterId, Difficulty, FighterOutcome, Outcome } from '../engine/battleTypes'
import type { ArcadeIconName } from './ui/ArcadeIcon'

const NATIVE_FACING_RIGHT: Readonly<Record<CharacterId, boolean>> = {
  astra: true,
  ignis: true,
  'go-kien': true,
  'coc': true,
  'tho-con': true,
  'trung-trac': true,
  'trung-nhi': true,
  'trai-dat': true,
  'na': true,
  'co-li-a': true,
  'dieu': true,
  'meo-anh': true,
  'meo-em': true,
  'chau-chau': true,
  'giun-dat': true,
  'bac-kien': true,
  'chi': true,
  'son': true,
  'thang': true,
  'hai': true,
  'duong': true,
  'an': true,
  'minh': true,
  'bang': true,
  'thu': true,
  'va-li-a': true,
  'ong-dung': true,
  'ba-dung': true,
  'ong-duong': true,
  'bac-si': true,
  'bac-ho': true,
  'nhim': true,
  'de-than': true,
  'nam': true,
  'huy-go': true,
  'cu-gia': true,
  'troi': true,
  'bac-nhan': true,
  'zero-x': true,
  aegis: false,
  gale: false,
  spark: false,
}

export function shouldMirrorSplashPortrait(characterId: CharacterId, targetFacing: 'right' | 'left'): boolean {
  const facesRight = NATIVE_FACING_RIGHT[characterId]
  return targetFacing === 'right' ? !facesRight : facesRight
}

export type MvpSplashVariant = 'VICTORY' | 'DEFEAT' | 'DRAW'
export type MvpSplashStage = 'sweep' | 'hold' | 'exit' | 'done'

export interface SplashMedal {
  readonly id: 'ult-finish' | 'ult-pressure' | 'combo' | 'perfect' | 'comeback' | 'accuracy' | 'speed' | 'gap'
  readonly variant: 'gold' | 'crimson' | 'emerald' | 'cyan' | 'slate'
  readonly icon: ArcadeIconName
  readonly title: string
  readonly detail: string
}

export interface SplashTimeline {
  readonly totalMs: number
  readonly sweepEndMs: number
  readonly holdEndMs: number
  readonly skipUnlockMs: number
  readonly reducedMotion: boolean
}

export interface SkipKeyLike {
  readonly code: string
  readonly repeat?: boolean
  readonly isComposing?: boolean
  readonly altKey?: boolean
  readonly ctrlKey?: boolean
  readonly metaKey?: boolean
  readonly shiftKey?: boolean
  readonly defaultPrevented?: boolean
}

export interface SplashKeyboardEventLike extends SkipKeyLike {
  preventDefault: () => void
  stopPropagation: () => void
}

export const FOOTER_SECONDARY_GUARD_MS = 250

export function resolveSplashVariant(result: Outcome, mode: BattleMode): MvpSplashVariant {
  if (result.winner === 'DRAW') return 'DRAW'
  if (mode === 'PVE' && result.winner === 'P2') return 'DEFEAT'
  return 'VICTORY'
}

export function countFighterMistakes(fighter: FighterOutcome): number {
  const fromWrong = fighter.wrong.reduce((sum, item) => sum + item.count, 0)
  const fromTotals = Math.max(0, fighter.answered - fighter.correct)
  return Math.max(fromWrong, fromTotals)
}

export function isPerfectPerformance(fighter: FighterOutcome): boolean {
  return fighter.answered > 0 && countFighterMistakes(fighter) === 0 && fighter.correct === fighter.answered
}

export function accuracyPercent(fighter: FighterOutcome): number | null {
  if (fighter.answered <= 0) return null
  return Math.round((fighter.correct / fighter.answered) * 100)
}

export function formatAccuracyLabel(correct: number, answered: number): string {
  if (answered <= 0) return '—'
  return `${Math.round((correct / answered) * 100)}%`
}

export function formatDrawBadgeText(result: Outcome): string {
  if (result.matchFormat === 'BO3' && result.reason !== 'TIME_OVER') {
    return 'Hòa sau 3 hiệp · Ngang tài'
  }
  return 'Hết giờ · Máu và tỷ lệ đúng bằng nhau'
}

export function avgSecondsText(fighter: FighterOutcome): string | null {
  if (fighter.answered <= 0) return null
  return ((fighter.responseTicks * STEP_MS) / fighter.answered / 1000).toFixed(1)
}

export function computeSplashMedals(result: Outcome, mode: BattleMode): readonly SplashMedal[] {
  const variant = resolveSplashVariant(result, mode)
  const maxHp = Math.max(1, result.maxHp || RULES.maxHp)

  if (variant === 'DRAW') {
    return []
  }

  if (variant === 'DEFEAT') {
    const player = result.fighters.P1
    const ai = result.fighters.P2
    const medals: SplashMedal[] = []
    const pct = accuracyPercent(player)
    const avg = avgSecondsText(player)

    if (player.maxCombo >= 2) {
      medals.push({
        id: 'combo',
        variant: 'cyan',
        icon: 'flame',
        title: `Liên chiêu dài nhất ${player.maxCombo} lượt`,
        detail: `LIÊN CHIÊU ×${player.maxCombo}`,
      })
    }

    if (player.answered > 0 && pct !== null) {
      if (isPerfectPerformance(player)) {
        medals.push({
          id: 'perfect',
          variant: 'emerald',
          icon: 'check',
          title: 'Xuất sắc · Đúng 100%',
          detail: `${player.answered} câu đều đúng`,
        })
      } else {
        medals.push({
          id: 'accuracy',
          variant: 'emerald',
          icon: 'check',
          title: `Tỷ lệ đúng ${pct}%`,
          detail: `Trả lời đúng ${player.correct}/${player.answered}`,
        })
      }
    }

    if (player.answered > 0 && avg) {
      medals.push({
        id: 'speed',
        variant: 'slate',
        icon: 'bolt',
        title: `Trung bình ${avg} giây/câu`,
        detail: `Trả lời ${player.answered} câu`,
      })
    }

    if (medals.length === 0) {
      medals.push({
        id: 'gap',
        variant: 'slate',
        icon: 'pvp-swords',
        title: `Em ghi ${maxHp - player.hp} điểm`,
        detail: 'Ôn câu sai và thử lại nhé',
      })
    }

    return medals.slice(0, 3)
  }

  // VICTORY
  const winnerSide = result.winner === 'DRAW' ? 'P1' : result.winner
  const winner = result.fighters[winnerSide]
  const winnerChar = CHARACTERS[winner.characterId]
  const medals: SplashMedal[] = []
  const pct = accuracyPercent(winner)
  const avg = avgSecondsText(winner)
  const perfect = isPerfectPerformance(winner)
  const clutch = winner.hp > 0 && winner.hp / maxHp <= 0.25

  if (result.finishedByUlt && result.reason === 'KO') {
    medals.push({
      id: 'ult-finish',
      variant: 'gold',
      icon: 'flame',
      title: 'Bứt tốc về đích',
      detail: `${winnerChar.highlight} · Về đích`,
    })
  } else if (winner.ults > 0) {
    medals.push({
      id: 'ult-pressure',
      variant: 'gold',
      icon: 'bolt',
      title: 'Bứt tốc nổi bật',
      detail: `Bứt tốc ×${winner.ults} · Tăng thêm điểm`,
    })
  }

  if (winner.maxCombo >= 3) {
    medals.push({
      id: 'combo',
      variant: 'crimson',
      icon: 'bolt',
      title: `Chuỗi đúng dài nhất ${winner.maxCombo} câu`,
      detail: `CHUỖI ĐÚNG ×${winner.maxCombo}`,
    })
  }

  if (perfect) {
    medals.push({
      id: 'perfect',
      variant: 'emerald',
      icon: 'check',
      title: 'Xuất sắc · Đúng 100%',
      detail: avg ? `${winner.answered} câu đều đúng · Trung bình ${avg} giây` : `${winner.answered} câu đều đúng`,
    })
  } else if (clutch) {
    medals.push({
      id: 'comeback',
      variant: 'crimson',
      icon: 'shield',
      title: 'Sắp chạm mốc điểm',
      detail: `Còn ${winner.hp} điểm để về đích`,
    })
  } else if (winner.answered > 0 && pct !== null) {
    medals.push({
      id: 'accuracy',
      variant: 'emerald',
      icon: 'check',
      title: `Tỷ lệ đúng ${pct}%`,
      detail: avg ? `Trả lời đúng ${winner.correct}/${winner.answered} · Trung bình ${avg} giây` : `Trả lời đúng ${winner.correct}/${winner.answered}`,
    })
  }

  // Fill up to 3 medals when earlier high-priority slots were unused
  if (medals.length < 3 && clutch && !medals.some((m) => m.id === 'comeback')) {
    medals.push({
      id: 'comeback',
      variant: 'crimson',
      icon: 'shield',
      title: 'Sắp chạm mốc điểm',
      detail: `Còn ${winner.hp} điểm để về đích`,
    })
  }

  if (medals.length < 3 && !perfect && winner.answered > 0 && pct !== null && !medals.some((m) => m.id === 'accuracy')) {
    medals.push({
      id: 'accuracy',
      variant: 'emerald',
      icon: 'check',
      title: `Tỷ lệ đúng ${pct}%`,
      detail: avg ? `Trả lời đúng ${winner.correct}/${winner.answered} · Trung bình ${avg} giây` : `Trả lời đúng ${winner.correct}/${winner.answered}`,
    })
  }

  if (medals.length < 2 && winner.answered > 0 && avg) {
    medals.push({
      id: 'speed',
      variant: 'cyan',
      icon: 'timer',
      title: `Trung bình ${avg} giây/câu`,
      detail: `Đã trả lời ${winner.answered} câu`,
    })
  }

  return medals.slice(0, 3)
}

export function computeDefeatEncouragement(result: Outcome, aiDifficulty: Difficulty = 'normal'): string {
  const player = result.fighters.P1
  const ai = result.fighters.P2
  const maxHp = Math.max(1, result.maxHp || RULES.maxHp)
  const diffLabel = AI_PRESETS[aiDifficulty].shortLabel

  if (ai.hp > 0 && ai.hp <= Math.round(maxHp * 0.3)) {
    return `Máy đang có ${maxHp - ai.hp} điểm ở mức ${diffLabel}. Ôn câu sai rồi thử lại nhé.`
  }
  const correctGap = ai.correct - player.correct
  if (correctGap > 0 && correctGap <= 3) {
    return `Sắp thắng đối thủ mức ${diffLabel}, chỉ cần trả lời đúng thêm ${correctGap} câu! Ôn câu sai rồi thử lại nhé.`
  }
  if (player.wrong.length > 0) {
    return `Trận này có ${player.wrong.length} câu sai. Ôn lại và tiếp tục cố gắng!`
  }
  return `Bạn đã chơi rất tốt trước đối thủ mức ${diffLabel}. Hãy luyện thêm rồi thử lại!`
}

export function opponentSideOf(result: Outcome): 'P1' | 'P2' {
  return result.winner === 'DRAW' ? 'P2' : otherSide(result.winner)
}

export function buildSplashTimeline(
  mvpSplashMs: number,
  mvpSplashSkipMs: number,
  reducedMotion: boolean,
): SplashTimeline {
  const safeTotal = Math.max(0, Math.round(mvpSplashMs))
  if (safeTotal === 0) {
    return { totalMs: 0, sweepEndMs: 0, holdEndMs: 0, skipUnlockMs: 0, reducedMotion }
  }
  if (reducedMotion) {
    const total = Math.min(safeTotal, 300)
    return {
      totalMs: total,
      sweepEndMs: 0,
      holdEndMs: Math.round(total * 0.55),
      skipUnlockMs: 0,
      reducedMotion: true,
    }
  }
  const scale = safeTotal / 1900
  const sweepEndMs = Math.round(250 * scale)
  const holdEndMs = Math.round(1150 * scale)
  const skipUnlockMs = Math.min(safeTotal, Math.max(0, Math.round(mvpSplashSkipMs)))
  return { totalMs: safeTotal, sweepEndMs, holdEndMs, skipUnlockMs, reducedMotion: false }
}

export function canSkipSplash(elapsedMs: number, timeline: SplashTimeline): boolean {
  if (timeline.totalMs <= 0) return true
  return elapsedMs >= timeline.skipUnlockMs
}

export function getSplashStage(elapsedMs: number, timeline: SplashTimeline): MvpSplashStage {
  if (timeline.totalMs <= 0 || elapsedMs >= timeline.totalMs) return 'done'
  if (elapsedMs < timeline.sweepEndMs) return 'sweep'
  if (elapsedMs < timeline.holdEndMs) return 'hold'
  return 'exit'
}

export function isSplashSkipKey(event: SkipKeyLike): boolean {
  if (
    event.repeat ||
    event.isComposing ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.defaultPrevented
  ) {
    return false
  }
  return event.code === 'Space' || event.code === 'Enter' || event.code === 'Escape'
}

export function handleSplashKeyDown(
  event: SplashKeyboardEventLike,
  canSkipNow: boolean,
  onSkip: () => void,
): boolean {
  const isSkipCode = event.code === 'Space' || event.code === 'Enter' || event.code === 'Escape'
  if (!isSkipCode) return false
  const shouldSkip = isSplashSkipKey(event)
  event.preventDefault()
  event.stopPropagation()
  if (shouldSkip && canSkipNow) {
    onSkip()
    return true
  }
  return false
}
