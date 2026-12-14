'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'

export default function TermsPage() {
  const t = useTranslations('legal.terms')
  const tCommon = useTranslations('common')
  const searchParams = useSearchParams()
  const from = searchParams.get('from')
  const isFromSettings = from === 'settings'
  const isFromRegister = from === 'register'
  const isFromLanding = from === 'landing'
  const backHref = isFromSettings ? '/settings' : isFromRegister ? '/register' : '/'
  const backLabel = isFromSettings
    ? t('linkBackSettings')
    : isFromRegister
      ? t('linkBack')
      : tCommon('back')
  const privacyHref = isFromSettings
    ? '/privacy?from=settings'
    : isFromRegister
      ? '/privacy?from=register'
      : isFromLanding
        ? '/privacy?from=landing'
        : '/privacy'
  const s2Items = [t('s2i1'), t('s2i2'), t('s2i3'), t('s2i4')]

  const headingStyle = {
    fontSize: '18px',
    fontWeight: 700,
    textAlign: 'left' as const,
    margin: '24px 0 8px',
    lineHeight: 1.3,
  }
  const bodyStyle = { fontSize: '15px', lineHeight: 1.6, margin: '8px 0' }

  return (
    <div>
      <h1 style={{ fontSize: '28px', marginBottom: '6px' }}>{t('pageTitle')}</h1>
      <p style={{ fontSize: '14px', opacity: 0.75, marginBottom: '20px' }}>{t('updated')}</p>

      <section>
        <h2 style={headingStyle}>{t('s1Title')}</h2>
        <p style={bodyStyle}>{t('s1Body')}</p>
      </section>

      <section>
        <h2 style={headingStyle}>{t('s2Title')}</h2>
        <p style={bodyStyle}>{t('s2Intro')}</p>
        <ul style={{ paddingLeft: '18px', margin: '8px 0' }}>
          {s2Items.map((item) => (
            <li key={item} style={bodyStyle}>
              {item}
            </li>
          ))}
        </ul>
      </section>

      {[
        { title: t('s3Title'), body: t('s3Body') },
        { title: t('s4Title'), body: t('s4Body') },
        { title: t('s5Title'), body: t('s5Body') },
        { title: t('s6Title'), body: t('s6Body') },
        { title: t('s7Title'), body: t('s7Body') },
        { title: t('s8Title'), body: t('s8Body') },
        { title: t('s9Title'), body: t('s9Body') },
        { title: t('s10Title'), body: t('s10Body') },
        { title: t('s11Title'), body: t('s11Body') },
      ].map((section) => (
        <section key={section.title}>
          <h2 style={headingStyle}>{section.title}</h2>
          <p style={bodyStyle}>{section.body}</p>
        </section>
      ))}

      <p style={{ ...bodyStyle, opacity: 0.75, marginTop: '20px' }}>{t('linkContact')}</p>

      <div
        style={{
          display: 'flex',
          gap: '20px',
          borderTop: '2px solid #f2d9d3',
          paddingTop: '18px',
          marginTop: '24px',
          fontSize: '15px',
          fontWeight: 600,
        }}
      >
        <Link href={privacyHref}>{t('linkPrivacy')}</Link>
        <Link href={backHref}>{backLabel}</Link>
      </div>
    </div>
  )
}
