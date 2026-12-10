import { expect, test } from 'vitest'
import { CHARACTERS } from '../src/data/characters'
import { CHARACTER_IDS } from '../src/engine/battleTypes'

test('all six historical figures have their own identity and signature move', () => {
  const fighters = CHARACTER_IDS.map(id => CHARACTERS[id])
  expect(fighters.map(fighter => fighter.name)).toEqual([
    'Trưng Trắc', 'Trưng Nhị', 'Quang Trung', 'Ngô Quyền', 'Nguyễn Trãi', 'Chu Văn An',
  ])
  expect(new Set(fighters.map(fighter => fighter.skill)).size).toBe(6)
})
