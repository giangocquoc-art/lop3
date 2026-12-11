// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import { memo, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties } from 'react'
import type { ResolvedPerfMode } from '../config/perfMode'
import { RULES, STEP_MS } from '../config/tuning'
import type { Tuning } from '../config/tuning'
import { CONTROLS, QuizPanel } from '../components/QuizPanel'
import type { PanelFlash } from '../components/QuizPanel'
import type { SoundSettings } from '../components/TuningDrawer'
import { ArcadeBadge } from '../components/ui/ArcadeBadge'
import { ArcadeIcon } from '../components/ui/ArcadeIcon'
import { ArcadeModal } from '../components/ui/ArcadeModal'
import { FighterCard } from '../components/ui/FighterCard'
import { HealthBar } from '../components/ui/HealthBar'
import { StageBanner } from '../components/ui/StageBanner'
import { EnergySegments } from '../components/ui/UltGaugeButton'
import { CHARACTERS } from '../data/characters'
import { aiMoodLabel, aiThinkProgress } from '../engine/aiOpponent'
import type { AudioEngine } from '../engine/audioEngine'
import { getIntroBeat, isStunned, isUltUrgent, secondsLeft } from '../engine/battleEngine'
import { BattleRuntime } from '../engine/battleRuntime'
import { CHOICES, SIDES } from '../engine/battleTypes'
import type { BattleConfig, BySide, CharacterId, Outcome, Side } from '../engine/battleTypes'
import { BattleStage } from '../stage/BattleStage'

const makeSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]!
const multiplier = (tenths: number) => (tenths / 10).toFixed(1) + 'x'

interface FighterHudProps {
  side: Side
  characterId: CharacterId
  bankName: string
  damageTenths: number
  hp: number
  maxHp: number
  combo: number
  charge: number
  critical: boolean
  isAi: boolean
  urgent: boolean
  aiWarnMs: number
  ultWindowRemainingMs: number
  ultWindowTotalMs: number
  healthTrailMs: number
  bo3: boolean
  wins: number
  winsNeeded: number
}

const FighterHud = memo(function FighterHud({
  side,
  characterId,
  bankName,
  damageTenths,
  hp,
  maxHp,
  combo,
  charge,
  critical,
  isAi,
  urgent,
  aiWarnMs,
  ultWindowRemainingMs,
  ultWindowTotalMs,
  healthTrailMs,
  bo3,
  wins,
  winsNeeded,
}: FighterHudProps) {
  const ready = charge === RULES.chargeMax
  const theme = { '--fighter': CHARACTERS[characterId].color } as CSSProperties

  return <section className="fighter-hud" data-side={side} style={theme} aria-label={(side === 'P1' ? 'Người chơi 1' : isAi ? 'Đối thủ máy' : 'Người chơi 2') + ' · Trạng thái trận'}>
    <div className="hud-meta">
      <FighterCard id={characterId} />
      {bo3 && (
        <span className="bo3-dots" aria-label={`Số trận thắng ${wins}/${winsNeeded}`}>
          {Array.from({ length: winsNeeded }, (_, idx) => (
            <i key={idx} data-won={idx < wins} />
          ))}
        </span>
      )}
      <ArcadeBadge variant="cyan" className="badge-bank">{bankName} · ×{multiplier(damageTenths)} điểm</ArcadeBadge>
      <div className="hud-status">
        {combo >= 2 && <ArcadeBadge variant="gold" className="combo">CHUỖI ĐÚNG ×{combo}</ArcadeBadge>}
      </div>
    </div>
    <HealthBar side={side === 'P1' ? 'left' : 'right'} hp={hp} max={maxHp}
      trailMs={healthTrailMs} critical={critical} />
    <div className="hud-energy" data-full={ready} data-urgent={urgent ? 'true' : undefined}>
      <EnergySegments charge={charge} />
      <span>
        {ready
          ? (isAi
            ? <><ArcadeIcon name="warning" size="1.15em" /> {aiWarnMs > 0 ? `Máy sắp bứt tốc sau ${(aiWarnMs / 1000).toFixed(1)} giây` : 'Máy đã sẵn sàng bứt tốc'}</>
            : (ultWindowTotalMs > 0
              ? <><ArcadeIcon name="bolt" size="1.15em" /> Còn {(ultWindowRemainingMs / 1000).toFixed(1)} giây để bứt tốc</>
              : <><ArcadeIcon name="bolt" size="1.15em" /> Bứt tốc sẵn sàng [{CONTROLS[side].ultCap}]</>))
          : 'Sao tích lũy ' + charge + '/' + RULES.chargeMax}
      </span>
    </div>
  </section>
})

