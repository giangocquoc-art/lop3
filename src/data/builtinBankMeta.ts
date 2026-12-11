// Copyright (c) 2026 lhong. CC BY-NC-SA 4.0.
import { LESSON_BANKS } from './lessonBanks'
import { LOCAL_LESSON_BANKS } from './localLessonBanks'
import type { Side } from '../engine/battleTypes'
export const BUILTIN_BANK_IDS=['grade3-mixed','grade3-hk1','grade3-hk2','grade3-math',...LESSON_BANKS.map(b=>b.id),...LOCAL_LESSON_BANKS.map(b=>b.id)] as const
export const DEFAULT_BANK_IDS:Readonly<Record<Side,string>>={P1:'tieng-viet-3-nhan-vat-bai-doc',P2:'tieng-viet-3-nhan-vat-bai-doc'}
export const BUILTIN_BANK_COUNT=BUILTIN_BANK_IDS.length
export const BUILTIN_QUESTION_TOTAL=1056+LESSON_BANKS.reduce((sum,b)=>sum+b.questions.length,0)+LOCAL_LESSON_BANKS.reduce((sum,b)=>sum+b.questions.length,0)
