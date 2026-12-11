// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { ArcadeIcon } from '../components/ui/ArcadeIcon'
import {
  AI_PRESETS,
  HP_OPTIONS,
  MISTAKE_HEAL_OPTIONS,
  QUESTION_MS_OPTIONS,
  ROUND_MS_OPTIONS,
  RULES,
  validDamageTenths,
} from '../config/tuning'
import { LESSON_GROUPS } from '../data/lessonBanks'
import { BUILTIN_BANKS, GENERAL_BANKS } from '../data/builtinBanks'
import { CHARACTERS, spriteUrl } from '../data/characters'
import { CHARACTER_IDS, SIDES } from '../engine/battleTypes'
import type { BankSnapshot, BattleMode, CharacterId, MatchFormat, Side } from '../engine/battleTypes'
import { activeQuestionsOf } from '../storage/bankSchema'
import { defaultRules, sanitizeCategories, UNCATEGORIZED_LABEL } from '../storage/bankStore'
import type { AudioPreference, Preferences } from '../storage/bankStore'
import {
  DEFAULT_LOBBY_AUDIO,
  LOBBY_AI_PILLS,
  LOBBY_ATTACK_FLASH_MS,
  LOBBY_MULTIPLIER_PRESETS,
  analyzeCustomRules,
  formatAudioSummary,
  formatMultiplierInfo,
  getLobbyBenchFormation,
  getLobbyFootOffsetPct,
  getLobbyPoseScale,
  prefersReducedMotion,
  shouldMirrorLobbyFighter,
} from './lobbyStageModel'

function isHoverCapablePointer(event?: Pick<ReactPointerEvent<HTMLElement>, 'pointerType'>): boolean {
  return event?.pointerType === 'mouse' || event?.pointerType === 'pen'
}

export interface LobbyPageProps {
  mode: BattleMode
  onChangeMode: (mode: BattleMode) => void
  preferences: Preferences
  onUpdatePreferences: (updater: (current: Preferences) => Preferences) => void
  customBanks: readonly BankSnapshot[]
  categories?: readonly string[]
  muted?: boolean
  onToggleMute?: () => void
  onBackHome: () => void
  onOpenBankManager: () => void
  onStartBattle: (banks: { P1: BankSnapshot; P2: BankSnapshot }) => void
}

const AUDIO_TOGGLES: readonly { key: keyof AudioPreference; label: string }[] = [
  { key: 'bgm', label: 'Nhạc nền' },
  { key: 'sfx', label: 'Âm thanh arcade' },
  { key: 'voice', label: 'Giọng thông báo' },
  { key: 'en', label: 'Đọc tiếng Anh' },
  { key: 'autoRead', label: 'Tự đọc tiếng Anh' },
] as const

