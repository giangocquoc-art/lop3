// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import { STAGE } from '../config/tuning'
import { CHARACTERS } from '../data/characters'
import type { CharacterId, ProgressKind } from '../engine/battleTypes'

type Draw = {
  x: number
  y: number
  from: number
  floor: number
  age: number
  strength: number
  alpha: number
  color: string
  accent: string
}

function star(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number,
  points = 4,
  angle = 0,
) {
  if (alpha <= 0 || radius <= 0) return
  ctx.beginPath()
  const total = points * 2
  const step = Math.PI / points
  for (let i = 0; i < total; i++) {
    const a = angle + i * step
    const r = i % 2 ? radius * 0.29 : radius
    const px = x + Math.cos(a) * r
    const py = y + Math.sin(a) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.globalAlpha = alpha
  ctx.fillStyle = color
  ctx.fill()
}

function strokePolyline(
  ctx: CanvasRenderingContext2D,
  coords: readonly number[],
  color: string,
  alpha: number,
  width: number,
) {
  if (alpha <= 0 || width <= 0 || coords.length < 4) return
  ctx.beginPath()
  ctx.moveTo(coords[0]!, coords[1]!)
  for (let i = 2; i < coords.length; i += 2) {
    ctx.lineTo(coords[i]!, coords[i + 1]!)
  }
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke()
}

function strokeSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  alpha: number,
  width: number,
) {
  if (alpha <= 0 || width <= 0) return
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.stroke()
}

function hexagon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number,
  width: number,
) {
  if (alpha <= 0 || radius <= 0 || width <= 0) return
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3
    const px = x + radius * Math.cos(angle)
    const py = y + radius * Math.sin(angle)
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineJoin = 'miter'
  ctx.stroke()
}

type Motif = (ctx: CanvasRenderingContext2D, v: Draw, ult: boolean) => void

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, height: number, ink: string, alpha: number) {
  ctx.beginPath()
  ctx.ellipse(x, y, r, height, 0, 0, Math.PI * 2)
  ctx.globalAlpha = alpha
  ctx.strokeStyle = ink
  ctx.lineWidth = 3
  ctx.stroke()
}

const banner: Motif = (ctx, v, ult) => {
  const direction = Math.sign(v.x - v.from) || 1
  const width = (ult ? 100 : 62) * direction
  const tip = v.y - 58 * v.age
  strokeSegment(ctx, v.x, tip - 20, v.x, tip + 65, v.accent, v.alpha, 4)
  ctx.beginPath()
  ctx.moveTo(v.x, tip - 20)
  ctx.quadraticCurveTo(v.x - width * .5, tip - 36, v.x - width, tip - 9)
  ctx.lineTo(v.x - width * .72, tip + 1)
  ctx.lineTo(v.x - width, tip + 19)
  ctx.quadraticCurveTo(v.x - width * .45, tip + 3, v.x, tip + 18)
  ctx.closePath()
  ctx.fillStyle = v.color
  ctx.globalAlpha = v.alpha
  ctx.fill()
}

const shield: Motif = (ctx, v, ult) => {
  const r = (24 + 38 * v.age) * v.strength
  ring(ctx, v.x, v.y, r, r, v.color, v.alpha)
  ring(ctx, v.x, v.y, r * .78, r * .78, v.accent, v.alpha)
  star(ctx, v.x, v.y, r * .61, v.accent, v.alpha, ult ? 12 : 8, v.age * .6)
}

const drum: Motif = (ctx, v, ult) => {
  const beats = ult ? 4 : 2
  for (let i = 0; i < beats; i++) {
    const phase = (v.age + i / beats) % 1
    const r = 13 + phase * 92 * v.strength
    ring(ctx, v.x, v.y, r, r * .64, i % 2 ? v.color : v.accent, v.alpha * (1 - phase))
  }
}

const tide: Motif = (ctx, v, ult) => {
  const distance = v.x - v.from
  for (let j = 0; j < (ult ? 4 : 2); j++) {
    const wave: number[] = []
    for (let step = 0; step <= 32; step++) {
      const t = step / 32
      wave.push(v.from + distance * t, v.y + j * 9 + Math.sin(t * 12 - v.age * 9 + j * .5) * 17 * v.strength)
    }
    strokePolyline(ctx, wave, j % 2 ? v.accent : v.color, v.alpha, 5 - j)
  }
}

const inkBrush: Motif = (ctx, v, ult) => {
  const dir = Math.sign(v.x - v.from) || 1
  for (let i = 0; i < (ult ? 3 : 1); i++) {
    const y = v.y + i * 16
    ctx.beginPath()
    ctx.moveTo(v.x - dir * 120, y + 13)
    ctx.quadraticCurveTo(v.x - dir * 50, y - 44, v.x + dir * 34, y - v.age * 30)
    ctx.quadraticCurveTo(v.x - dir * 48, y - 22, v.x - dir * 120, y + 13)
    ctx.fillStyle = i % 2 ? v.accent : v.color
    ctx.globalAlpha = v.alpha
    ctx.fill()
  }
}

const openBook: Motif = (ctx, v, ult) => {
  const spread = (22 + 24 * v.age) * v.strength
  for (const side of [-1, 1]) {
    const edge = v.x + side * spread
    strokePolyline(ctx, [v.x, v.y + 15, edge, v.y + 4, edge, v.y - 40, v.x, v.y - 25, v.x, v.y + 15],
      v.color, v.alpha, 4)
    for (let i = 0; i < (ult ? 3 : 1); i++) {
      strokeSegment(ctx, v.x + side * 6, v.y - 15 + i * 7, edge - side * 6, v.y - 25 + i * 7, v.accent, v.alpha, 2)
    }
  }
}

