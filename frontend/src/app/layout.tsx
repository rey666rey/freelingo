import { Suspense } from 'react'
import type { Metadata, Viewport } from 'next'
import './globals.css'
import '../linger/design.css'
import '../linger/theme.css'
import '../linger/growth.css'
import '../linger/landing.css'
import '../linger/mobile.css'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages } from 'next-intl/server'
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}
export const metadata: Metadata = {
  title: 'Linger · Empower A1 Starter',
  description:
    'Британский английский с Тигрокотом. Уроки Empower A1 Starter, видео, диалоги и практика слов.',
  icons: { icon: '/linger/cat1.svg', apple: '/linger/cat1.svg' },
}
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ru" data-theme="light">
      <body>
        <NextIntlClientProvider locale="ru" messages={await getMessages()}>
          <Suspense fallback={null}>{children}</Suspense>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
