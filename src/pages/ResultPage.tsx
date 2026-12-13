// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import { SaveScores } from '../components/Classroom'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_TUNING, STEP_MS } from '../config/tuning'
import { CHARACTERS, spriteUrl } from '../data/characters'
import { speechText } from '../engine/audioEngine'
import { SIDES } from '../engine/battleTypes'
import type { BattleMode, Difficulty, Outcome, Side, WrongQuestion } from '../engine/battleTypes'
import { MvpSplash } from '../components/MvpSplash'
import { FOOTER_SECONDARY_GUARD_MS, buildSplashTimeline } from '../components/mvpSplashModel'
import { ArcadeBadge } from '../components/ui/ArcadeBadge'
import { ArcadeIcon } from '../components/ui/ArcadeIcon'

function accuracyText(correct: number, answered: number): string {
  if (answered === 0) return '—'
  return ((correct / answered) * 100).toFixed(1) + '%'
}

function avgSpeedText(responseTicks: number, answered: number): string {
  if (answered === 0) return '—'
  return ((responseTicks * STEP_MS) / answered / 1000).toFixed(1) + ' giây / câu'
}

function formatWrongBookText(side: Side, label: string, bankName: string, wrong: readonly WrongQuestion[]): string {
  const playerLabel = side === 'P1' ? 'Người chơi 1' : 'Người chơi 2'
  const header = `Đấu Trí Online · ${playerLabel} ${label} ôn tập câu sai (Bộ câu hỏi: ${bankName}, ${wrong.length} câu)`
  const lines = wrong.map((item, idx) => {
    const picked = item.selected.map((s) => `${s.text}${s.count > 1 ? ` ×${s.count}` : ''}`).join(' / ')
    const extra = [item.tag ? `Chủ đề: ${item.tag}` : '', item.explanation ? `Giải thích: ${item.explanation}` : ''].filter(Boolean).join('; ')
    return `${idx + 1}. ${item.stem} (Sai ${item.count} lần)\n   Đáp án đã chọn: ${picked}\n   Đáp án đúng: ${item.correctText}${extra ? `\n   ${extra}` : ''}`
  })
  return [header, ...lines].join('\n\n')
}

