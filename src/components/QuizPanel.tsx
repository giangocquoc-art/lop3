// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import { memo, useCallback } from 'react'
import type { CSSProperties } from 'react'
import { AI_PRESETS, RULES, STEP_MS, ultimateDamage } from '../config/tuning'
import { CHARACTERS } from '../data/characters'
import { speechText } from '../engine/audioEngine'
import type { BattleRuntime } from '../engine/battleRuntime'
import { CHOICES } from '../engine/battleTypes'
import type { CharacterId, Difficulty, QuestionSlot, Side } from '../engine/battleTypes'
import { ArcadeBadge } from './ui/ArcadeBadge'
import { ArcadeIcon } from './ui/ArcadeIcon'
import { ArcadePanel } from './ui/ArcadePanel'
import { OptionButton } from './ui/OptionButton'
import type { OptionState } from './ui/OptionButton'
import { UltGaugeButton } from './ui/UltGaugeButton'

export const CONTROLS = {
  P1: { answers: ['KeyA', 'KeyS', 'KeyD', 'KeyF'], caps: ['A', 'S', 'D', 'F'], ultimate: ['KeyW', 'KeyQ'], ultCap: 'W' },
  P2: { answers: ['KeyJ', 'KeyK', 'KeyL', 'Semicolon'], caps: ['J', 'K', 'L', ';'], ultimate: ['KeyI', 'KeyU'], ultCap: 'I' },
} as const

export type PanelFlash = { seq: number; kind: 'hit' | 'combo' | 'unlock' }

export interface QuizPanelProps {
  side: Side
  characterId: CharacterId
  bankName: string
  bankQuestionCount: number
  damageTenths: number
  slot: QuestionSlot
  drawSeq: number
  charge: number
  stunDuration: number
  ultWindowRemainingMs: number
  ultWindowTotalMs: number
  fighting: boolean
  introCovered: boolean
  locked: boolean
  stunRemainingMs: number
  isAi: boolean
  aiDifficulty: Difficulty | null
  aiWarning: boolean
  aiWarnRemainingMs: number
  aiProgressPercent: number
  aiMoodText: string
  ultUrgent: boolean
  runtime: BattleRuntime
  voice: boolean
  speak: (text: string) => void
  flash: PanelFlash | null
}

