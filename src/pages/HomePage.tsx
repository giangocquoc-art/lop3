// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import type { CSSProperties, FocusEvent, PointerEvent } from 'react'
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { OpenSourceModal } from '../components/OpenSourceModal'
import { ArcadeIcon } from '../components/ui/ArcadeIcon'
import { APP_LICENSE_LABEL, OSS_OFFLINE_DOWNLOAD_URL, OSS_REPO_URL, OSS_SOURCE_ZIP_URL } from '../config/ossInfo'
import type { ResolvedPerfMode } from '../config/perfMode'
import { BUILTIN_BANK_COUNT, BUILTIN_QUESTION_TOTAL } from '../data/builtinBankMeta'
import { CHARACTERS, spriteUrl } from '../data/characters'
import type { BankSnapshot, CharacterId } from '../engine/battleTypes'
import {
  HOME_STAGE_FIGHTERS,
  HOME_TITLE_CHARS,
  HOME_ULT_PREVIEW_MS,
  formatHomeBankBadge,
  resolveHomeFighterPose,
} from './homeStageModel'

function isHoverCapablePointer(event?: Pick<PointerEvent<HTMLElement>, 'pointerType'>): boolean {
  return event?.pointerType === 'mouse' || event?.pointerType === 'pen'
}

// Lazy split so the full 8-chapter guide never enters the homepage first-load bundle.
const UserGuideModal = lazy(() =>
  import('../components/UserGuideModal').then((m) => ({ default: m.UserGuideModal })),
)

const LOGO_SPARKS = [
  { id: 's1', x: '2%', y: '10%', size: 9, color: '#FACC15', delay: '0s' },
  { id: 's2', x: '46%', y: '-4%', size: 11, color: '#FFFFFF', delay: '0.6s' },
  { id: 's3', x: '98%', y: '8%', size: 10, color: '#EF4444', delay: '1.1s' },
  { id: 's4', x: '22%', y: '88%', size: 8, color: '#F87171', delay: '1.7s' },
  { id: 's5', x: '73%', y: '84%', size: 9, color: '#FACC15', delay: '2.2s' },
  { id: 's6', x: '101%', y: '56%', size: 7, color: '#FFFFFF', delay: '2.8s' },
] as const

const STAGE_EMBERS = [
  { id: 'e1', left: '14%', top: '52%', size: 4, delay: '0s', duration: '5.6s' },
  { id: 'e2', left: '29%', top: '34%', size: 3, delay: '1.4s', duration: '6.4s' },
  { id: 'e3', left: '43%', top: '61%', size: 4, delay: '2.6s', duration: '5.2s' },
  { id: 'e4', left: '61%', top: '38%', size: 3, delay: '0.8s', duration: '6.8s' },
  { id: 'e5', left: '76%', top: '48%', size: 4, delay: '2.1s', duration: '5.8s' },
  { id: 'e6', left: '88%', top: '28%', size: 3, delay: '3.2s', duration: '6.1s' },
] as const

export interface HomePageProps {
  customBanks: readonly BankSnapshot[]
  muted: boolean
  onToggleMute: () => void
  onToggleFullscreen: () => void
  isFullscreen: boolean
  perfMode?: ResolvedPerfMode
  onTogglePerfMode?: () => void
  onStartPractice?: () => void
  onStartBoss?: () => void
  onStartAdventure?: () => void
  onStartLearning?: () => void
  onStartPvp: () => void
  onStartPve: () => void
  onOpenBankManager: () => void
  onPreviewUltSfx?: () => void
}