const drawing: Record<CharacterId, Motif> = {
  'go-kien': drum,
  'coc': tide,
  'tho-con': openBook,
  'trung-trac': banner,
  'trung-nhi': shield,
  'trai-dat': shield,
  'na': openBook,
  'co-li-a': openBook,
  'dieu': openBook,
  'meo-anh': openBook,
  'meo-em': openBook,
  'chau-chau': openBook,
  'giun-dat': openBook,
  'bac-kien': openBook,
  'chi': openBook,
  'son': openBook,
  'thang': openBook,
  'hai': openBook,
  'duong': openBook,
  'an': openBook,
  'minh': openBook,
  'bang': openBook,
  'thu': openBook,
  'va-li-a': openBook,
  'ong-dung': openBook,
  'ba-dung': openBook,
  'ong-duong': openBook,
  'bac-si': openBook,
  'bac-ho': tide,
  'nhim': openBook,
  'de-than': drum,
  'nam': openBook,
  'huy-go': inkBrush,
  'cu-gia': inkBrush,
  'troi': tide,
  'bac-nhan': openBook,
  astra: banner,
  gale: shield,
  ignis: drum,
  aegis: tide,
  'zero-x': inkBrush,
  spark: openBook,
}

const particleCount: Record<CharacterId, number> = {
  'go-kien': 14,
  'coc': 14,
  'tho-con': 14,
  'trung-trac': 14,
  'trung-nhi': 14,
  'trai-dat': 14,
  'na': 14,
  'co-li-a': 14,
  'dieu': 14,
  'meo-anh': 14,
  'meo-em': 14,
  'chau-chau': 14,
  'giun-dat': 14,
  'bac-kien': 14,
  'chi': 14,
  'son': 14,
  'thang': 14,
  'hai': 14,
  'duong': 14,
  'an': 14,
  'minh': 14,
  'bang': 14,
  'thu': 14,
  'va-li-a': 14,
  'ong-dung': 14,
  'ba-dung': 14,
  'ong-duong': 14,
  'bac-si': 14,
  'bac-ho': 14,
  'nhim': 14,
  'de-than': 14,
  'nam': 14,
  'huy-go': 14,
  'cu-gia': 14,
  'troi': 14,
  'bac-nhan': 14,
  astra: 14,
  gale: 12,
  ignis: 24,
  aegis: 12,
  'zero-x': 16,
  spark: 19,
}

export interface Burst {
  id: CharacterId
  kind: ProgressKind | 'REFORGE'
  start: number
  shield: boolean
  from: number
  target: number
  seed: number
}

export function drawBursts(
  ctx: CanvasRenderingContext2D,
  bursts: readonly Burst[],
  time: number,
  width: number,
  floor: number,
  scale: number,
  reduced: boolean,
  particleBudget: number = STAGE.particleBudget,
) {
  if (bursts.length === 0 || scale <= 0) return
  ctx.save()
  ctx.scale(scale, scale)
  let budget = particleBudget
  const invScale = 1 / scale
  const y = floor * invScale - 106
  const floorScaled = floor * invScale
  const widthScaled = width * invScale

  for (let b = 0; b < bursts.length; b++) {
    const burst = bursts[b]!
    const ult = burst.kind === 'BOOST'
    const age = (time - burst.start) / (ult ? STAGE.vfxUltMs : STAGE.vfxNormalMs)
    if (age < 0 || age >= 1) continue
    const { color, accent } = CHARACTERS[burst.id]
    const x = burst.target * widthScaled
    const alpha = (1 - age) ** 1.7 * (reduced ? 0.62 : 1)
    if (burst.kind === 'REFORGE') {
      hexagon(ctx, x, y - age * 48, 40 + age * 52, '#38BDF8', alpha, 4)
      continue
    }
    const strength = ult ? 1.45 : burst.kind === 'STREAK' ? 1.24 : 1
    drawing[burst.id](
      ctx,
      { x, y, from: burst.from * widthScaled, floor: floorScaled, age, strength, alpha, color, accent },
      ult,
    )
    if (burst.shield) hexagon(ctx, x, y, 26 + age * 88, '#38BDF8', alpha, 5)
    const count = Math.min(budget, reduced ? 6 : particleCount[burst.id] * (ult ? 2 : 1))
    budget -= count
    for (let i = 0; i < count; i++) {
      const a = (i * 2.39996 + burst.seed) % (Math.PI * 2)
      const distance = (15 + (i % 7) * 17) * age * strength
      const dx = x + Math.cos(a) * distance
      const dy = y + Math.sin(a) * distance * 0.72 + age ** 2 * 25
      const ink = burst.shield && i % 3 === 0 ? '#38BDF8' : i % 2 ? accent : color
      if (burst.id === 'astra' || burst.id === 'spark') {
        star(ctx, dx, dy, 3 + (i % 5), ink, alpha, 4, a)
      } else if (burst.id === 'ignis') {
        ctx.beginPath()
        ctx.arc(dx, dy - age * 32, 2 + (i % 4), 0, Math.PI * 2)
        ctx.globalAlpha = alpha
        ctx.fillStyle = ink
        ctx.fill()
      } else {
        strokeSegment(ctx, dx, dy, dx + Math.cos(a) * (7 + (i % 6)), dy + Math.sin(a) * 10, ink, alpha, 2 + (i % 2))
      }
    }
  }
  ctx.restore()
}