export const QuizPanel = memo(function QuizPanel({
  side,
  characterId,
  bankName,
  bankQuestionCount,
  damageTenths,
  slot,
  drawSeq,
  charge,
  stunDuration,
  ultWindowRemainingMs,
  ultWindowTotalMs,
  fighting,
  introCovered,
  locked,
  stunRemainingMs,
  isAi,
  aiDifficulty,
  aiWarning,
  aiWarnRemainingMs,
  aiProgressPercent,
  aiMoodText,
  ultUrgent,
  runtime,
  voice,
  speak,
  flash,
}: QuizPanelProps) {
  const character = CHARACTERS[characterId]
  const { current } = slot
  const keys = CONTROLS[side]
  const aiPreset = isAi && aiDifficulty ? AI_PRESETS[aiDifficulty] : null
  const enabled = !isAi && fighting && slot.kind === 'READY'
  const text = speechText(current.question)
  const triggerUlt = useCallback(() => runtime.ult(side), [runtime, side])
  const variables = {
    '--fighter': character.color,
    '--stun-progress': stunRemainingMs / (stunDuration * STEP_MS || 1),
    '--ai-progress': aiProgressPercent / 100,
  } as CSSProperties
  const stemSize = current.question.stem.length <= 12 ? 'short' : current.question.stem.length <= 28 ? 'medium' : 'long'

  return <ArcadePanel className={'quiz-panel ' + (locked ? 'stunned ' : '') + (isAi ? 'ai-controlled ' : '') + (introCovered ? 'intro-covered ' : '')} style={variables} label={side + ' Khu vực trả lời'}>
    {flash && <span className="panel-impact" key={flash.seq} data-flash={flash.kind} aria-hidden="true" />}
    <UltGaugeButton
      hotkey={keys.ultCap}
      skill={character.skill}
      charge={charge}
      damage={ultimateDamage(damageTenths)}
      enabled={fighting}
      trigger={triggerUlt}
      aiWarning={aiWarning}
      isAi={isAi}
      ultWindowRemainingMs={ultWindowRemainingMs}
      ultWindowTotalMs={ultWindowTotalMs}
      ultUrgent={ultUrgent}
      aiWarnRemainingMs={aiWarnRemainingMs}
    />
    <div className="question-box" data-covered={introCovered ? 'true' : undefined}>
      <div className="question-kicker">
        <ArcadeBadge variant={locked ? 'crimson' : isAi ? 'gold' : side === 'P1' ? 'slate' : 'cyan'}>
          {locked ? 'Choáng · Khóa trả lời' : isAi && aiPreset ? 'Máy · ' + aiPreset.shortLabel : side}
        </ArcadeBadge>
        <span>{bankName} · {bankQuestionCount} câu · Câu {drawSeq}</span>
        {text && !isAi && <button className="en-button" type="button" disabled={!voice || !enabled}
          aria-label={voice ? 'Đọc câu hỏi' : 'Không có giọng tiếng Anh khi chơi ngoại tuyến'} onClick={() => speak(text)}>
          <ArcadeIcon name="volume-on" size={14} /> Đọc câu hỏi
        </button>}
        {isAi && <span className="ai-live-tag" aria-live="off">{locked ? 'Máy bị choáng' : fighting ? aiMoodText : 'Máy đang chờ'}</span>}
      </div>
      <div className="question-line" aria-hidden={introCovered ? true : undefined}>
        <strong className={'question-stem stem-' + stemSize}>{current.question.stem}</strong>
        {text && !isAi && <span className="question-help">Môn Tiếng Anh · Hãy chọn đáp án đúng</span>}
      </div>
      {isAi && <div className="ai-think-track" aria-label="Tiến độ suy nghĩ của máy" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={aiProgressPercent}>
        <i style={{ width: `${aiProgressPercent}%` }} />
      </div>}
      {introCovered && <div className="intro-cover-veil" aria-live="off">
        <span><ArcadeIcon name="pvp-swords" size={16} /> Sẵn sàng · Mở câu hỏi khi hết đếm ngược</span>
      </div>}
    </div>
    <div className="options" data-side={side} data-ai={isAi ? 'true' : undefined} data-covered={introCovered ? 'true' : undefined} aria-hidden={introCovered ? true : undefined}>
      {CHOICES.map((choice) => {
        let answerState: OptionState = isAi ? 'locked' : enabled ? 'ready' : 'locked'
        if (slot.kind === 'FEEDBACK') {
          if (slot.chosen === choice) answerState = slot.correct ? 'correct' : 'wrong'
          else if (!slot.correct && choice === current.correctIndex) answerState = 'solution'
        }
        return <OptionButton key={choice} hotkey={isAi ? String(choice + 1) : keys.caps[choice]} option={current.shown[choice]}
          state={answerState} enabled={enabled} choose={() => runtime.answer(side, current.token, choice)} />
      })}
      {introCovered && <div className="options-cover-veil" aria-hidden="true">
        <strong><ArcadeIcon name="pvp-swords" size={18} /> Câu hỏi đang khóa</strong>
        <small>{isAi ? 'Máy đã sẵn sàng · Bắt đầu sau hiệu lệnh!' : `Bấm ${keys.caps.join('/')} để trả lời nhanh · Câu hỏi mở khi hết đếm ngược`}</small>
      </div>}
      {locked && slot.kind === 'WAIT_OPEN' && <div className="stun-notice" role="status">
        <strong>{isAi ? 'Máy trả lời sai · Đang hồi' : 'Đang choáng · Tự mở khi hết thời gian'}</strong><small>{(stunRemainingMs / 1000).toFixed(1)} giây</small><i />
      </div>}
    </div>
    <div className="key-hint">
      <span>{isAi && aiPreset ? `Máy tự trả lời (${aiPreset.label}) · Bạn không cần bấm` : `${keys.caps.join('/')} Chọn đáp án · ${keys.ultCap} Tung tuyệt chiêu`}</span>
      <span>{locked ? 'Trả lời sai liên tiếp sẽ choáng lâu hơn' : 'Trả lời đúng để tự động tấn công · Đúng ' + RULES.shieldCombo + ' câu liên tiếp để hồi khiên'}</span>
    </div>
  </ArcadePanel>
})
