import { ArcadeIcon } from './ui/ArcadeIcon'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { CHARACTERS, spriteUrl } from '../data/characters'
import { CHARACTER_IDS, type CharacterId } from '../engine/battleTypes'

type Row = { name: string; score: number }
type Panel = 'board' | 'people'

async function boardRequest(entry?: Row): Promise<Row[]> {
  const response = await fetch('/api/leaderboard', entry ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(entry),
  } : { cache: 'no-store' })
  if (!response.headers.get('content-type')?.includes('application/json')) throw Error('Cần kết nối với trang trò chơi để xem bảng điểm chung.')
  const data = await response.json()
  if (!response.ok) throw Error(data.message || 'Chưa tải được bảng điểm.')
  return data
}

function Ranking({ rows }: { rows: Row[] }) {
  return rows.length ? <ol className="class-ranking">{rows.map((row, i) =>
    <li key={row.name}><span>{i > 0 && row.score === rows[i - 1].score ? '=' : i + 1}</span>
      <strong>{row.name}</strong><b>{row.score} điểm</b></li>)}</ol>
    : <p>Chưa có điểm. Em có thể ghi tên sau khi chơi xong một trận.</p>
}

function PublicBoard() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    setError('')
    boardRequest().then(data => { if (active) setRows(data) }).catch(err => { if (active) setError(err.message) })
    return () => { active = false }
  }, [attempt])
  return <><p>100 biệt danh có điểm cao nhất. Mỗi biệt danh giữ kỉ lục của mình.</p>
    {error ? <p role="status">{error} <button onClick={() => setAttempt(n => n + 1)}>Thử lại</button></p>
      : rows ? <Ranking rows={rows} /> : <p role="status">Đang tải điểm…</p>}</>
}

const localIds: readonly CharacterId[] = ['astra', 'gale', 'ignis', 'aegis']
const years = { astra: '1828–1882', gale: '1872–1926', ignis: '1876–1947', aegis: '1912–2011' }

function CharacterReader() {
  const [id, select] = useState<CharacterId>('astra')
  const person = CHARACTERS[id]
  const local = localIds.includes(id)
  const options = (ids: readonly CharacterId[]) => ids.map(key => <option key={key} value={key}>{CHARACTERS[key].name}</option>)
  return <><label>Em muốn tìm hiểu ai?
    <select value={id} onChange={e => select(e.target.value as CharacterId)}>
      <optgroup label="Giáo dục địa phương · Đà Nẵng">{options(localIds)}</optgroup>
      <optgroup label="Tiếng Việt 3 · Kết nối tri thức">{options(CHARACTER_IDS.filter(key => !localIds.includes(key)))}</optgroup>
    </select></label>
    <article className="class-person"><img src={spriteUrl(id)} alt={person.name} />
      <div><small>{local ? 'Giáo dục địa phương · Chủ đề 1' : person.title}</small>
        <h3>{person.name}</h3>{local && <b>{years[id as keyof typeof years]}</b>}<p>{person.fact}</p>
      </div></article></>
}

export function ClassroomLinks() {
  const [panel, setPanel] = useState<Panel | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (panel) dialog.current?.showModal() }, [panel])
  return <><div className="class-links">
    <button onClick={() => setPanel('board')}><ArcadeIcon name="trophy" size={18} />Bảng xếp hạng</button>
    <button onClick={() => setPanel('people')}><ArcadeIcon name="book-open" size={18} />Góc nhân vật</button>
  </div>
  {panel && <dialog ref={dialog} className="class-dialog" onClose={() => setPanel(null)} aria-labelledby="class-title">
    <header><h2 id="class-title">{panel === 'board' ? 'Bảng xếp hạng' : 'Góc nhân vật'}</h2>
      <button aria-label="Đóng" onClick={() => dialog.current?.close()}>Đóng</button></header>
    {panel === 'board' ? <PublicBoard /> : <CharacterReader />}
  </dialog>}</>
}

function ScoreForm({ label, score, saved }: { label: string; score: number; saved: (rows: Row[]) => void }) {
  const [name, setName] = useState('')
  const [state, setState] = useState<'ready' | 'saving' | 'done'>('ready')
  const [error, setError] = useState('')
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (state !== 'ready') return
    setState('saving')
    setError('')
    try {
      saved(await boardRequest({ name: name.trim(), score }))
      setState('done')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Chưa lưu được điểm.')
      setState('ready')
    }
  }
  return <form onSubmit={submit} className="class-score-form">
    <label>{label} · {score} điểm<input value={name} onChange={e => setName(e.target.value)} required maxLength={24}
      disabled={state !== 'ready'} placeholder="Nhập biệt danh" autoComplete="off" /></label>
    <button disabled={!name.trim() || state !== 'ready'}>{state === 'done' ? 'Đã gửi điểm' : state === 'saving' ? 'Đang gửi…' : 'Lưu điểm'}</button>
    {error && <small role="alert">{error}</small>}
  </form>
}

export function SaveScores({ scores }: { scores: number[] }) {
  const [board, setBoard] = useState<Row[] | null>(null)
  return <section className="class-score-card"><h2>Ghi tên thi đua</h2>
    <p>Biệt danh sẽ hiện trên bảng xếp hạng chung. Nếu trùng tên, em thêm số để giữ kỉ lục riêng.</p>
    {scores.map((score, i) => <ScoreForm key={i} score={score} label={scores.length === 1 ? 'Em' : 'Bạn ' + (i + 1)} saved={setBoard} />)}
    {board && <details><summary>Xem bảng xếp hạng</summary><Ranking rows={board} /></details>}
  </section>
}