export function HomePage({
  customBanks,
  muted,
  onToggleMute,
  onToggleFullscreen,
  isFullscreen,
  perfMode = 'standard',
  onTogglePerfMode,
  onStartPractice,
  onStartBoss,
  onStartAdventure,
  onStartLearning,
  onStartPvp,
  onStartPve,
  onOpenBankManager,
  onPreviewUltSfx,
}: HomePageProps) {
  const [hoveredId, setHoveredId] = useState<CharacterId | null>(null)
  const [ultId, setUltId] = useState<CharacterId | null>(null)
  const [glintNonce, setGlintNonce] = useState(0)
  const [ossModalOpen, setOssModalOpen] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const ultTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pointerHoverIdRef = useRef<CharacterId | null>(null)
  const lastPointerTypeRef = useRef<string | null>(null)

  const bankBadgeText = formatHomeBankBadge(BUILTIN_BANK_COUNT, BUILTIN_QUESTION_TOTAL, customBanks)
  const activeId: CharacterId | null = ultId ?? hoveredId
  const activeFighter = activeId ? CHARACTERS[activeId] : null
  const isUltPreviewing = activeId !== null && ultId === activeId

  const clearUltTimer = () => {
    if (ultTimerRef.current !== null) {
      clearTimeout(ultTimerRef.current)
      ultTimerRef.current = null
    }
  }

  useEffect(() => {
    return () => {
      clearUltTimer()
    }
  }, [])

  // Reset pointer-origin guard on keyboard navigation so Tab focus highlights fighters cleanly
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
    const onKeyDown = () => {
      lastPointerTypeRef.current = null
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [])

  // Prewarm attack and ult sprites asynchronously after initial paint so hover/click pose switches are instant.
  useEffect(() => {
    if (typeof Image === 'undefined') return
    let cancelled = false
    const preloaded: HTMLImageElement[] = []

    const warmSprites = () => {
      if (cancelled) return
      for (const spec of HOME_STAGE_FIGHTERS) {
        for (const pose of ['attack', 'ult'] as const) {
          const img = new Image()
          img.decoding = 'async'
          img.src = spriteUrl(spec.id, pose)
          preloaded.push(img)
        }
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
      idleHandle = win.requestIdleCallback(warmSprites, { timeout: 600 })
    } else {
      timeoutHandle = setTimeout(warmSprites, 160)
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

  const handleSelectHover = (id: CharacterId) => {
    setHoveredId(id)
    if (ultId !== null && ultId !== id) {
      clearUltTimer()
      setUltId(null)
    }
  }

  const handleClearHover = (id: CharacterId) => {
    setHoveredId((current) => (current === id ? null : current))
  }

  const handlePointerEnterFighter = (id: CharacterId, event?: PointerEvent<HTMLElement>) => {
    if (!isHoverCapablePointer(event)) return
    lastPointerTypeRef.current = event?.pointerType ?? 'mouse'
    pointerHoverIdRef.current = id
    handleSelectHover(id)
  }

  const handlePointerLeaveFighter = (id: CharacterId, event?: PointerEvent<HTMLElement>) => {
    if (!isHoverCapablePointer(event)) return
    if (pointerHoverIdRef.current === id) {
      pointerHoverIdRef.current = null
    }
    handleClearHover(id)
  }

  const handlePointerDownFighter = (event?: PointerEvent<HTMLElement>) => {
    const pointerType = event?.pointerType ?? null
    lastPointerTypeRef.current = pointerType
    if (pointerType === 'touch') {
      pointerHoverIdRef.current = null
      setHoveredId(null)
    }
  }

  const handleFocusFighter = (id: CharacterId, event?: FocusEvent<HTMLElement>) => {
    // Never let touch-triggered focus lock hoveredId into a sticky hover state
    if (lastPointerTypeRef.current === 'touch') return
    const target = event?.currentTarget
    if (target && typeof target.matches === 'function') {
      let focusVisible = false
      try {
        focusVisible = target.matches(':focus-visible')
      } catch {
        focusVisible = lastPointerTypeRef.current === null
      }
      if (!focusVisible) return
    } else if (lastPointerTypeRef.current !== null) {
      return
    }
    handleSelectHover(id)
  }

  const handleBlurFighter = (id: CharacterId) => {
    if (pointerHoverIdRef.current === id) return
    handleClearHover(id)
  }

  const handleTriggerUlt = (id: CharacterId) => {
    clearUltTimer()
    const isActiveRealPointerHover =
      lastPointerTypeRef.current !== 'touch' && pointerHoverIdRef.current === id
    if (!isActiveRealPointerHover) {
      setHoveredId(null)
    }
    setUltId(id)
    if (!muted) {
      onPreviewUltSfx?.()
    }
    ultTimerRef.current = setTimeout(() => {
      ultTimerRef.current = null
      setUltId((current) => (current === id ? null : current))
    }, HOME_ULT_PREVIEW_MS)
  }

  const handleLogoGlint = (event?: PointerEvent<HTMLElement>) => {
    if (event && !isHoverCapablePointer(event)) return
    setGlintNonce((n) => n + 1)
  }

  return (
    <main className="page-shell home-page" data-active-fighter={activeId ?? ''}>
      <div className="home-slash" aria-hidden="true">
        <span className="home-slash-shimmer" />
        <span className="home-watermark">QUIZ CLASH</span>
        <span className="home-floor-horizon" />
        <div className="home-embers">
          {STAGE_EMBERS.map((ember) => (
            <i
              key={ember.id}
              className="home-ember"
              style={{
                left: ember.left,
                top: ember.top,
                width: `${ember.size}px`,
                height: `${ember.size}px`,
                animationDelay: ember.delay,
                animationDuration: ember.duration,
              }}
            />
          ))}
        </div>
      </div>

      <header className="page-topbar home-topbar">
        <div className="topbar-left">
          <span className="district-pill"><i aria-hidden="true" /> 01 / CRIMSON DISTRICT</span>
          <span className="feature-pill">Chơi offline trên web · 60 FPS · Cảm ứng / bàn phím đôi</span>
        </div>
        <div className="topbar-right">
          <button
            type="button"
            className="top-action-btn top-action-guide"
            onClick={() => setGuideOpen(true)}
            title="Mở hướng dẫn sử dụng QUIZ CLASH (8 mục)"
          >
            <ArcadeIcon name="book-open" size={16} />
            <span>Hướng dẫn</span>
          </button>
          <button
            type="button"
            className="top-action-btn top-action-oss"
            onClick={() => setOssModalOpen(true)}
            title="Mã nguồn và bản offline · Giấy phép CC BY-NC-SA 4.0"
          >
            <ArcadeIcon name="code-repo" size={15} />
            <span>{'Mã nguồn & offline'}</span>
          </button>
          {onStartLearning && <button type="button" className="top-action-btn" onClick={onStartLearning}><ArcadeIcon name="book-open" size={16}/><span>Hồ sơ học tập</span></button>}
          {onTogglePerfMode && (
            <button
              type="button"
              className="top-action-btn"
              data-perf-mode={perfMode}
              onClick={onTogglePerfMode}
              aria-pressed={perfMode === 'lite'}
              title={perfMode === 'lite' ? 'Đang tiết kiệm pin (bấm để đổi đồ họa)' : 'Đồ họa chuẩn (bấm để tiết kiệm pin)'}
            >
              <ArcadeIcon name={perfMode === 'lite' ? 'shield' : 'bolt'} size={15} />
              <span>{perfMode === 'lite' ? 'Tiết kiệm pin' : 'Đồ họa chuẩn'}</span>
            </button>
          )}
          <button type="button" className="top-action-btn" onClick={onToggleMute} aria-pressed={muted}>
            <ArcadeIcon name={muted ? 'volume-off' : 'volume-on'} size={15} />
            <span>{muted ? 'Tắt âm thanh' : 'Bật âm thanh'}</span>
          </button>
          <button type="button" className="top-action-btn top-action-fullscreen" onClick={onToggleFullscreen}>
            <ArcadeIcon name={isFullscreen ? 'exit-fullscreen' : 'fullscreen'} size={15} />
            <span>{isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình F11'}</span>
          </button>
        </div>
      </header>

      <section className="home-hero" aria-label="Sân khấu chính">
        <div className="hero-center">
          <span className="hero-eyebrow">
            <ArcadeIcon name="bolt" size={14} />
            <span>TOÁN LỚP 3 · MATH & ENGLISH</span>
          </span>

          <div
            className="hero-logo-lockup"
            onPointerEnter={handleLogoGlint}
            data-glint-nonce={glintNonce}
          >
            <h1 className="hero-title" aria-label="Đấu Trí">
              {HOME_TITLE_CHARS.map((item) => (
                <span
                  key={item.char}
                  className="hero-title-char"
                  aria-hidden="true"
                  style={{
                    '--char-index': item.delayIndex,
                    '--char-offset-y': `${item.offsetY}px`,
                    '--char-tilt': `${item.tiltDeg}deg`,
                  } as CSSProperties}
                >
                  {item.char}
                </span>
              ))}
            </h1>
            <span className="hero-blade-sweep" aria-hidden="true" />
            {glintNonce > 0 && (
              <span
                key={glintNonce}
                className="hero-blade-sweep hero-blade-sweep-instant"
                aria-hidden="true"
              />
            )}
            <span className="hero-logo-sparks" aria-hidden="true">
              {LOGO_SPARKS.map((spark) => (
                <i
                  key={spark.id}
                  className="hero-logo-spark"
                  style={{
                    left: spark.x,
                    top: spark.y,
                    width: `${spark.size}px`,
                    height: `${spark.size}px`,
                    background: spark.color,
                    animationDelay: spark.delay,
                  }}
                />
              ))}
            </span>
          </div>

          <div className="hero-subtitle-row">
            <span className="hero-line" aria-hidden="true" />
            <span className="hero-en-subtitle">QUIZ CLASH</span>
            <span className="hero-line" aria-hidden="true" />
          </div>

          <p className="hero-tagline">Luyện Toán · Làm quen tiếng Anh · Trả lời đúng để tung chiêu</p>
        </div>

        <div className="hero-stage-fighters" aria-label="Sân khấu 6 người bạn đồng hành">
          {HOME_STAGE_FIGHTERS.map((spec) => {
            const fighter = CHARACTERS[spec.id]
            const pose = resolveHomeFighterPose(spec.id, hoveredId, ultId)
            const isFocused = activeId === spec.id
            const isUlt = ultId === spec.id
            const isDimmed = activeId !== null && activeId !== spec.id

            return (
              <button
                key={spec.id}
                type="button"
                className={`stage-fighter stage-fighter-${spec.team} stage-fighter-${spec.depth} stage-fighter-${spec.id}`}
                data-fighter-id={spec.id}
                data-team={spec.team}
                data-depth={spec.depth}
                data-pose={pose}
                data-active={isFocused ? 'true' : 'false'}
                data-ult={isUlt ? 'true' : 'false'}
                data-dimmed={isDimmed ? 'true' : 'false'}
                data-mirrored={spec.mirrored ? 'true' : 'false'}
                aria-label={`${fighter.name} · ${fighter.title}，Bấm xem tuyệt chiêu`}
                aria-pressed={isFocused}
                style={{
                  '--fighter-color': fighter.color,
                  '--fighter-accent': fighter.accent,
                  '--idle-delay': `${spec.idleDelaySec}s`,
                } as CSSProperties}
                onPointerEnter={(event) => handlePointerEnterFighter(spec.id, event)}
                onPointerLeave={(event) => handlePointerLeaveFighter(spec.id, event)}
                onPointerDown={(event) => handlePointerDownFighter(event)}
                onFocus={(event) => handleFocusFighter(spec.id, event)}
                onBlur={() => handleBlurFighter(spec.id)}
                onClick={() => handleTriggerUlt(spec.id)}
              >
                <span className="stage-fighter-aura" aria-hidden="true">
                  <span className="stage-fighter-burst" />
                  <span className="stage-fighter-halo" />
                  <span className="stage-fighter-speedline stage-fighter-speedline-1" />
                  <span className="stage-fighter-speedline stage-fighter-speedline-2" />
                </span>
                <span className="stage-fighter-pad" aria-hidden="true">
                  <span className="stage-fighter-ring" />
                </span>
                <span className="stage-fighter-motion" aria-hidden="true">
                  <img
                    className="stage-fighter-sprite"
                    src={spriteUrl(spec.id, pose)}
                    alt=""
                    draggable={false}
                  />
                </span>
              </button>
            )
          })}
        </div>

        {activeFighter && activeId && (
          <div
            className="hero-nameplate"
            data-fighter-id={activeId}
            data-mode={isUltPreviewing ? 'ult' : 'attack'}
            role="status"
            aria-live="polite"
            style={{
              '--fighter-color': activeFighter.color,
              '--fighter-accent': activeFighter.accent,
            } as CSSProperties}
          >
            <div className="nameplate-top">
              <div className="nameplate-identity">
                <span className="nameplate-bar" aria-hidden="true" />
                <strong className="nameplate-name">{activeFighter.name}</strong>
                <span className="nameplate-role">{activeFighter.title}</span>
              </div>
              <span className="nameplate-ult-pill">
                <ArcadeIcon name="flame" size={13} />
                <span>Tuyệt chiêu：{activeFighter.skill}</span>
              </span>
            </div>
            <div className="nameplate-bottom">
              <p className="nameplate-quote">“{isUltPreviewing ? activeFighter.quote : activeFighter.intro}”</p>
              <span className="nameplate-tip">
                {isUltPreviewing ? 'Đang xem tuyệt chiêu' : 'Bấm xem tuyệt chiêu'}
              </span>
            </div>
          </div>
        )}

        <div className="hero-roster" role="group" aria-label="Đội hình 6 người bạn đồng hành">
          <span className="hero-roster-label">6 người bạn đồng hành</span>
          {HOME_STAGE_FIGHTERS.map((spec) => {
            const fighter = CHARACTERS[spec.id]
            const isFocused = activeId === spec.id
            const isUlt = ultId === spec.id
            return (
              <button
                key={spec.id}
                type="button"
                className="hero-roster-chip"
                data-roster-id={spec.id}
                data-active={isFocused ? 'true' : 'false'}
                data-ult={isUlt ? 'true' : 'false'}
                aria-pressed={isFocused}
                style={{ '--fighter-color': fighter.color } as CSSProperties}
                onPointerEnter={(event) => handlePointerEnterFighter(spec.id, event)}
                onPointerLeave={(event) => handlePointerLeaveFighter(spec.id, event)}
                onPointerDown={(event) => handlePointerDownFighter(event)}
                onFocus={(event) => handleFocusFighter(spec.id, event)}
                onBlur={() => handleBlurFighter(spec.id)}
                onClick={() => handleTriggerUlt(spec.id)}
              >
                <i style={{ background: fighter.color }} aria-hidden="true" />
                <span>{fighter.name}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="home-modes" data-expanded={Boolean(onStartBoss)} aria-label="Chọn chế độ">
        <button type="button" className="mode-card mode-card-pvp" onClick={onStartPvp}>
          <div className="mode-card-left">
            <span className="mode-icon mode-icon-pvp" aria-hidden="true">
              <ArcadeIcon name="pvp-swords" size={26} />
            </span>
            <div className="mode-card-text">
              <div className="mode-title-row">
                <h2>Hai bạn thi đấu</h2>
                <span className="mode-badge mode-badge-pvp">Đề xuất · PVP</span>
              </div>
              <p>Bộ câu hỏi riêng · Cảm ứng và bàn phím</p>
            </div>
          </div>
          <span className="mode-cta mode-cta-pvp">Đấu hai người →</span>
        </button>

        <button type="button" className="mode-card mode-card-pve" onClick={onStartPve}>
          <div className="mode-card-left">
            <span className="mode-icon mode-icon-pve" aria-hidden="true">
              <ArcadeIcon name="pve-bot" size={26} />
            </span>
            <div className="mode-card-text">
              <div className="mode-title-row">
                <h2>Luyện tập với AI</h2>
                <span className="mode-badge mode-badge-pve">3 mức AI</span>
              </div>
              <p>AI suy nghĩ như người chơi · Cảnh báo đầy năng lượng</p>
            </div>
          </div>
          <span className="mode-cta mode-cta-pve">Luyện tập ngay →</span>
        </button>

        {onStartAdventure && <button type="button" className="mode-card mode-card-bank" onClick={onStartAdventure}><div className="mode-card-left"><span className="mode-icon mode-icon-bank" aria-hidden="true"><ArcadeIcon name="trophy" size={26} /></span><div className="mode-card-text"><div className="mode-title-row"><h2>Phiêu lưu Toán học</h2><span className="mode-badge mode-badge-bank">6 vùng đất</span></div><p>15 ải · Thu thập sao · Mở khóa Boss</p></div></div><span className="mode-cta mode-cta-bank">Khám phá →</span></button>}
        {onStartBoss && <button type="button" className="mode-card mode-card-pve" onClick={onStartBoss}><div className="mode-card-left"><span className="mode-icon mode-icon-pve" aria-hidden="true"><ArcadeIcon name="pve-bot" size={26} /></span><div className="mode-card-text"><div className="mode-title-row"><h2>Boss Toán học</h2><span className="mode-badge mode-badge-pve">3 thử thách</span></div><p>Phá khiên · Phản công · Tuyệt chiêu</p></div></div><span className="mode-cta mode-cta-pve">Vượt ải →</span></button>}
        {onStartPractice && <button type="button" className="mode-card mode-card-bank" onClick={onStartPractice}>
          <div className="mode-card-left"><span className="mode-icon mode-icon-bank" aria-hidden="true"><ArcadeIcon name="book-open" size={26} /></span><div className="mode-card-text"><div className="mode-title-row"><h2>Luyện tập tự do</h2><span className="mode-badge mode-badge-bank">Không tính giờ</span></div><p>Chọn chủ đề · Gợi ý · Xem lời giải</p></div></div><span className="mode-cta mode-cta-bank">Bắt đầu →</span>
        </button>}
        <button type="button" className="mode-card mode-card-bank" onClick={onOpenBankManager}>
          <div className="mode-card-left">
            <span className="mode-icon mode-icon-bank" aria-hidden="true">
              <ArcadeIcon name="bank-books" size={26} />
            </span>
            <div className="mode-card-text">
              <div className="mode-title-row">
                <h2>Quản lý câu hỏi</h2>
                <span className="mode-badge mode-badge-bank">{bankBadgeText}</span>
              </div>
              <p>Nhập và kiểm tra Excel / CSV / JSON</p>
            </div>
          </div>
          <span className="mode-cta mode-cta-bank">Quản lý câu hỏi →</span>
        </button>
      </section>

      <footer className="home-footer">
        <span className="home-footer-left">
          <ArcadeIcon name="volume-on" size={14} className="arcade-icon-inline" />
          <span className="home-footer-note">Bấm để bật âm thanh · Chơi offline trên thiết bị</span>
          <span className="home-footer-links" aria-label="Lối tắt mã nguồn và bản offline">
            <button type="button" className="home-footer-link home-footer-guide" onClick={() => setGuideOpen(true)}>
              <ArcadeIcon name="book-open" size={12} className="arcade-icon-inline" />
              <span>Hướng dẫn</span>
            </button>
            <span className="home-footer-sep" aria-hidden="true">·</span>
            <a className="home-footer-link" href={OSS_REPO_URL} target="_blank" rel="noopener noreferrer">Kho mã nguồn</a>
            <span className="home-footer-sep" aria-hidden="true">·</span>
            <a className="home-footer-link" href={OSS_OFFLINE_DOWNLOAD_URL} target="_blank" rel="noopener noreferrer">Gói offline</a>
            <span className="home-footer-sep" aria-hidden="true">·</span>
            <a className="home-footer-link" href={OSS_SOURCE_ZIP_URL} target="_blank" rel="noopener noreferrer">Gói mã nguồn</a>
            <span className="home-footer-sep" aria-hidden="true">·</span>
            <button type="button" className="home-footer-license" onClick={() => setOssModalOpen(true)}>
              {APP_LICENSE_LABEL}
            </button>
          </span>
        </span>
        <span className="home-footer-right">
          P1: A/S/D/F + W Tuyệt chiêu ｜ P2: J/K/L/; + I Tuyệt chiêu ｜ Esc Tạm dừng ｜{' '}
          <strong className="home-version" aria-label="Phiên bản">v{__APP_VERSION__} · {__GIT_SHA__} · &copy; lhong</strong>
        </span>
      </footer>

      {ossModalOpen && (
        <OpenSourceModal open={ossModalOpen} onClose={() => setOssModalOpen(false)} />
      )}

      {guideOpen && (
        <Suspense fallback={null}>
          <UserGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
        </Suspense>
      )}
    </main>
  )
}
