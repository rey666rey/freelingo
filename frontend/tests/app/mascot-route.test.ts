import { afterEach, describe, expect, it, vi } from 'vitest'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { GET } from '@/app/mascot/route'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('GET /mascot', () => {
  it('forwards unauthorized status from progress summary', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 401 }))
    )

    const res = await GET(new Request('http://localhost:3000/mascot'))
    expect(res.status).toBe(401)
  })

  it('streams matching mascot video for user XP level', async ({ onTestFinished }) => {
    const dir = await mkdtemp(join(tmpdir(), 'mascot-'))
    onTestFinished(() => rm(dir, { recursive: true, force: true }))
    vi.stubEnv('MASCOT_DIR', dir)
    await writeFile(join(dir, '01-first.mp4'), 'first')
    await writeFile(join(dir, '02-second.mp4'), 'second')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ total_xp: 120 }), { status: 200 })
      )
    )

    const res = await GET(
      new Request('http://localhost:3000/mascot', {
        headers: { authorization: 'Bearer test-token' },
      })
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('video/mp4')
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(await res.text()).toBe('second')
  })
})
