// Copyright (c) 2026 lhong. CC BY-NC-SA 4.0.
import type { Side } from '../engine/battleTypes'
export const BUILTIN_BANK_IDS=['grade3-mixed','grade3-hk1','grade3-hk2','grade3-math'] as const
export const DEFAULT_BANK_IDS:Readonly<Record<Side,string>>={P1:'grade3-mixed',P2:'grade3-mixed'}
export const BUILTIN_BANK_COUNT=4
export const BUILTIN_QUESTION_TOTAL=5200
