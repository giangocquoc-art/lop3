// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
export const STEP_MS = 10
export const MAX_FRAME_GAP_MS = 250
export const ULT_URGENT_PULSE_MS = 300

export const RULES = {
  maxHp: 1000,
  roundMs: 90_000,
  questionMs: null,
  mistakeHeal: 65,
  baseDamage: 70,
  tripleBonus: 45,
  comboPercent: [100, 110, 125],
  shieldMitigation: 70,
  shieldCombo: 4,
  chargeMax: 4,
  ultDamage: 190,
  minDamageTenths: 5,
  maxDamageTenths: 20,
} as const

export const HP_OPTIONS = [600, 800, 1000, 1500] as const
export const ROUND_MS_OPTIONS = [60_000, 90_000, 120_000, null] as const
export const QUESTION_MS_OPTIONS = [null, 15_000, 20_000] as const
export const MISTAKE_HEAL_OPTIONS = [0, 50, 65, 80, 100] as const

// v1.13.0 PVE human-like AI presets.
// thinkBaseMs/thinkJitterMs define the raw reading-time band before complexity,
// mood and player-pace modulation; the opponent module always re-clamps the
// final per-question think time to the human floor (>= 1350ms) and every ult
// warning to the fairness floor (>= 450ms).
export const AI_PRESETS = {
  easy: {
    label: 'Dễ · Chậm rãi',
    shortLabel: 'Dễ',
    tagline: 'Máy suy nghĩ lâu hơn để em có thời gian trả lời',
    thinkBaseMs: 5200,
    thinkJitterMs: 1100,
    accuracy: 0.68,
    ultMinMs: 1400,
    ultMaxMs: 2200,
    ultUrgentMinMs: 1100,
    ultUrgentMaxMs: 1600,
    ultHoldMaxMs: 0,
  },
  normal: {
    label: 'Vừa · Cân bằng',
    shortLabel: 'Vừa',
    tagline: 'Máy trả lời với tốc độ vừa phải',
    thinkBaseMs: 3150,
    thinkJitterMs: 800,
    accuracy: 0.8,
    ultMinMs: 750,
    ultMaxMs: 1300,
    ultUrgentMinMs: 600,
    ultUrgentMaxMs: 850,
    ultHoldMaxMs: 1800,
  },
  hard: {
    label: 'Khó · Nhanh hơn',
    shortLabel: 'Khó',
    tagline: 'Máy trả lời nhanh và chính xác hơn',
    thinkBaseMs: 2000,
    thinkJitterMs: 450,
    accuracy: 0.89,
    ultMinMs: 500,
    ultMaxMs: 750,
    ultUrgentMinMs: 450,
    ultUrgentMaxMs: 620,
    ultHoldMaxMs: 3200,
  },
} as const

export type AiDifficulty = keyof typeof AI_PRESETS
export type AiPreset = typeof AI_PRESETS[AiDifficulty]

// Per-character lightweight personality weights. The amplitude is deliberately
// kept inside +/- 8-10% so no fighter breaks the difficulty calibration.
export const AI_CHARACTER_PROFILES = {
  gale: { speedFactor: 0.92, accuracyDelta: -0.02, ultFactor: 0.95 },
  spark: { speedFactor: 0.92, accuracyDelta: -0.02, ultFactor: 0.95 },
  aegis: { speedFactor: 1.06, accuracyDelta: 0.03, ultFactor: 1.05 },
  astra: { speedFactor: 1.06, accuracyDelta: 0.03, ultFactor: 1.05 },
  ignis: { speedFactor: 0.97, accuracyDelta: 0, ultFactor: 0.9 },
  'go-kien': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'coc': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'tho-con': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'trung-trac': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'trung-nhi': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'trai-dat': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'na': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'co-li-a': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'dieu': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'meo-anh': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'meo-em': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'chau-chau': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'giun-dat': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'bac-kien': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'chi': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'son': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'thang': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'hai': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'duong': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'an': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'minh': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'bang': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'thu': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'va-li-a': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'ong-dung': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'ba-dung': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'ong-duong': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'bac-si': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'bac-ho': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'nhim': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'de-than': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'nam': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'huy-go': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'cu-gia': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'troi': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'bac-nhan': { speedFactor: 1, accuracyDelta: 0, ultFactor: 1 },
  'zero-x': { speedFactor: 0.97, accuracyDelta: 0, ultFactor: 0.9 },
} as const satisfies Readonly<Record<'astra' | 'gale' | 'ignis' | 'aegis' | 'zero-x' | 'spark' | 'go-kien' | 'coc' | 'tho-con' | 'trung-trac' | 'trung-nhi' | 'trai-dat' | 'na' | 'co-li-a' | 'dieu' | 'meo-anh' | 'meo-em' | 'chau-chau' | 'giun-dat' | 'bac-kien' | 'chi' | 'son' | 'thang' | 'hai' | 'duong' | 'an' | 'minh' | 'bang' | 'thu' | 'va-li-a' | 'ong-dung' | 'ba-dung' | 'ong-duong' | 'bac-si' | 'bac-ho' | 'nhim' | 'de-than' | 'nam' | 'huy-go' | 'cu-gia' | 'troi' | 'bac-nhan',
  Readonly<{ speedFactor: number; accuracyDelta: number; ultFactor: number }>>>