export function BattlePage({
  config,
  audio,
  voice,
  muted,
  onToggleMute,
  sound,
  perfMode = 'standard',
  onFinish,
  onExitLobby,
  onExitHome,
}: {
  config: BattleConfig
  audio: AudioEngine
  voice: boolean
  muted: boolean
  onToggleMute: () => void
  sound: SoundSettings
  perfMode?: ResolvedPerfMode
  onFinish: (result: Outcome, restartReady: boolean, tuning?: Tuning) => void
  onExitLobby: () => void
  onExitHome: () => void
}) {
  const [runtime] = useState(() => new BattleRuntime(config))
  const state = useSyncExternalStore(runtime.subscribe, runtime.getSnapshot)
  const [stageReady, setStageReady] = useState(false)
  const continueButton = useRef<HTMLButtonElement>(null)
  const [nextRound, setNextRound] = useState(config.roundMs ? config.roundMs / 1000 : 90)
  const [flashes, setFlashes] = useState<BySide<PanelFlash | null>>({ P1: null, P2: null })
  const [confirmExit, setConfirmExit] = useState<'lobby' | 'home' | null>(null)
  const deliveredResultRef = useRef<string | null>(null)

  const p1CharacterId = state.config.fighters.P1.characterId
  const p2CharacterId = state.config.fighters.P2.characterId

  const handleStageReady = useCallback(() => {
    setStageReady(true)
  }, [])

  useEffect(() => {
    if (!stageReady) return
    void audio.preloadForBattle([p1CharacterId, p2CharacterId])
  }, [audio, stageReady, p1CharacterId, p2CharacterId])

  useEffect(() => runtime.connect(), [runtime])
  useEffect(() => {
    const stopFrames = runtime.subscribeFrame((now, snapshot) => audio.frame(now, snapshot))
    const stopEvents = runtime.subscribeEvents((events, snapshot) => {
      audio.events(events, snapshot)
      const flash = (side: Side, kind: PanelFlash['kind'], seq: number) =>
        setFlashes((previous) => ({ ...previous, [side]: { kind, seq } }))
      for (const event of events) {
        if (event.type === 'PROGRESS') flash(event.side, 'correct', event.eventSeq)
        if (event.type === 'ANSWER' && event.combo >= 2) flash(event.side, 'combo', event.eventSeq)
        if (event.type === 'STUN_ENDED') flash(event.side, 'unlock', event.eventSeq)
        if (event.type === 'PHASE' && (
          event.to === 'INTRO' ||
          event.to === 'ROUND_OVER' ||
          event.to === 'KO_SLOWMO' ||
          event.to === 'TIME_OVER' ||
          event.to === 'RESULT'
        )) {
        }
        if (event.type === 'PHASE' && event.to === 'INTRO') {
          setFlashes({ P1: null, P2: null })
          setConfirmExit(null)
        }
      }
    })
    return () => {
      stopEvents()
      stopFrames()
      if (runtime.getState().phase.kind !== 'RESULT') {
        audio.stopBattleAudio()
      }
    }
  }, [audio, runtime])

  useEffect(() => {
    if (state.phase.kind === 'RESULT') {
      const key = `${state.config.matchId}:${state.presentationTick >= state.phase.restartReadyTick ? 'ready' : 'guard'}`
      if (deliveredResultRef.current !== key) {
        deliveredResultRef.current = key
        onFinish(state.phase.result, state.presentationTick >= state.phase.restartReadyTick, state.tuning)
      }
    } else {
      deliveredResultRef.current = null
    }
  }, [state, onFinish])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.defaultPrevented) return
      if (event.code === 'Escape') {
        const phase = runtime.getState().phase.kind
        if (phase !== 'FIGHTING' && phase !== 'PAUSED') return
        event.preventDefault()
        runtime.togglePause()
        setConfirmExit(null)
        return
      }
      const target = event.target instanceof HTMLElement ? event.target : null
      if (target?.closest('input,textarea,select,[contenteditable=true]')) return
      const currentState = runtime.getState()
      const activeSides: readonly Side[] = currentState.config.mode === 'PVE' ? ['P1'] : SIDES
      for (const side of activeSides) {
        const keys = CONTROLS[side]
        const choice = CHOICES.find((index) => keys.answers[index] === event.code)
        if (choice !== undefined) {
          const { current } = currentState.fighters[side].slot
          runtime.answer(side, current.token, choice)
          event.preventDefault()
          return
        }
        if (keys.ultimate.some((code) => code === event.code)) {
          runtime.ult(side)
          event.preventDefault()
          return
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [runtime])

  const speakP1 = useCallback((text: string) => audio.speak('P1', text), [audio])
  const speakP2 = useCallback((text: string) => audio.speak('P2', text), [audio])
  const triggerUltP1 = useCallback(() => runtime.ult('P1'), [runtime])
  const triggerUltP2 = useCallback(() => runtime.ult('P2'), [runtime])

  const { phase, tuning, match } = state
  const remaining = secondsLeft(state)
  const paused = phase.kind === 'PAUSED'
  const finished = phase.kind === 'RESULT' || phase.kind === 'TIME_OVER' || phase.kind === 'KO_SLOWMO'
  const roundOver = phase.kind === 'ROUND_OVER'
  const fighting = phase.kind === 'FIGHTING'
  const activePhase = phase.kind === 'PAUSED' ? phase.resume : phase
  const introCovered = activePhase.kind === 'INTRO' && activePhase.duration > 0
  const voiceEnabled = voice && sound.en && !muted
  const bo3 = match.format === 'BO3'
  const aiProgressPercent = state.config.mode === 'PVE' && state.ai !== null
    ? Math.round(aiThinkProgress(state) * 100)
    : 0
  const aiWarnMs = state.config.mode === 'PVE' && state.ai?.ult.kind === 'WARNING'
    ? state.ai.ult.remainingTicks * STEP_MS
    : 0

  const restart = useCallback(() => {
    const seconds = Math.max(5, Math.min(180, Math.round(nextRound || RULES.roundMs / 1000)))
    setNextRound(seconds)
    setConfirmExit(null)
    runtime.restart(makeSeed(), state.config.roundMs === null ? null : seconds * 1000)
  }, [nextRound, runtime, state.config.roundMs])

  const ruleBannerText = useMemo(() => (
    `${state.config.mode === 'PVE' ? 'Luyện cùng máy' : 'So tài cùng bạn'} · Câu đúng giúp mình tiến điểm · Câu sai chỉ hiện đáp án để học tiếp`
  ), [state.config.mode])

  const introBeat = getIntroBeat(state)
  let stageMessage
  if (introBeat) {
    stageMessage = <StageBanner key={introBeat.id} kind={introBeat.kind} beatId={introBeat.id}>{introBeat.text}</StageBanner>
  } else if (phase.kind === 'ULT_CUTSCENE') {
    const info = CHARACTERS[phase.cast.characterId]
    stageMessage = <StageBanner key={`ult-${phase.cast.side}-${state.fightTick}`} kind="ult"><strong>{info.highlight}</strong><small>{info.fact}</small></StageBanner>
  } else if (phase.kind === 'ROUND_OVER') {
    const title = phase.winner === 'DRAW'
      ? `HIỆP ${phase.round} · HÒA`
      : `HIỆP ${phase.round} · ${phase.winner === 'P1' ? 'NGƯỜI CHƠI 1' : state.config.mode === 'PVE' ? 'MÁY' : 'NGƯỜI CHƠI 2'} THẮNG!`
    stageMessage = <StageBanner key={`round-over-${phase.round}`} kind="ult">
      <strong>{title}</strong>
      <small>Tỷ số hiện tại {match.wins.P1} : {match.wins.P2} · Sắp vào hiệp tiếp theo</small>
    </StageBanner>
  } else if (phase.kind === 'KO_SLOWMO' || phase.kind === 'TIME_OVER') {
    stageMessage = <StageBanner key={phase.kind} kind="ult">
      {phase.kind === 'KO_SLOWMO' ? 'VỀ ĐÍCH' : 'HẾT GIỜ'}
    </StageBanner>
  }

  const p1Cfg = state.config.fighters.P1
  const p2Cfg = state.config.fighters.P2
  const p1 = state.fighters.P1
  const p2 = state.fighters.P2
  const p1Stunned = isStunned(p1, state.fightTick)
  const p2Stunned = isStunned(p2, state.fightTick)
  const p1StunRem = p1Stunned ? (p1.stunUntilTick! - state.fightTick) * STEP_MS : 0
  const p2StunRem = p2Stunned ? (p2.stunUntilTick! - state.fightTick) * STEP_MS : 0
  const p2IsAi = state.config.mode === 'PVE' && state.ai !== null
  const aiMoodText = p2IsAi ? (fighting ? aiMoodLabel(state) : 'Máy đang chờ') : ''
  const p1Urgent = isUltUrgent(state, 'P1')
  const p2Urgent = !p2IsAi && isUltUrgent(state, 'P2')

  return <main className="battle" data-phase={phase.kind}>
    <header className="battle-hud">
      <FighterHud
        side="P1"
        characterId={p1Cfg.characterId}
        bankName={p1Cfg.bank.name}
        damageTenths={p1Cfg.damageTenths}
        hp={state.config.maxHp - p1.hp}
        maxHp={state.config.maxHp}
        combo={p1.combo}
        charge={p1.charge}
        critical={p1.hp / state.config.maxHp <= tuning.urgentHpRatio}
        isAi={false}
        urgent={p1Urgent}
        aiWarnMs={0}
        ultWindowRemainingMs={p1.ultWindowRemainingMs}
        ultWindowTotalMs={p1.ultWindowTotalMs}
        healthTrailMs={tuning.healthTrailMs}
        bo3={bo3}
        wins={match.wins.P1}
        winsNeeded={match.winsNeeded}
      />
      <div className="timer-hub">
        <div className="utility">
          <button type="button" className="utility-pause-btn" disabled={phase.kind !== 'FIGHTING' && !paused}
            onClick={() => { setConfirmExit(null); runtime.togglePause() }} title="Esc Tạm dừng">Ⅱ Tạm dừng</button>
          <button type="button" onClick={onToggleMute} aria-pressed={muted} aria-label={muted ? 'Bật tiếng' : 'Tắt tiếng'}>
            <ArcadeIcon name={muted ? 'volume-off' : 'volume-on'} size="1.15em" />
            <span>{muted ? 'Tắt tiếng' : 'Âm thanh'}</span>
          </button>
        </div>
        <div className="timer" data-critical={remaining !== null && remaining <= tuning.tickSeconds}>
          <b>{bo3 ? `Lượt ${match.round}/3` : 'LƯỢT'}</b>
          <strong aria-label="Số giây còn lại">{remaining ?? '∞'}</strong>
          <span>GIÂY<small>/ {state.config.roundMs === null ? '∞' : `${state.config.roundMs / 1000} giây`}</small></span>
        </div>
      </div>
      <FighterHud
        side="P2"
        characterId={p2Cfg.characterId}
        bankName={p2Cfg.bank.name}
        damageTenths={p2Cfg.damageTenths}
        hp={state.config.maxHp - p2.hp}
        maxHp={state.config.maxHp}
        combo={p2.combo}
        charge={p2.charge}
        critical={p2.hp / state.config.maxHp <= tuning.urgentHpRatio}
        isAi={p2IsAi}
        urgent={p2Urgent}
        aiWarnMs={aiWarnMs}
        ultWindowRemainingMs={p2.ultWindowRemainingMs}
        ultWindowTotalMs={p2.ultWindowTotalMs}
        healthTrailMs={tuning.healthTrailMs}
        bo3={bo3}
        wins={match.wins.P2}
        winsNeeded={match.winsNeeded}
      />
    </header>

    <section className="battle-stage" aria-label="Sân chơi">
      <div className="stage-slash" aria-hidden="true" />
      <div className="stage-wordmark" aria-hidden="true">ĐẤU TRÍ</div>
      <span className="district">SÂN CHƠI SỬ VIỆT{bo3 ? ` · TỶ SỐ ${match.wins.P1}:${match.wins.P2}` : ''}</span>
      <span className="equalizer" data-quiet={muted || paused || !sound.bgm} aria-hidden="true">{[10, 22, 15, 24, 12, 18].map((height, i) =>
        <i key={i} style={{ '--bar': height + 'px', '--offset': i * -84 + 'ms' } as CSSProperties} />)}</span>
      <BattleStage runtime={runtime} p1Id={p1Cfg.characterId} p2Id={p2Cfg.characterId} perfMode={perfMode} onStageReady={handleStageReady} />
      {stageMessage}
      {introBeat && !introBeat.isFight &&
        <div className="intro-lines">{SIDES.map((side) => <span key={side}>{CHARACTERS[state.config.fighters[side].characterId].fact}</span>)}</div>}
      <StageBanner>{ruleBannerText}</StageBanner>
    </section>

    <div className="quiz-section" inert={paused || finished || roundOver} aria-hidden={paused || finished ? true : undefined}>
      <QuizPanel
        side="P1"
        characterId={p1Cfg.characterId}
        bankName={p1Cfg.bank.name}
        bankQuestionCount={p1Cfg.bank.questions.length}
        damageTenths={p1Cfg.damageTenths}
        slot={p1.slot}
        drawSeq={p1.deck.drawSeq}
        charge={p1.charge}
        stunDuration={p1.stunDuration}
        ultWindowRemainingMs={p1.ultWindowRemainingMs}
        ultWindowTotalMs={p1.ultWindowTotalMs}
        fighting={fighting}
        introCovered={introCovered}
        locked={p1Stunned}
        stunRemainingMs={p1StunRem}
        isAi={false}
        aiDifficulty={null}
        aiWarning={false}
        aiWarnRemainingMs={0}
        aiProgressPercent={0}
        aiMoodText=""
        ultUrgent={p1Urgent}
        runtime={runtime}
        voice={voiceEnabled}
        speak={speakP1}
        flash={flashes.P1}
      />
      <div className="center-divider" aria-hidden="true"><span /></div>
      <QuizPanel
        side="P2"
        characterId={p2Cfg.characterId}
        bankName={p2Cfg.bank.name}
        bankQuestionCount={p2Cfg.bank.questions.length}
        damageTenths={p2Cfg.damageTenths}
        slot={p2.slot}
        drawSeq={p2.deck.drawSeq}
        charge={p2.charge}
        stunDuration={p2.stunDuration}
        ultWindowRemainingMs={p2.ultWindowRemainingMs}
        ultWindowTotalMs={p2.ultWindowTotalMs}
        fighting={fighting}
        introCovered={introCovered}
        locked={p2Stunned}
        stunRemainingMs={p2StunRem}
        isAi={p2IsAi}
        aiDifficulty={p2IsAi && state.ai ? state.ai.difficulty : null}
        aiWarning={p2IsAi && state.ai?.ult.kind === 'WARNING'}
        aiWarnRemainingMs={aiWarnMs}
        aiProgressPercent={aiProgressPercent}
        aiMoodText={aiMoodText}
        ultUrgent={p2Urgent}
        runtime={runtime}
        voice={voiceEnabled}
        speak={speakP2}
        flash={flashes.P2}
      />
    </div>


    {paused && <ArcadeModal
      title={<span className="pause-title">Ⅱ TẠM DỪNG</span>}
      initialFocus={continueButton}
      onRequestClose={() => { setConfirmExit(null); runtime.resume() }}
      actions={confirmExit ? (
        <div className="pause-actions-grid pause-confirm-actions">
          <button type="button" className="secondary-button" onClick={() => setConfirmExit(null)}>Hủy</button>
          <button
            type="button"
            className="primary-button"
            onClick={() => {
              audio.stopBattleAudio()
              if (confirmExit === 'lobby') onExitLobby()
              else onExitHome()
            }}
          >Xác nhận rời trận</button>
        </div>
      ) : (
        <div className="pause-actions-grid">
          <button type="button" className="primary-button" onClick={() => runtime.resume()} ref={continueButton}>Tiếp tục đấu</button>
          <button type="button" className="secondary-button" onClick={restart}>Đấu lại</button>
          <button type="button" className="secondary-button" onClick={() => setConfirmExit('lobby')}>Về phòng chuẩn bị</button>
          <button type="button" className="secondary-button" onClick={() => setConfirmExit('home')}>Về trang chủ</button>
        </div>
      )}
    >
      {confirmExit ? (
        <p className="pause-confirm-warning">
          Xác nhận bỏ trận và về {confirmExit === 'lobby' ? 'phòng chuẩn bị' : 'trang chủ'}? Tiến độ và câu sai sẽ không được lưu.
        </p>
      ) : (
        <p>{phase.cause === 'renderer' ? 'Sân đấu đã tạm dừng. Có thể tiếp tục trận hiện tại.' :
          phase.cause === 'hidden' || phase.cause === 'clock-gap' ? 'Trận đấu đã dừng, đồng hồ sẽ tiếp tục khi mở lại.' : 'Câu hỏi hai bên đã ẩn, đồng hồ và máy đã tạm dừng.'}</p>
      )}
    </ArcadeModal>}
  </main>
}
