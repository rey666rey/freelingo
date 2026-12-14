import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { rank } from '@/linger/rank'

export async function GET(req: Request) {
  const res = await fetch(
    `${process.env.BACKEND_URL || 'http://backend:8000'}/api/progress/summary`,
    {
      headers: { authorization: req.headers.get('authorization') || '' },
      cache: 'no-store',
    }
  )
  if (!res.ok) return new Response(null, { status: res.status })

  const level = rank((await res.json()).total_xp)
  const dir = process.env.MASCOT_DIR || path.resolve(process.cwd(), '../assets/MP4')
  const prefix = `${String(level).padStart(2, '0')}-`

  try {
    const entries = await readdir(dir)
    const file = entries.find((entry) => entry.startsWith(prefix) && entry.endsWith('.mp4'))
    if (!file) return new Response(null, { status: 404 })

    const data = await readFile(path.join(dir, file))
    return new Response(new Uint8Array(data), {
      headers: {
        'Content-Type': 'video/mp4',
        'Cache-Control': 'private, no-store',
      },
    })
  } catch {
    return new Response(null, { status: 404 })
  }
}
