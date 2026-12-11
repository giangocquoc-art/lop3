import {expect,test} from 'vitest'
import {MIXED} from '../src/data/builtinBanks'
import {BOSSES,CHARGE_MAX,PLAYER_MAX_HP,bossReducer,bossPattern,createBoss} from '../src/engine/bossEngine'
import type {BossState} from '../src/engine/bossEngine'
import type {Choice} from '../src/engine/battleTypes'
const correct=(s:BossState)=>bossReducer(s,{type:'answer',token:s.current.token,choice:s.current.correctIndex})
const wrong=(s:BossState)=>bossReducer(s,{type:'answer',token:s.current.token,choice:((s.current.correctIndex+1)%4) as Choice})
const next=(s:BossState)=>bossReducer(s,{type:'next',token:s.current.token})
const ult=(s:BossState)=>bossReducer(s,{type:'ultimate',token:s.current.token})
const init=()=>createBoss('zero','aegis',MIXED.questions,23)
test('wrong answer logs feedback; no duplicate answers or stale next',()=>{
 const s=init(), w=wrong(s)
 expect(w.hp).toBeLessThan(s.hp);expect(w.wrong).toHaveLength(1)
 expect(wrong(w)).toBe(w);expect(next(s)).toBe(s)
 const n=next(w);expect(n.turn).toBe(2)
 expect(bossReducer(n,{type:'answer',token:s.current.token,choice:0})).toBe(n)
})
test('three correct build shield; shield absorbs wrong, charge persists',()=>{
 let s=init()
 for(let i=0;i<3;i++)s=next(correct(s))
 expect(s.shield).toBe(true);expect(s.combo).toBe(3)
 const w=wrong(s);expect(w.hp).toBe(PLAYER_MAX_HP);expect(w.shield).toBe(false);expect(w.combo).toBe(0);expect(w.charge).toBe(3)
})
test('ultimate is earned, requires answered turn and spends energy once',()=>{
 let s=init();expect(ult(s)).toBe(s)
 for(let i=0;i<3;i++)s=next(correct(s))
 s=correct(s);expect(s.charge).toBe(CHARGE_MAX)
 const fired=ult(s);expect(fired.bossHp).toBeLessThan(s.bossHp);expect(fired.charge).toBe(0);expect(fired.ults).toBe(1);expect(ult(fired)).toBe(fired)
})
test('boss attacks are telegraphed and correct counters',()=>{
 let s=init()
 s=next(correct(s));s=next(correct(s))
 expect(bossPattern(s)).toBe('charge')
 const c=correct(s);expect(c.hp).toBe(s.hp);expect(s.bossHp-c.bossHp).toBeGreaterThan(50)
})
test.each(BOSSES)('all correct can defeat $name with untimed answers',b=>{
 let s=createBoss(b.id,'astra',MIXED.questions,11)
 for(let i=0;i<b.turns&&s.status==='playing';i++){
  s=correct(s);if(s.charge===CHARGE_MAX)s=ult(s);s=next(s)
 }
 expect(s.status).toBe('won');expect(s.bossHp).toBe(0);expect(s.hp).toBe(PLAYER_MAX_HP);expect(correct(s)).toBe(s)
})
test('all wrong terminates without negative HP and no further mutations',()=>{
 let s=init()
 for(let i=0;i<32&&s.status==='playing';i++)s=next(wrong(s))
 expect(s.status).toBe('lost');expect(s.hp).toBe(0);expect(next(s)).toBe(s)
})
test('last turn still allows earned skill; next ends a non-winning match',()=>{
 let s=init();s={...s,turn:BOSSES[2].turns,charge:CHARGE_MAX,selected:0}
 expect(ult(s).ults).toBe(1);expect(next(s).status).toBe('lost')
})
