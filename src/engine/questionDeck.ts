// Copyright (c) 2026 lhong. Licensed under CC BY-NC-SA 4.0 (Non-Commercial, ShareAlike).
// SPDX-License-Identifier: CC-BY-NC-SA-4.0
import { CHOICES } from './battleTypes'
import type { Choice, DeckState, Options, Question, QuestionOccurrence, Side } from './battleTypes'

function random(state: number): [number, number] {
  let value = state + 0x6d2b79f5 | 0
  const next = value
  value = Math.imul(value ^ value >>> 15, value | 1)
  value ^= value + Math.imul(value ^ value >>> 7, value | 61)
  return [next, ((value ^ value >>> 14) >>> 0) / 4294967296]
}

function shuffled<T>(input: readonly T[], state: number): [T[], number] {
  const values = [...input]
  for (let i = values.length - 1; i > 0; i--) {
    const [next, unit] = random(state)
    const j = Math.floor(unit * (i + 1))
    ;[values[i], values[j]] = [values[j]!, values[i]!]
    state = next
  }
  return [values, state]
}

export function createDeck(seed: number, side: Side): DeckState {
  const salt = side === 'P1' ? 0x727fbb10 : 0x928fdca7
  return {
    orderRng: seed ^ salt,
    profileRng: seed ^ 0x61c88647,
    optionRng: seed ^ salt ^ 0x9e3779b9,
    cursor: 0,
    order: [],
    lastIndex: null,
    drawSeq: 0,
  }
}

export function drawQuestion(deck: DeckState, questions: readonly Question[], matchId: string, side: Side) {
  let { order, orderRng, cursor } = deck
  let profileRng = deck.profileRng
  if (cursor >= order.length) {
    const builtin = questions.every(q => /^grade3-(mixed|hk1|hk2|math)-\d+$/.test(q.id))
    let [cycle, next] = shuffled(questions.map((_, i) => i), orderRng)
    orderRng = next
    if (builtin && profileRng !== undefined) {
      // Shared difficulty/language sequence; each player gets independent question variants.
      const key = (q: Question) => (q.speechText ? 'en:' : 'vi:') + (q.difficulty ?? 'easy')
      const queues = new Map<string,number[]>()
      for(const i of cycle){const k=key(questions[i]!);const queue=queues.get(k)??[];queue.push(i);queues.set(k,queue)}
      const labels = questions.map(key)
      const [vi, vRng] = shuffled(labels.filter(k=>k.startsWith('vi:')),profileRng)
      const [en, eRng] = shuffled(labels.filter(k=>k.startsWith('en:')),vRng)
      profileRng=eRng
      const schedule:string[]=[]
      // Equal spacing: four Vietnamese questions plus one English for the 80/20 mixed bank.
      let e=0,v=0
      for(let i=0;i<labels.length;i++){
        const target=Math.floor((i+1)*en.length/labels.length)
        schedule.push(e<target?en[e++]!:vi[v++]!)
      }
      cycle=schedule.map(k=>queues.get(k)!.pop()!)
    }
    if (cycle.length > 1 && cycle[0] === deck.lastIndex) {
      const [swapRng, unit] = random(orderRng)
      const candidates = cycle.map((_,i)=>i).slice(1).filter(i=>!builtin || ((questions[cycle[i]!]!.difficulty??'easy')===(questions[cycle[0]!]!.difficulty??'easy') && Boolean(questions[cycle[i]!]!.speechText)===Boolean(questions[cycle[0]!]!.speechText)))
      const index = candidates.length ? candidates[Math.floor(unit*candidates.length)]! : 0
      ;[cycle[0], cycle[index]] = [cycle[index]!, cycle[0]!]
      orderRng = swapRng
    }
    order = cycle
    cursor = 0
  }
  const index = order[cursor]
  const question = index === undefined ? undefined : questions[index]
  if (!question) throw new Error('Cannot draw from an empty or inconsistent question deck')
  const [permutation, optionRng] = shuffled(CHOICES, deck.optionRng)
  const drawSeq = deck.drawSeq + 1
  const current: QuestionOccurrence = {
    question,
    token: matchId + '/' + side + '/' + drawSeq,
    shown: permutation.map((choice) => question.options[choice]) as unknown as Options,
    correctIndex: permutation.indexOf(question.answer) as Choice,
  }
  return {
    current,
    deck: { order, orderRng, profileRng, optionRng, cursor: cursor + 1, lastIndex: index!, drawSeq },
  }
}
