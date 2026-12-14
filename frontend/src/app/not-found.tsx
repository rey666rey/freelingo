import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

export default async function NotFound() {
  const t = await getTranslations('notFound')

  return (
    <div className="welcome sky">
      <div className="wrap">
        <header>
          <Link href="/">
            <img src="/linger/logo.png" alt="Linger" />
          </Link>
          <Link href="/">← {t('home')}</Link>
        </header>
        <div className="sheet" style={{ textAlign: 'center' }}>
          <img
            src="/linger/cat1.svg"
            alt="Тигрокот"
            style={{ width: '110px', margin: '0 auto 14px' }}
          />
          <p style={{ fontWeight: 700, opacity: 0.7 }}>404</p>
          <h1>{t('title')}</h1>
          <p>{t('body')}</p>
          <Link href="/dashboard" className="btn primary">
            {t('dashboard')}
          </Link>
          <Link href="/" className="switch">
            {t('home')}
          </Link>
        </div>
      </div>
      <img className="clouds" src="/linger/clouds.svg" alt="" />
    </div>
  )
}