export type AiCharacterProfile = typeof AI_CHARACTER_PROFILES[keyof typeof AI_CHARACTER_PROFILES]

export const DEFAULT_TUNING = {
  introMs: 2850,
  finishMs: 1200,
  roundOverMs: 1800,
  mvpSplashMs: 1900,
  mvpSplashSkipMs: 500,
  resultGuardMs: 1000,
  ultMs: 850,
  ultWindowMs: 5000,
  ultUrgentMs: 1500,
  correctMs: 150,
  wrongRevealMs: 500,
  stunBaseMs: 1500,
  stunStepMs: 500,
  stunMaxMs: 3000,
  windupMs: 40,
  poseHoldMs: 260,
  recoveryMs: 170,
  hitstopNormalMs: 55,
  hitstopTripleMs: 90,
  hitstopUltMs: 140,
  flashMs: 85,
  shakeMs: 230,
  shakeNormal: 4,
  shakeTriple: 8,
  shakeUlt: 15,
  cameraZoom: 1.15,
  lungeRatio: 0.15,
  squashX: 1.1,
  squashY: 0.87,
  breathAmount: 0.013,
  breathMs: 2400,
  afterimageAlpha: 0.32,
  healthTrailMs: 450,
  urgentSeconds: 15,
  urgentHpRatio: 0.25,
  tickSeconds: 10,
  bgmBpm: 116,
  urgentBgmBpm: 153,
  duckMs: 800,
}

export type Tuning = Readonly<typeof DEFAULT_TUNING>
export type TuningKey = keyof Tuning

type Control = readonly [key: TuningKey, label: string, min: number, max: number, step: number]
export const TUNING_CONTROLS = [
  ['introMs', 'Mở màn (ms)', 0, 4000, 10],
  ['mvpSplashMs', 'Thời gian vinh danh người thắng (ms)', 0, 3500, 10],
  ['correctMs', 'Đổi câu khi đúng (ms)', 10, 600, 10],
  ['wrongRevealMs', 'Hiện đáp án đúng (ms)', 0, 1400, 10],
  ['stunBaseMs', 'Choáng lần đầu (ms)', 150, 3000, 10],
  ['stunStepMs', 'Tăng khi sai liên tiếp (ms)', 0, 1000, 10],
  ['stunMaxMs', 'Giới hạn choáng (ms)', 150, 5000, 10],
  ['ultMs', 'Dừng giờ khi tung chiêu (ms)', 200, 2000, 10],
  ['ultWindowMs', 'Thời gian tung chiêu ms', 0, 10000, 100],
  ['ultUrgentMs', 'Cảnh báo tuyệt chiêu (ms)', 0, 5000, 100],
  ['windupMs', 'Chuẩn bị ra đòn (ms)', 0, 160, 5],
  ['poseHoldMs', 'Giữ tư thế (ms)', 60, 700, 10],
  ['hitstopNormalMs', 'Dừng hình đòn thường (ms)', 0, 250, 1],
  ['hitstopTripleMs', 'Dừng hình đòn mạnh (ms)', 0, 250, 1],
  ['hitstopUltMs', 'Dừng hình tuyệt chiêu (ms)', 0, 300, 1],
  ['shakeNormal', 'Rung đòn thường', 0, 22, 1],
  ['shakeTriple', 'Rung đòn mạnh', 0, 24, 1],
  ['shakeUlt', 'Rung tuyệt chiêu', 0, 28, 1],
  ['cameraZoom', 'Zoom tuyệt chiêu', 1, 1.35, 0.01],
  ['urgentSeconds', 'Tăng nhịp nhạc khi còn ≤ giây', 0, 30, 1],
  ['urgentHpRatio', 'Tăng nhịp nhạc khi tỷ lệ máu ≤', 0.05, 0.5, 0.01],
] as const satisfies readonly Control[]

export const STAGE = {
  width: 1280,
  height: 280,
  leftX: 0.243,
  rightX: 0.752,
  groundY: 0.898,
  bodyHeight: 219,
  afterimages: 3,
  particleBudget: 128,
  trailSpacing: 18,
  impactMs: 70,
  damageLabelMs: 570,
  vfxNormalMs: 390,
  vfxUltMs: 580,
  maxDpr: 1.5,
  maxRenderWidth: 1920,
  maxRenderHeight: 720,
  motionReduction: 0.18,
} as const

export function ticks(ms: number) {
  return Math.ceil(ms / STEP_MS)
}

export function validateTuning(current: Tuning, changes: Partial<Tuning>): Tuning {
  const next = { ...current }
  for (const [key, , min, max, step] of TUNING_CONTROLS) {
    const value = changes[key]
    if (typeof value === 'number' && Number.isFinite(value)) {
      const bounded = Math.max(min, Math.min(max, value))
      next[key] = Number((Math.round(bounded / step) * step).toFixed(2))
    }
  }
  return next
}

export function validDamageTenths(value: number, fallback = 10) {
  return Number.isFinite(value)
    ? Math.max(RULES.minDamageTenths, Math.min(RULES.maxDamageTenths, Math.round(value)))
    : fallback
}

export function ultimateDamage(damageTenths: number) {
  return Math.round(RULES.ultDamage * damageTenths / 10)
}