export function ResultPage({
  result,
  mode,
  aiDifficulty = 'normal',
  restartReady,
  mvpSplashMs = DEFAULT_TUNING.mvpSplashMs,
  mvpSplashSkipMs = DEFAULT_TUNING.mvpSplashSkipMs,
  resultGuardMs = DEFAULT_TUNING.resultGuardMs,
  voice,
  onSpeak,
  onCancelSpeech,
  onRematch,
  onBackLobby,
  onBackHome,
}: {
  result: Outcome
  mode: BattleMode
  aiDifficulty?: Difficulty
  restartReady: boolean
  mvpSplashMs?: number
  mvpSplashSkipMs?: number
  resultGuardMs?: number
  voice: boolean
  onSpeak: (side: Side, text: string) => void
  onCancelSpeech: () => void
  onRematch: () => void
  onBackLobby: () => void
  onBackHome: () => void
}) {
  const [filter, setFilter] = useState<'ALL' | Side>('ALL')
  const [copiedSide, setCopiedSide] = useState<Side | null>(null)
  const [fallbackCopy, setFallbackCopy] = useState<{ side: Side; text: string } | null>(null)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const reducedMotion = useMemo(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true,
    [],
  )
  const splashTimeline = useMemo(
    () => buildSplashTimeline(mvpSplashMs, mvpSplashSkipMs, reducedMotion),
    [mvpSplashMs, mvpSplashSkipMs, reducedMotion],
  )
  const [splashMounted, setSplashMounted] = useState(() => splashTimeline.totalMs > 0)
  const [resultEntering, setResultEntering] = useState(() => splashTimeline.totalMs === 0)
  const [guardOpen, setGuardOpen] = useState(() => splashTimeline.totalMs === 0 && restartReady)
  const [secondaryGuardOpen, setSecondaryGuardOpen] = useState(() => splashTimeline.totalMs === 0)

  useEffect(() => () => {
    onCancelSpeech()
    if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current)
  }, [onCancelSpeech])

  const prevResultRef = useRef(result)
  const prevTotalRef = useRef(splashTimeline.totalMs)
  useEffect(() => {
    if (prevResultRef.current !== result || prevTotalRef.current !== splashTimeline.totalMs) {
      prevResultRef.current = result
      prevTotalRef.current = splashTimeline.totalMs
      const hasSplash = splashTimeline.totalMs > 0
      setSplashMounted(hasSplash)
      setResultEntering(!hasSplash)
    }
  }, [result, splashTimeline.totalMs])

  useEffect(() => {
    if (splashMounted) {
      setGuardOpen(false)
      return
    }
    if (splashTimeline.totalMs === 0 && restartReady) {
      setGuardOpen(true)
      return
    }
    setGuardOpen(false)
    const timer = setTimeout(() => setGuardOpen(true), Math.max(0, resultGuardMs))
    return () => clearTimeout(timer)
  }, [splashMounted, splashTimeline.totalMs, restartReady, resultGuardMs, result])

  useEffect(() => {
    if (splashMounted) {
      setSecondaryGuardOpen(false)
      return
    }
    if (splashTimeline.totalMs === 0) {
      setSecondaryGuardOpen(true)
      return
    }
    setSecondaryGuardOpen(false)
    const timer = setTimeout(() => setSecondaryGuardOpen(true), FOOTER_SECONDARY_GUARD_MS)
    return () => clearTimeout(timer)
  }, [splashMounted, splashTimeline.totalMs, result])

  const handleSplashStageExit = useCallback(() => {
    setResultEntering(true)
  }, [])

  const handleSplashComplete = useCallback(() => {
    setResultEntering(true)
    setSplashMounted(false)
  }, [])

  const p1 = result.fighters.P1
  const p2 = result.fighters.P2
  const winnerSide = result.winner === 'DRAW' ? null : result.winner
  const winnerData = winnerSide ? result.fighters[winnerSide] : null
  const winnerChar = winnerData ? CHARACTERS[winnerData.characterId] : null
  const durationSec = Math.max(1, Math.round((result.durationTicks * STEP_MS) / 1000))
  const heroStamp = result.winner === 'DRAW' ? 'HÒA' : result.reason === 'KO' ? 'VỀ ĐÍCH' : 'HẾT GIỜ'

  const handleCopy = async (side: Side) => {
    const fighter = result.fighters[side]
    const charName = CHARACTERS[fighter.characterId].name
    const text = formatWrongBookText(side, charName, fighter.bankName, fighter.wrong)
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        setCopiedSide(side)
        setFallbackCopy(null)
        if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current)
        copyTimerRef.current = setTimeout(() => {
          setCopiedSide((prev) => (prev === side ? null : prev))
          copyTimerRef.current = null
        }, 2200)
        return
      }
    } catch {
      // fall through to manual selectable copy box
    }
    setFallbackCopy({ side, text })
  }

  const visibleSides: readonly Side[] = filter === 'ALL' ? SIDES : [filter]

  const shellClass = [
    'page-shell',
    'result-page',
    splashMounted ? 'result-splash-active' : '',
    !resultEntering && splashMounted ? 'result-hidden-behind-splash' : '',
    resultEntering && splashTimeline.totalMs > 0 ? 'result-entering' : '',
  ].filter(Boolean).join(' ')

  return <main className={shellClass} data-splash-active={splashMounted}>
    {splashMounted && (
      <MvpSplash
        result={result}
        mode={mode}
        aiDifficulty={aiDifficulty}
        timeline={splashTimeline}
        onStageExit={handleSplashStageExit}
        onComplete={handleSplashComplete}
      />
    )}
    <div className="result-scroll" inert={splashMounted} aria-hidden={splashMounted ? true : undefined}>
      <section className="result-top-grid">
        <div className={'result-hero-card ' + (winnerData ? '' : 'result-hero-draw')}>
          {winnerData && (
            <div className="result-hero-art">
              <img src={spriteUrl(winnerData.characterId)} alt={winnerChar?.name ?? ''} />
            </div>
          )}
          <div className="result-hero-meta">
            <ArcadeBadge variant={winnerSide ? 'gold' : 'slate'}>
              {winnerSide
                ? <><ArcadeIcon name="trophy" size={16} /> {winnerSide === 'P1' ? 'Người chơi 1' : mode === 'PVE' ? 'Máy' : 'Người chơi 2'} thắng · {result.reason === 'KO' ? 'Đạt mốc điểm' : 'Phân định khi hết giờ'}</>
                : <><ArcadeIcon name="draw-clash" size={16} /> Ngang tài · Hòa</>}
            </ArcadeBadge>
            <h1 className="result-stamp">{heroStamp}</h1>
            <h2 className="result-winner-name">{winnerChar ? winnerChar.name : 'Hai bên hòa'}</h2>
            <p className="result-winner-quote">
              {winnerChar ? winnerChar.fact : result.decidedBy === 'TIE' ? 'Hai bên có điểm và tỷ lệ đúng bằng nhau' : ''}
            </p>
            {result.matchFormat === 'BO3' && (
              <div className="result-bo3-summary">
                <ArcadeBadge variant="crimson">Tỷ số · Người chơi 1 {result.wins.P1} : {result.wins.P2} Người chơi 2</ArcadeBadge>
                {result.rounds.map((r) => (
                  <span key={r.round} className="round-pill">
                    Hiệp {r.round}: {r.winner === 'DRAW' ? 'Hòa' : `${r.winner === 'P1' ? 'Người chơi 1' : 'Người chơi 2'} thắng`}
                  </span>
                ))}
              </div>
            )}
            <div className="result-hero-pills">
              <span>Tổng thời gian {durationSec} giây</span>
              {winnerData && <span>Điểm tri thức {result.maxHp - winnerData.hp}</span>}
              {winnerData && <span>Hệ số điểm ×{(winnerData.damageTenths / 10).toFixed(1)}</span>}
            </div>
          </div>
        </div>

        <div className="result-stats-card">
          <div className="stats-header">
            <span className="stats-side-p1">
              ● Người chơi 1 · {CHARACTERS[p1.characterId].name}{result.winner === 'P1' ? ' (Thắng)' : ''}
              <small>{p1.bankName} · {(p1.damageTenths / 10).toFixed(1)}x</small>
            </span>
            <span className="stats-center-title">Kết quả trận đấu</span>
            <span className="stats-side-p2">
              <small>{p2.bankName} · {(p2.damageTenths / 10).toFixed(1)}x</small>
              {mode === 'PVE' ? 'Máy' : 'Người chơi 2'} · {CHARACTERS[p2.characterId].name}{result.winner === 'P2' ? ' (Thắng)' : ''} ●
            </span>
          </div>

          <div className="stats-rows">
            <div className="stats-row">
              <strong>{result.maxHp - p1.hp} điểm</strong>
              <span>Điểm tri thức</span>
              <strong>{result.maxHp - p2.hp} điểm</strong>
            </div>
            <div className="stats-row">
              <strong>{p1.answered} câu (đúng {p1.correct})</strong>
              <span>Tổng số câu / số câu đúng</span>
              <strong>{p2.answered} câu (đúng {p2.correct})</strong>
            </div>
            <div className="stats-row">
              <strong className="stat-accent-green">{accuracyText(p1.correct, p1.answered)}</strong>
              <span>Tỷ lệ trả lời đúng</span>
              <strong className="stat-accent-cyan">{accuracyText(p2.correct, p2.answered)}</strong>
            </div>
            <div className="stats-row">
              <strong>{avgSpeedText(p1.responseTicks, p1.answered)}</strong>
              <span>Thời gian trả lời trung bình</span>
              <strong>{avgSpeedText(p2.responseTicks, p2.answered)}</strong>
            </div>
            <div className="stats-row">
              <strong className="stat-accent-gold">× {p1.maxCombo}</strong>
              <span>Chuỗi câu đúng dài nhất</span>
              <strong className="stat-accent-gold">× {p2.maxCombo}</strong>
            </div>
            <div className="stats-row">
              <strong>{p1.ults} lần</strong>
              <span>Số lượt bứt tốc</span>
              <strong>{p2.ults} lần</strong>
            </div>
          </div>
        </div>
      </section>

      <SaveScores scores={mode === 'PVE' ? [result.maxHp - p1.hp] : [result.maxHp - p1.hp, result.maxHp - p2.hp]} />
      <section className="wrongbook-section" aria-label="Ôn tập câu sai của trận này">
        <div className="wrongbook-toolbar">
          <h2>Ôn tập câu trả lời sai</h2>
          <div className="wrongbook-tabs" role="tablist" aria-label="Lọc câu sai theo người chơi">
            <button type="button" role="tab" aria-selected={filter === 'ALL'} className={filter === 'ALL' ? 'active' : ''}
              onClick={() => setFilter('ALL')}>
              So sánh hai bên ({p1.wrong.length + p2.wrong.length})
            </button>
            <button type="button" role="tab" aria-selected={filter === 'P1'} className={filter === 'P1' ? 'active' : ''}
              onClick={() => setFilter('P1')}>
              Người chơi 1 · Câu sai ({p1.wrong.length})
            </button>
            <button type="button" role="tab" aria-selected={filter === 'P2'} className={filter === 'P2' ? 'active' : ''}
              onClick={() => setFilter('P2')}>
              {mode === 'PVE' ? 'Máy' : 'Người chơi 2'} · Câu sai ({p2.wrong.length})
            </button>
          </div>
        </div>

        <div className={'wrongbook-grid ' + (visibleSides.length === 1 ? 'single-col' : '')}>
          {visibleSides.map((side) => {
            const fighter = result.fighters[side]
            const charInfo = CHARACTERS[fighter.characterId]
            const totalMistakes = fighter.wrong.reduce((sum, item) => sum + item.count, 0)
            const sideLabel = mode === 'PVE' && side === 'P2' ? 'Máy' : side === 'P1' ? 'Người chơi 1' : 'Người chơi 2'

            return <article key={side} className="wrongbook-column" data-side={side}>
              <header className="wrongbook-col-head">
                <div>
                  <h3>
                    {sideLabel} Ôn tập câu sai · {charInfo.name}
                    <ArcadeBadge variant={fighter.wrong.length ? 'crimson' : 'emerald'}>
                      {fighter.wrong.length ? `${fighter.wrong.length} câu sai khác nhau (sai ${totalMistakes} lần)` : 'Không có câu sai'}
                    </ArcadeBadge>
                  </h3>
                  <p>Bộ câu hỏi đã dùng: {fighter.bankName} (Câu trùng đã được gộp)</p>
                </div>
                {fighter.wrong.length > 0 && (
                  <button type="button" className="copy-wrong-btn" onClick={() => void handleCopy(side)}>
                    <ArcadeIcon name={copiedSide === side ? 'check' : 'copy'} size={14} />
                    <span>{copiedSide === side ? 'Đã sao chép' : 'Sao chép câu sai'}</span>
                  </button>
                )}
              </header>

              {fallbackCopy?.side === side && (
                <div className="fallback-copy-box">
                  <small>Trình duyệt chưa cấp quyền clipboard, vui lòng chọn và sao chép thủ công: </small>
                  <textarea readOnly value={fallbackCopy.text} rows={4} onFocus={(e) => e.currentTarget.select()} />
                </div>
              )}

              {fighter.wrong.length === 0 ? (
                <div className="wrongbook-perfect">
                  <span className="perfect-icon" aria-hidden="true"><ArcadeIcon name="perfect-crown" size={30} /></span>
                  <div>
                    <strong>Không có câu sai · Xuất sắc!</strong>
                    <p>{fighter.answered > 0 ? `Đã trả lời ${fighter.answered} câu, đều đúng. Giỏi lắm!` : 'Trận này không ghi nhận câu sai.'}</p>
                  </div>
                </div>
              ) : (
                <div className="wrongbook-list">
                  {fighter.wrong.map((item) => {
                    const readText = speechText({
                      id: item.questionId,
                      stem: item.stem,
                      options: ['', '', '', ''],
                      answer: 0,
                      speechText: item.speechText,
                    })
                    return <div key={item.questionId} className="wrong-item">
                      <div className="wrong-item-head">
                        <div className="wrong-stem-line">
                          <strong>{item.stem}</strong>
                          {item.phonetic && <span className="wrong-phonetic">{item.phonetic}</span>}
                        </div>
                        <div className="wrong-item-badges">
                          {readText && (
                            <button
                              type="button"
                              className="en-button"
                              disabled={!voice}
                              aria-label={voice ? `Đọc ${readText}` : 'Không có giọng đọc tiếng Anh khi chơi ngoại tuyến'}
                              onClick={() => onSpeak(side, readText)}
                            ><ArcadeIcon name="volume-on" size={14} /> Đọc</button>
                          )}
                          {item.tag && <ArcadeBadge variant="slate">{item.tag}</ArcadeBadge>}
                          <ArcadeBadge variant="crimson">Sai {item.count} lần</ArcadeBadge>
                        </div>
                      </div>
                      <div className="wrong-compare">
                        <div className="wrong-picked">
                          <span>Đáp án bạn đã chọn: </span>
                          <strong>
                            {item.selected.map((s) => `${s.text}${s.count > 1 ? ` (×${s.count})` : ''}`).join('、')}
                          </strong>
                        </div>
                        <div className="wrong-correct">
                          <span><ArcadeIcon name="check" size={14} /> Đáp án đúng: </span>
                          <strong>{item.correctText}</strong>
                        </div>
                      </div>
                      {item.explanation && <p className="wrong-explanation"><ArcadeIcon name="bulb" size={14} className="arcade-icon-inline" />{item.explanation}</p>}
                    </div>
                  })}
                </div>
              )}
            </article>
          })}
        </div>
      </section>
    </div>

    <footer
      className="result-footer"
      data-secondary-guard={!secondaryGuardOpen}
      inert={splashMounted}
      aria-hidden={splashMounted ? true : undefined}
    >
      <button
        type="button"
        className="primary-button replay-cta"
        disabled={!guardOpen}
        onClick={onRematch}
      >
        {guardOpen ? '↻ Đấu lại (giữ nhân vật và bộ câu hỏi)' : '↻ Đang mở khóa nút...'}
      </button>
      <button
        type="button"
        className="secondary-button"
        aria-disabled={!secondaryGuardOpen || undefined}
        onClick={() => { if (secondaryGuardOpen) onBackLobby() }}
      ><ArcadeIcon name="settings" size={16} /> Về phòng chuẩn bị (Đổi nhân vật / câu hỏi)</button>
      <button
        type="button"
        className="secondary-button"
        aria-disabled={!secondaryGuardOpen || undefined}
        onClick={() => { if (secondaryGuardOpen) onBackHome() }}
      ><ArcadeIcon name="home" size={16} /> Về trang chủ</button>
    </footer>
  </main>
}
