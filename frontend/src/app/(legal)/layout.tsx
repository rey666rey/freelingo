import type { ReactNode } from 'react'
import Link from 'next/link'

export default function LegalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="welcome sky">
      <div className="wrap" style={{ paddingBottom: '64px' }}>
        <header>
          <Link href="/">
            <img src="/linger/logo.png" alt="Linger" />
          </Link>
          <Link href="/">← На главную</Link>
        </header>
        <div className="sheet" style={{ maxWidth: '720px', margin: '12px auto 0' }}>
          {children}
        </div>
      </div>
      <img className="clouds" src="/linger/clouds.svg" alt="" />
    </div>
  )
}