export function LobbyPage({
  mode,
  onChangeMode,
  preferences,
  onUpdatePreferences,
  customBanks,
  categories = [],
  muted = false,
  onToggleMute,
  onBackHome,
  onOpenBankManager,
  onStartBattle,
}: LobbyPageProps) {
  const [rulesOpen, setRulesOpen] = useState(false)
  const [openPopoverSide, setOpenPopoverSide] = useState<Side | null>(null)
  const [attackFlash, setAttackFlash] = useState<Record<Side, CharacterId | null>>({ P1: null, P2: null })
  const [hoveredBench, setHoveredBench] = useState<Record<Side, CharacterId | null>>({ P1: null, P2: null })

  const flashTimersRef = useRef<Record<Side, ReturnType<typeof setTimeout> | null>>({ P1: null, P2: null })
  const popoverRefs = useRef<Record<Side, HTMLDivElement | null>>({ P1: null, P2: null })
  const popoverTriggerRefs = useRef<Record<Side, HTMLButtonElement | null>>({ P1: null, P2: null })
  const rulesTriggerRef = useRef<HTMLButtonElement | null>(null)
  const rulesModalRef = useRef<HTMLDivElement | null>(null)
  const wasRulesOpenRef = useRef(false)

  const clearFlashTimer = (side: Side) => {
    const timer = flashTimersRef.current[side]
    if (timer !== null) {
      clearTimeout(timer)
      flashTimersRef.current[side] = null
    }
  }

  useEffect(() => {
    return () => {
      clearFlashTimer('P1')
      clearFlashTimer('P2')
    }
  }, [])

  // Prewarm attack sprites asynchronously so switching fighters flashes attack.webp instantaneously
  useEffect(() => {
    if (typeof Image === 'undefined') return
    let cancelled = false
    const preloaded: HTMLImageElement[] = []

    const warmAttackSprites = () => {
      if (cancelled) return
      for (const id of CHARACTER_IDS) {
        const img = new Image()
        img.decoding = 'async'
        img.src = spriteUrl(id, 'attack')
        preloaded.push(img)
      }
    }

    const win = typeof window !== 'undefined'
      ? (window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
        cancelIdleCallback?: (handle: number) => void
      })
      : null

    let idleHandle: number | null = null
    let timeoutHandle: ReturnType<typeof setTimeout> | null = null

    if (win && typeof win.requestIdleCallback === 'function') {
      idleHandle = win.requestIdleCallback(warmAttackSprites, { timeout: 600 })
    } else {
      timeoutHandle = setTimeout(warmAttackSprites, 160)
    }

    return () => {
      cancelled = true
      if (idleHandle !== null && win && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleHandle)
      }
      if (timeoutHandle !== null) {
        clearTimeout(timeoutHandle)
      }
      preloaded.length = 0
    }
  }, [])

  // Click-outside dismissal for custom multiplier popover (allow both P1 & P2 triggers so direct switch has zero flash)
  useEffect(() => {
    if (openPopoverSide === null) return
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return

    const onPointerDown = (event: PointerEvent | MouseEvent) => {
      const target = event.target as Node | null
      if (!target) return
      const popEl = popoverRefs.current[openPopoverSide]
      const p1Trigger = popoverTriggerRefs.current.P1
      const p2Trigger = popoverTriggerRefs.current.P2
      if (popEl && popEl.contains(target)) return
      if (p1Trigger && p1Trigger.contains(target)) return
      if (p2Trigger && p2Trigger.contains(target)) return
      setOpenPopoverSide(null)
    }

    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [openPopoverSide])

  // Escape key closes rules modal first, otherwise closes multiplier popover (respecting upper modals via defaultPrevented)
  useEffect(() => {
    if (!rulesOpen && openPopoverSide === null) return
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      if (event.key !== 'Escape') return
      if (rulesOpen) {
        event.preventDefault()
        setRulesOpen(false)
      } else if (openPopoverSide !== null) {
        const closingSide = openPopoverSide
        event.preventDefault()
        setOpenPopoverSide(null)
        popoverTriggerRefs.current[closingSide]?.focus?.()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [rulesOpen, openPopoverSide])

  // Move focus into rules modal when opened and return focus to trigger when closed
  useEffect(() => {
    if (rulesOpen) {
      wasRulesOpenRef.current = true
      rulesModalRef.current?.focus?.()
    } else if (wasRulesOpenRef.current) {
      wasRulesOpenRef.current = false
      rulesTriggerRef.current?.focus?.()
    }
  }, [rulesOpen])

  const allBanks: readonly BankSnapshot[] = [...BUILTIN_BANKS, ...customBanks]
  const orderedCategories = sanitizeCategories(categories, customBanks)
  const categorizedBankGroups = orderedCategories
    .map((category) => ({
      category,
      banks: customBanks.filter((b) => b.category === category),
    }))
    .filter((group) => group.banks.length > 0)
  const uncategorizedBanks = customBanks.filter((b) => !b.category)
  const picks = preferences.picks[mode]
  const { rules, aiDifficulty, audio } = preferences

  const findBank = (bankId: string) => allBanks.find((bank) => bank.id === bankId) ?? null
  const p1Bank = findBank(picks.P1.bankId)
  const p2Bank = findBank(picks.P2.bankId)

  const sideError = (bank: BankSnapshot | null): string | null => {
    if (!bank) return 'Bộ câu hỏi đã chọn không tồn tại, vui lòng chọn lại'
    const activeCount = activeQuestionsOf(bank).length
    if (activeCount < 4) return `Bộ câu hỏi “${bank.name}” có ít hơn 4 câu đang bật (hiện có ${activeCount} câu), nên chưa thể bắt đầu.`
    return null
  }
  const p1Error = sideError(p1Bank)
  const p2Error = sideError(p2Bank)
  const canStart = !p1Error && !p2Error

  const updateSide = (side: Side, patch: Partial<{ characterId: CharacterId; bankId: string; damageTenths: number }>) => {
    onUpdatePreferences((current) => ({
      ...current,
      picks: {
        ...current.picks,
        [mode]: {
          ...current.picks[mode],
          [side]: { ...current.picks[mode][side], ...patch },
        },
      },
    }))
  }

  const handleSelectFighter = (side: Side, id: CharacterId) => {
    if (picks[side].characterId === id) return
    updateSide(side, { characterId: id })
    setHoveredBench((prev) => (prev[side] === id ? { ...prev, [side]: null } : prev))
    clearFlashTimer(side)

    if (prefersReducedMotion()) {
      setAttackFlash((prev) => (prev[side] === null ? prev : { ...prev, [side]: null }))
      return
    }

    setAttackFlash((prev) => ({ ...prev, [side]: id }))
    flashTimersRef.current[side] = setTimeout(() => {
      flashTimersRef.current[side] = null
      setAttackFlash((prev) => (prev[side] === id ? { ...prev, [side]: null } : prev))
    }, LOBBY_ATTACK_FLASH_MS)
  }

  const handleModeSwitch = (nextMode: BattleMode) => {
    if (nextMode === mode) return
    clearFlashTimer('P1')
    clearFlashTimer('P2')
    setAttackFlash({ P1: null, P2: null })
    setHoveredBench({ P1: null, P2: null })
    setOpenPopoverSide(null)
    onChangeMode(nextMode)
  }

  const syncBanks = () => {
    onUpdatePreferences((current) => ({
      ...current,
      picks: {
        ...current.picks,
        [mode]: {
          ...current.picks[mode],
          P2: { ...current.picks[mode].P2, bankId: current.picks[mode].P1.bankId },
        },
      },
    }))
  }

  const applyPresetMultipliers = (p1Tenths: number, p2Tenths: number) => {
    onUpdatePreferences((current) => ({
      ...current,
      picks: {
        ...current.picks,
        [mode]: {
          P1: { ...current.picks[mode].P1, damageTenths: validDamageTenths(p1Tenths) },
          P2: { ...current.picks[mode].P2, damageTenths: validDamageTenths(p2Tenths) },
        },
      },
    }))
  }

  const updateRules = (patch: Partial<Preferences['rules']>) => {
    onUpdatePreferences((current) => ({ ...current, rules: { ...current.rules, ...patch } }))
  }

  const updateAudio = (patch: Partial<Preferences['audio']>) => {
    onUpdatePreferences((current) => ({ ...current, audio: { ...current.audio, ...patch } }))
  }

  const resetDefaults = () => {
    onUpdatePreferences((current) => ({
      ...current,
      rules: defaultRules(),
      audio: { ...DEFAULT_LOBBY_AUDIO },
    }))
  }

  const handleBenchPointerEnter = (side: Side, id: CharacterId, event?: ReactPointerEvent<HTMLElement>) => {
    if (!isHoverCapablePointer(event)) return
    setHoveredBench((prev) => (prev[side] === id ? prev : { ...prev, [side]: id }))
  }

  const handleBenchPointerLeave = (side: Side, id: CharacterId, event?: ReactPointerEvent<HTMLElement>) => {
    if (!isHoverCapablePointer(event)) return
    setHoveredBench((prev) => (prev[side] === id ? { ...prev, [side]: null } : prev))
  }

  const handleBenchPointerDown = (side: Side, event?: ReactPointerEvent<HTMLElement>) => {
    if (event?.pointerType === 'touch') {
      setHoveredBench((prev) => (prev[side] === null ? prev : { ...prev, [side]: null }))
    }
  }

  const formatLabel = rules.matchFormat === 'BO3' ? 'Thắng 2 trong 3 hiệp' : 'Một hiệp'
  const roundLabel = rules.roundMs === null ? 'Không giới hạn' : `${rules.roundMs / 1000} giây`
  const questionLabel = rules.questionMs === null ? 'Tắt' : `${rules.questionMs / 1000} giây`
  const healLabel = rules.mistakeHeal === 0 ? 'Tắt' : `+${rules.mistakeHeal} máu`
  const audioSummary = formatAudioSummary(audio)
  const rulesAnalysis = analyzeCustomRules(rules, audio)

  const p1Character = CHARACTERS[picks.P1.characterId]
  const p2Character = CHARACTERS[picks.P2.characterId]

  const stageStyle = {
    '--p1-hero-color': p1Character.color,
    '--p2-hero-color': p2Character.color,
  } as CSSProperties

  return (
    <main className="page-shell lobby-page" data-mode={mode}>
      <div className="lobby-backdrop" aria-hidden="true">
        <span className="lobby-backdrop-slash" />
        <span className="lobby-backdrop-watermark">CHỌN NHÂN VẬT</span>
        <span className="lobby-backdrop-floor" />
      </div>

      <header className="page-topbar lobby-topbar">
        <button type="button" className="top-action-btn lobby-back-btn" onClick={onBackHome}>
          <ArcadeIcon name="arrow-left" size={17} />
          <span>Về trang chủ</span>
        </button>

        <div className="lobby-title-group">
          <h1>
            Phòng chuẩn bị
          </h1>
          <div className="mode-switch" role="tablist" aria-label="Chế độ đấu">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'PVP'}
              className={mode === 'PVP' ? 'active' : ''}
              onClick={() => handleModeSwitch('PVP')}
            >
              Chơi cùng bạn
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'PVE'}
              className={mode === 'PVE' ? 'active' : ''}
              onClick={() => handleModeSwitch('PVE')}
            >
              Chơi với máy
            </button>
          </div>
        </div>

        <div className="lobby-topbar-right">
          <button type="button" className="top-action-btn bank-entry-btn" onClick={onOpenBankManager}>
            <ArcadeIcon name="bank-books" size={16} />
            <span>Quản lý câu hỏi ({allBanks.length} bộ)</span>
          </button>
          {onToggleMute && (
            <button
              type="button"
              className="top-action-btn lobby-mute-btn"
              onClick={onToggleMute}
              aria-pressed={muted}
              aria-label={muted ? 'Đang tắt tiếng, bấm để bật' : 'Đang bật tiếng, bấm để tắt'}
              title={muted ? 'Đã tắt âm thanh' : 'Đang bật âm thanh'}
            >
              <ArcadeIcon name={muted ? 'volume-off' : 'volume-on'} size={16} />
            </button>
          )}
        </div>
      </header>

      <div className="lobby-body">
        {/* 1. Frameless Character Direct-Tap Stage */}
        <section className="lobby-stage" style={stageStyle} aria-label="Sân khấu chọn nhân vật">
          {SIDES.map((side) => {
            const pick = picks[side]
            const hero = CHARACTERS[pick.characterId]
            const isAiSide = mode === 'PVE' && side === 'P2'
            const sideLabel = side === 'P1' ? 'Bạn 1' : isAiSide ? 'Máy' : 'Bạn 2'
            const heroPose: 'attack' | 'idle' = attackFlash[side] === pick.characterId ? 'attack' : 'idle'
            const heroMirrored = shouldMirrorLobbyFighter(pick.characterId, side)
            const heroFootShift = getLobbyFootOffsetPct(pick.characterId, heroPose)
            const heroPoseScale = getLobbyPoseScale(pick.characterId, heroPose)
            const bench = getLobbyBenchFormation(side, pick.characterId)

            const heroStyle = {
              '--fighter': hero.color,
              '--fighter-accent': hero.accent,
              '--foot-shift': `${heroFootShift}%`,
              '--pose-scale': heroPoseScale,
            } as CSSProperties

            return (
              <div key={side} className="lobby-stage-side" data-side={side}>
                <div className="lobby-camp-header" data-side={side}>
                  {side === 'P1' ? (
                    <>
                      <span className="lobby-camp-pill lobby-camp-pill-p1">
                        <i aria-hidden="true" />
                        <span>Bạn 1 · Bên trái</span>
                      </span>
                    </>
                  ) : (
                    <>
                      {isAiSide && (
                        <div className="lobby-ai-pills" role="group" aria-label="Chọn mức độ thử thách">
                          {LOBBY_AI_PILLS.map((pill) => {
                            const preset = AI_PRESETS[pill.id]
                            const active = aiDifficulty === pill.id
                            return (
                              <button
                                key={pill.id}
                                type="button"
                                className={`lobby-ai-pill ${active ? 'active' : ''}`}
                                data-ai-diff={pill.id}
                                aria-pressed={active}
                                title={`${preset.tagline} (khoảng ${(preset.thinkBaseMs / 1000).toFixed(1)} giây · Tỷ lệ đúng ${Math.round(preset.accuracy * 100)}%)`}
                                onClick={() => onUpdatePreferences((current) => ({ ...current, aiDifficulty: pill.id }))}
                              >
                                {pill.label}
                              </button>
                            )
                          })}
                        </div>
                      )}
                      <span className="lobby-camp-pill lobby-camp-pill-p2">
                        {isAiSide && <ArcadeIcon name="pve-bot" size={14} />}
                        <span>{isAiSide ? 'Đối thủ máy' : 'Bạn 2 · Bên phải'}</span>
                        <i aria-hidden="true" />
                      </span>
                    </>
                  )}
                </div>

                <div className="lobby-stage-arena" data-side={side}>
                  {/* 5 Unselected Bench Fighters (3+2 Echelon) */}
                  <div className="lobby-bench" data-side={side} role="group" aria-label={`${sideLabel} Đấu sĩ dự bị`}>
                    <div className="lobby-bench-row lobby-bench-row-top">
                      {bench.topRow.map((id) => {
                        const fighter = CHARACTERS[id]
                        const mirrored = shouldMirrorLobbyFighter(id, side)
                        const footShift = getLobbyFootOffsetPct(id, 'idle')
                        const isHovered = hoveredBench[side] === id
                        return (
                          <button
                            key={id}
                            type="button"
                            className="lobby-bench-fighter"
                            data-side={side}
                            data-fighter-id={id}
                            data-row="top"
                            data-mirrored={mirrored ? 'true' : 'false'}
                            data-hovered={isHovered ? 'true' : 'false'}
                            aria-label={`Đổi nhân vật ${sideLabel} thành ${fighter.name} (${fighter.title})`}
                            style={{
                              '--fighter': fighter.color,
                              '--foot-shift': `${footShift}%`,
                            } as CSSProperties}
                            onPointerEnter={(event) => handleBenchPointerEnter(side, id, event)}
                            onPointerLeave={(event) => handleBenchPointerLeave(side, id, event)}
                            onPointerDown={(event) => handleBenchPointerDown(side, event)}
                            onClick={() => handleSelectFighter(side, id)}
                          >
                            <span className="lobby-bench-art" aria-hidden="true">
                              <span className="lobby-bench-pad" />
                              <img
                                className="lobby-bench-sprite"
                                src={spriteUrl(id, 'idle')}
                                alt=""
                                draggable={false}
                              />
                            </span>
                            <span className="lobby-bench-tag">
                              <i aria-hidden="true" />
                              <span>{fighter.name}</span>
                            </span>
                          </button>
                        )
                      })}
                    </div>

                    <div className="lobby-bench-row lobby-bench-row-bottom">
                      {bench.bottomRow.map((id) => {
                        const fighter = CHARACTERS[id]
                        const mirrored = shouldMirrorLobbyFighter(id, side)
                        const footShift = getLobbyFootOffsetPct(id, 'idle')
                        const isHovered = hoveredBench[side] === id
                        return (
                          <button
                            key={id}
                            type="button"
                            className="lobby-bench-fighter"
                            data-side={side}
                            data-fighter-id={id}
                            data-row="bottom"
                            data-mirrored={mirrored ? 'true' : 'false'}
                            data-hovered={isHovered ? 'true' : 'false'}
                            aria-label={`Đổi nhân vật ${sideLabel} thành ${fighter.name} (${fighter.title})`}
                            style={{
                              '--fighter': fighter.color,
                              '--foot-shift': `${footShift}%`,
                            } as CSSProperties}
                            onPointerEnter={(event) => handleBenchPointerEnter(side, id, event)}
                            onPointerLeave={(event) => handleBenchPointerLeave(side, id, event)}
                            onPointerDown={(event) => handleBenchPointerDown(side, event)}
                            onClick={() => handleSelectFighter(side, id)}
                          >
                            <span className="lobby-bench-art" aria-hidden="true">
                              <span className="lobby-bench-pad" />
                              <img
                                className="lobby-bench-sprite"
                                src={spriteUrl(id, 'idle')}
                                alt=""
                                draggable={false}
                              />
                            </span>
                            <span className="lobby-bench-tag">
                              <i aria-hidden="true" />
                              <span>{fighter.name}</span>
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Selected Front Hero Fighter */}
                  <div
                    className="lobby-hero-slot"
                    data-side={side}
                    data-fighter-id={pick.characterId}
                    data-pose={heroPose}
                    data-mirrored={heroMirrored ? 'true' : 'false'}
                    style={heroStyle}
                  >
                    <div className="lobby-hero-figure">
                      <span className="lobby-hero-spotlight" aria-hidden="true" />
                      <span className="lobby-hero-floor-aura" aria-hidden="true" />
                      <span className="lobby-hero-floor-ring" aria-hidden="true" />
                      <img
                        className="lobby-hero-sprite"
                        src={spriteUrl(pick.characterId, heroPose)}
                        alt={`${sideLabel} Đấu sĩ chính：${hero.name}`}
                        draggable={false}
                      />
                    </div>

                    <div className="lobby-hero-nameplate" data-side={side}>
                      <div className="lobby-nameplate-left">
                        <span className="lobby-nameplate-bar" aria-hidden="true" />
                        <strong className="lobby-nameplate-name">{hero.name}</strong>
                        <span className="lobby-nameplate-title">{hero.title}</span>
                      </div>
                      <span className="lobby-nameplate-ult">
                        <ArcadeIcon name="flame" size={12} />
                        <span>{hero.skill}</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}

          <div className="lobby-vs-divider" aria-hidden="true">
            <span className="lobby-vs-line lobby-vs-line-top" />
            <div className="lobby-vs-badge">ĐẤU</div>
            <span className="lobby-vs-line lobby-vs-line-bottom" />
          </div>
        </section>

        {/* 2. Middle Compact Config Strip (Independent Bank + Default/Custom Multiplier) */}
        <section className="lobby-config-strip" aria-label="Thiết lập câu hỏi và hệ số sát thương">
          {SIDES.map((side) => {
            const pick = picks[side]
            const bank = side === 'P1' ? p1Bank : p2Bank
            const error = side === 'P1' ? p1Error : p2Error
            const isAiSide = mode === 'PVE' && side === 'P2'
            const sideLabel = side === 'P1' ? 'Bạn 1' : isAiSide ? 'Máy' : 'Bạn 2'
            const multInfo = formatMultiplierInfo(pick.damageTenths, side)
            const isPopoverOpen = openPopoverSide === side
            const activeCount = bank ? activeQuestionsOf(bank).length : 0
            const disabledCount = bank ? bank.questions.length - activeCount : 0

            return (
              <div key={side} className="lobby-config-card" data-side={side}>
                {/* Row 1: Independent Bank Selector */}
                <div className="lobby-bank-row">
                  <div className={`lobby-bank-select-box ${error ? 'invalid' : ''}`}>
                    <ArcadeIcon name="bank-books" size={15} className="lobby-bank-icon" />
                    <select
                      id={`bank-select-${side}`}
                      className="lobby-bank-select"
                      aria-label={isAiSide ? 'Bộ câu hỏi riêng của máy' : `Bộ câu hỏi riêng của ${sideLabel}`}
                      value={bank ? bank.id : ''}
                      onChange={(event) => updateSide(side, { bankId: event.currentTarget.value })}
                    >
                      {!bank && <option value=""> (Bộ câu hỏi không khả dụng)</option>}
                      <optgroup label="Tổng hợp và ôn theo học kỳ">
                        {GENERAL_BANKS.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name} ({item.questions.length} câu{item.language === 'en' ? ' · Môn Tiếng Anh' : ''})
                          </option>
                        ))}
                      </optgroup>
                      {LESSON_GROUPS.map(group=>(<optgroup key={group.category} label={group.category+' · Tiết luyện tham khảo'}>{group.banks.map(item=><option key={item.id} value={item.id}>{item.name} ({item.questions.length} câu)</option>)}</optgroup>))}
                      {categorizedBankGroups.map((group) => (
                        <optgroup key={group.category} label={`${group.category} (${group.banks.length} bộ)`}>
                          {group.banks.map((item) => {
                            const count = activeQuestionsOf(item).length
                            const countText = count < item.questions.length
                              ? `${count} đang bật / tổng ${item.questions.length} câu`
                              : `${count} câu`
                            return (
                              <option key={item.id} value={item.id}>
                                {item.name} ({countText}{item.language === 'en' ? ' · Môn Tiếng Anh' : ''})
                              </option>
                            )
                          })}
                        </optgroup>
                      ))}
                      {uncategorizedBanks.length > 0 && (
                        <optgroup label={`Tùy chỉnh · ${UNCATEGORIZED_LABEL} (${uncategorizedBanks.length} bộ)`}>
                          {uncategorizedBanks.map((item) => {
                            const count = activeQuestionsOf(item).length
                            const countText = count < item.questions.length
                              ? `${count} đang bật / tổng ${item.questions.length} câu`
                              : `${count} câu`
                            return (
                              <option key={item.id} value={item.id}>
                                {item.name} ({countText}{item.language === 'en' ? ' · Môn Tiếng Anh' : ''} · Tự tạo)
                              </option>
                            )
                          })}
                        </optgroup>
                      )}
                    </select>
                    {bank && (
                      <span className="lobby-bank-meta-pill" aria-hidden="true">
                        <span>{disabledCount > 0 ? `${activeCount}/${bank.questions.length} câu` : `${activeCount} câu`}</span>
                        {bank.language === 'en' && <span className="lobby-bank-en-tag">Đọc tiếng Anh</span>}
                      </span>
                    )}
                  </div>

                  {side === 'P1' ? (
                    <button type="button" className="lobby-sync-bank-btn" onClick={syncBanks}>
                      ↻ Đồng bộ bộ câu hỏi hai bên
                    </button>
                  ) : (
                    <span className="lobby-cross-tag">{isAiSide ? 'Bộ câu hỏi riêng của máy' : 'Câu hỏi riêng của bên này'}</span>
                  )}
                </div>

                {error && (
                  <div className="bank-error-alert lobby-bank-error" role="alert">
                    <span>
                      <ArcadeIcon name="warning" size={14} /> {error}
                    </span>
                    <button type="button" onClick={onOpenBankManager}>
                      Đến quản lý câu hỏi
                    </button>
                  </div>
                )}

                {/* Row 2: Minimal Multiplier Segmented Row + Floating Popover */}
                <div className="lobby-mult-row" data-side={side}>
                  <div className="lobby-mult-left">
                    <span className="lobby-mult-label">Hệ số sát thương</span>
                    <div className="lobby-mult-segment" role="group" aria-label={`${sideLabel} Hệ số sát thương`}>
                      <button
                        type="button"
                        className={`lobby-mult-btn lobby-mult-default-btn ${multInfo.isDefault ? 'active' : ''}`}
                        data-mult-default={side}
                        aria-pressed={multInfo.isDefault}
                        onClick={() => {
                          updateSide(side, { damageTenths: 10 })
                          if (openPopoverSide === side) setOpenPopoverSide(null)
                        }}
                      >
                        1.0x Mặc định
                      </button>
                      <button
                        ref={(el) => { popoverTriggerRefs.current[side] = el }}
                        type="button"
                        className={`lobby-mult-btn lobby-mult-custom-btn ${!multInfo.isDefault || isPopoverOpen ? 'active' : ''}`}
                        data-mult-custom={side}
                        aria-expanded={isPopoverOpen}
                        aria-haspopup="dialog"
                        onClick={() => setOpenPopoverSide((curr) => (curr === side ? null : side))}
                      >
                        {multInfo.isDefault ? 'Tùy chỉnh' : `${multInfo.formatted} · Tùy chỉnh ▾`}
                      </button>
                    </div>
                  </div>

                  <span className={`lobby-mult-hint ${multInfo.isDefault ? '' : 'is-custom'}`}>
                    {isPopoverOpen ? `${multInfo.badgeText} · Bấm bên ngoài để đóng` : multInfo.hintText}
                  </span>

                  {isPopoverOpen && (
                    <div
                      ref={(el) => { popoverRefs.current[side] = el }}
                      className="lobby-mult-popover"
                      data-side={side}
                      role="dialog"
                      aria-label={`Tùy chỉnh ${sideLabel} Hệ số sát thương`}
                    >
                      <div className="lobby-pop-head">
                        <div className="lobby-pop-title-group">
                          <strong>Tùy chỉnh {sideLabel} Hệ số sát thương</strong>
                          <output className="lobby-pop-badge" aria-live="polite">
                            {multInfo.popoverBadge}
                          </output>
                        </div>
                        <button
                          type="button"
                          className="lobby-pop-close"
                          aria-label="Đóng bảng hệ số"
                          onClick={() => {
                            setOpenPopoverSide(null)
                            popoverTriggerRefs.current[side]?.focus?.()
                          }}
                        >
                          <ArcadeIcon name="close" size={16} />
                        </button>
                      </div>

                      <div className="lobby-pop-slider-row">
                        <button
                          type="button"
                          className="lobby-pop-step-btn"
                          data-step="dec"
                          aria-label="Giảm hệ số 0,1x"
                          disabled={pick.damageTenths <= RULES.minDamageTenths}
                          onClick={() => updateSide(side, { damageTenths: validDamageTenths(pick.damageTenths - 1) })}
                        >
                          −
                        </button>
                        <input
                          type="range"
                          className="lobby-pop-range"
                          min={RULES.minDamageTenths}
                          max={RULES.maxDamageTenths}
                          step={1}
                          value={pick.damageTenths}
                          aria-label={`${sideLabel} Hệ số tấn công`}
                          onChange={(event) =>
                            updateSide(side, { damageTenths: validDamageTenths(event.currentTarget.valueAsNumber) })
                          }
                        />
                        <button
                          type="button"
                          className="lobby-pop-step-btn"
                          data-step="inc"
                          aria-label="Tăng hệ số 0,1x"
                          disabled={pick.damageTenths >= RULES.maxDamageTenths}
                          onClick={() => updateSide(side, { damageTenths: validDamageTenths(pick.damageTenths + 1) })}
                        >
                          +
                        </button>
                      </div>

                      <div className="lobby-pop-ticks" aria-hidden="true">
                        <span>0.5x</span>
                        <span>1.0x Mặc định</span>
                        <span>1.5x</span>
                        <span>2.0x</span>
                      </div>

                      <div className="lobby-pop-presets" role="group" aria-label="Thiết lập nhanh đề xuất">
                        <span className="lobby-pop-presets-label">
                          <ArcadeIcon name="sparkle" size={13} />
                          <span>Thiết lập nhanh</span>
                        </span>
                        <div className="lobby-pop-preset-list">
                          {LOBBY_MULTIPLIER_PRESETS.map((preset) => {
                            const matched =
                              picks.P1.damageTenths === preset.p1Tenths && picks.P2.damageTenths === preset.p2Tenths
                            return (
                              <button
                                key={preset.id}
                                type="button"
                                className={`lobby-pop-preset-btn ${matched ? 'active' : ''}`}
                                data-preset={preset.id}
                                aria-pressed={matched}
                                onClick={() => applyPresetMultipliers(preset.p1Tenths, preset.p2Tenths)}
                              >
                                {preset.label}
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      <button
                        type="button"
                        className="lobby-pop-done-btn"
                        onClick={() => {
                          setOpenPopoverSide(null)
                          popoverTriggerRefs.current[side]?.focus?.()
                        }}
                      >
                        <ArcadeIcon name="check" size={15} />
                        <span>Xong</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </section>

        {/* 3. Explicit Always-Visible Current Rules Summary Bar */}
        <section className="lobby-rules-bar" aria-label="Tóm tắt luật trận đấu">
          <div className="lobby-rules-items">
            <span className="lobby-rules-prefix">Luật hiện tại</span>
            <span className="lobby-rule-chip" data-rule-chip="format">
              <span className="lobby-rule-k">Thể thức：</span>
              <strong className="lobby-rule-v lobby-rule-v-gold">{formatLabel}</strong>
            </span>
            <span className="lobby-rule-chip" data-rule-chip="hp">
              <span className="lobby-rule-k">Máu：</span>
              <strong className="lobby-rule-v">{rules.maxHp} máu</strong>
            </span>
            <span className="lobby-rule-chip" data-rule-chip="round">
              <span className="lobby-rule-k">Thời lượng：</span>
              <strong className="lobby-rule-v">{roundLabel}</strong>
            </span>
            <span className="lobby-rule-chip" data-rule-chip="question">
              <span className="lobby-rule-k">Thời gian mỗi câu：</span>
              <strong className="lobby-rule-v lobby-rule-v-muted">{questionLabel}</strong>
            </span>
            <span className="lobby-rule-chip" data-rule-chip="heal">
              <span className="lobby-rule-k">Hồi máu khi đối thủ sai：</span>
              <strong className="lobby-rule-v lobby-rule-v-emerald">{healLabel}</strong>
            </span>
            <span className="lobby-rule-chip" data-rule-chip="audio" title={audioSummary.detailText}>
              <span className="lobby-rule-k">Âm thanh / đọc câu：</span>
              <strong className="lobby-rule-v lobby-rule-v-cyan">{audioSummary.shortText}</strong>
            </span>
          </div>

          <button
            ref={rulesTriggerRef}
            type="button"
            className="lobby-adjust-rules-btn"
            data-modified={rulesAnalysis.hasCustom ? 'true' : 'false'}
            aria-haspopup="dialog"
            aria-expanded={rulesOpen}
            aria-label={rulesAnalysis.hasCustom ? `Chỉnh luật (Đã tùy chỉnh ${rulesAnalysis.customCount} mục)` : 'Chỉnh luật'}
            onClick={() => {
              setOpenPopoverSide(null)
              setRulesOpen(true)
            }}
          >
            {rulesAnalysis.hasCustom && <span className="rules-modified-dot" aria-hidden="true" />}
            <ArcadeIcon name="settings" size={15} />
            <span>Chỉnh luật</span>
          </button>
        </section>

        {/* 4. Launch Fight Main CTA */}
        <div className="lobby-start-row">
          <button
            type="button"
            className="primary-button start-fight-btn"
            disabled={!canStart}
            onClick={() => {
              if (p1Bank && p2Bank) onStartBattle({ P1: p1Bank, P2: p2Bank })
            }}
          >
            <ArcadeIcon name="bolt" size={22} />
            <span>Bắt đầu đấu</span>
            <span className="start-fight-en">BẮT ĐẦU!</span>
          </button>
          {!canStart && <p className="start-block-reason">Chọn ít nhất 4 câu hợp lệ cho mỗi bên trước khi đấu</p>}
        </div>

        {/* 5. Natural Player Hint Row */}
        <footer className="lobby-footer-hint">
          <span>Hai người chọn nhân vật và câu hỏi riêng · Chơi bằng cảm ứng hoặc bàn phím</span>
          <span>Chọn đấu sĩ dự bị để đổi · Đủ 4 ô, tung tuyệt chiêu trong 5 giây</span>
        </footer>
      </div>

      {/* Centered Arcade Rules Settings Modal */}
      {rulesOpen && (
        <div
          className="lobby-rules-backdrop"
          data-testid="rules-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setRulesOpen(false)
          }}
        >
          <div
            ref={rulesModalRef}
            className="lobby-rules-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lobby-rules-modal-title"
            tabIndex={-1}
          >
            <header className="lobby-rules-modal-head">
              <div className="lobby-rules-modal-head-left">
                <span className="lobby-rules-icon-box" aria-hidden="true">
                  <ArcadeIcon name="settings" size={18} />
                </span>
                <div>
                  <h2 id="lobby-rules-modal-title">
                    Thiết lập luật trận đấu <span>BATTLE RULES</span>
                  </h2>
                  <p>Các thiết lập được cập nhật và lưu tự động</p>
                </div>
              </div>
              <button
                type="button"
                className="lobby-rules-close-btn modal-close-pill"
                aria-label="Đóng thiết lập luật"
                onClick={() => setRulesOpen(false)}
              >
                <ArcadeIcon name="close" size={16} />
                <span>Đóng</span>
              </button>
            </header>

            <div className="lobby-rules-modal-body">
              <div className="lobby-rule-card">
                <div className="lobby-rule-card-head">
                  <strong>1. Thể thức</strong>
                  <span>Thể thức ba hiệp sẽ hiện số hiệp thắng ở phía trên</span>
                </div>
                <div className="lobby-rule-pills lobby-rule-pills-2">
                  {(['BO1', 'BO3'] as const).map((fmt: MatchFormat) => (
                    <button
                      key={fmt}
                      type="button"
                      className={`lobby-rule-opt lobby-rule-opt-gold ${rules.matchFormat === fmt ? 'active' : ''}`}
                      aria-pressed={rules.matchFormat === fmt}
                      onClick={() => updateRules({ matchFormat: fmt })}
                    >
                      {fmt === 'BO1' ? 'Một hiệp' : 'Thắng 2 trong 3 hiệp'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lobby-rule-card">
                <div className="lobby-rule-card-head">
                  <strong>2. Máu ban đầu</strong>
                  <span>Mặc định 1000 máu (khoảng 35–60 giây)</span>
                </div>
                <div className="lobby-rule-pills lobby-rule-pills-4">
                  {HP_OPTIONS.map((hp) => (
                    <button
                      key={hp}
                      type="button"
                      className={`lobby-rule-opt lobby-rule-opt-crimson ${rules.maxHp === hp ? 'active' : ''}`}
                      aria-pressed={rules.maxHp === hp}
                      onClick={() => updateRules({ maxHp: hp })}
                    >
                      {hp === RULES.maxHp ? `${hp} máu · Mặc định` : `${hp} máu`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lobby-rule-card">
                <div className="lobby-rule-card-head">
                  <strong>3. Thời lượng mỗi trận</strong>
                  <span>Hết giờ sẽ phân định kết quả</span>
                </div>
                <div className="lobby-rule-pills lobby-rule-pills-4">
                  {ROUND_MS_OPTIONS.map((ms) => (
                    <button
                      key={String(ms)}
                      type="button"
                      className={`lobby-rule-opt lobby-rule-opt-crimson ${rules.roundMs === ms ? 'active' : ''}`}
                      aria-pressed={rules.roundMs === ms}
                      onClick={() => updateRules({ roundMs: ms })}
                    >
                      {ms === null ? 'Không giới hạn' : ms === RULES.roundMs ? `${ms / 1000} giây · Mặc định` : `${ms / 1000} giây`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lobby-rule-card">
                <div className="lobby-rule-card-head">
                  <strong>4. Thời gian mỗi câu</strong>
                  <span>Hết giờ đổi câu và ngắt liên chiêu</span>
                </div>
                <div className="lobby-rule-pills lobby-rule-pills-3">
                  {QUESTION_MS_OPTIONS.map((ms) => (
                    <button
                      key={String(ms)}
                      type="button"
                      className={`lobby-rule-opt lobby-rule-opt-cyan ${rules.questionMs === ms ? 'active' : ''}`}
                      aria-pressed={rules.questionMs === ms}
                      onClick={() => updateRules({ questionMs: ms })}
                    >
                      {ms === null ? 'Tắt · Mặc định' : `${ms / 1000} giây`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lobby-rule-card">
                <div className="lobby-rule-card-head">
                  <strong>5. Trả lời sai sẽ hồi máu đối thủ</strong>
                  <span>Khuyến khích suy nghĩ trước khi trả lời</span>
                </div>
                <div className="lobby-rule-pills lobby-rule-pills-5">
                  {MISTAKE_HEAL_OPTIONS.map((heal) => (
                    <button
                      key={heal}
                      type="button"
                      className={`lobby-rule-opt lobby-rule-opt-emerald ${rules.mistakeHeal === heal ? 'active' : ''}`}
                      aria-pressed={rules.mistakeHeal === heal}
                      onClick={() => updateRules({ mistakeHeal: heal })}
                    >
                      {heal === 0 ? '0' : heal === RULES.mistakeHeal ? `+${heal} Mặc định` : `+${heal}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lobby-rule-card">
                <div className="lobby-rule-card-head">
                  <strong>6. Âm thanh và đọc tiếng Anh</strong>
                  <span>Điều chỉnh tiếng và giọng đọc riêng</span>
                </div>
                <div className="lobby-audio-switches">
                  {AUDIO_TOGGLES.map((item) => {
                    const checked = audio[item.key]
                    return (
                      <label
                        key={item.key}
                        className={`lobby-audio-switch ${checked ? 'is-on' : ''}`}
                        data-audio-key={item.key}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(event) => updateAudio({ [item.key]: event.currentTarget.checked })}
                        />
                        <span className="lobby-audio-label">{item.label}</span>
                        <span className="lobby-switch-track" aria-hidden="true">
                          <span className="lobby-switch-thumb" />
                        </span>
                      </label>
                    )
                  })}
                </div>
              </div>
            </div>

            <footer className="lobby-rules-modal-foot">
              <button
                type="button"
                className="lobby-rules-reset-btn"
                disabled={!rulesAnalysis.hasCustom}
                onClick={resetDefaults}
              >
                Khôi phục mặc định
              </button>
              <div className="lobby-rules-foot-right">
                <span className={`lobby-rules-diff-summary ${rulesAnalysis.hasCustom ? 'is-custom' : ''}`}>
                  {rulesAnalysis.summaryText}
                </span>
                <button
                  type="button"
                  className="primary-button lobby-rules-apply-btn"
                  onClick={() => setRulesOpen(false)}
                >
                  <ArcadeIcon name="check" size={15} />
                  <span>Hoàn tất</span>
                </button>
              </div>
            </footer>
          </div>
        </div>
      )}
    </main>
  )
}
