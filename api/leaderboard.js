import { get, put, BlobPreconditionFailedError } from '@vercel/blob'

const path = process.env.VERCEL_ENV === 'production' ? 'lop3/leaderboard-v1.json' : 'preview/leaderboard-v1.json'

async function readBoard() {
  const file = await get(path, { access: 'private', useCache: false })
  return file ? { rows: await new Response(file.stream).json(), etag: file.blob.etag } : { rows: [], etag: null }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    if (req.method === 'GET') return res.json((await readBoard()).rows)
    if (req.method !== 'POST') return res.status(405).end()
    if (!req.headers['content-type']?.startsWith('application/json')) return res.status(415).end()
    const { name, score } = req.body ?? {}
    const nickname = typeof name === 'string' ? name.normalize('NFC').trim().replace(/ +/g, ' ') : ''
    if (!/^[\p{L}\p{M}\p{N} _-]{1,24}$/u.test(nickname) || !Number.isInteger(score) || score < 0 || score > 1500) {
      return res.status(400).json({ message: 'Dùng tên gọi từ 1 đến 24 chữ cái hoặc chữ số.' })
    }
    for (let attempt = 0; attempt < 6; attempt++) {
      const { rows, etag } = await readBoard()
      const sameName = row => row.name.toLocaleLowerCase('vi') === nickname.toLocaleLowerCase('vi')
      if (rows.some(row => sameName(row) && row.score >= score)) return res.json(rows)
      const ranked = [...rows.filter(row => !sameName(row)), { name: nickname, score }]
        .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'vi')).slice(0, 100)
      try {
        await put(path, JSON.stringify(ranked), {
          access: 'private', contentType: 'application/json', addRandomSuffix: false,
          ...(etag ? { ifMatch: etag, allowOverwrite: true } : { allowOverwrite: false }),
        })
        return res.json(ranked)
      } catch (error) {
        if (!(error instanceof BlobPreconditionFailedError) && !(!etag && /already exists/i.test(error.message))) throw error
      }
    }
    return res.status(409).json({ message: 'Nhiều bạn đang lưu điểm. Em thử lại nhé.' })
  } catch {
    return res.status(503).json({ message: 'Chưa kết nối được bảng điểm. Em thử lại nhé.' })
  }
}
