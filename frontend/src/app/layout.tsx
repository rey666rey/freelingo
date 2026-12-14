import { Suspense } from 'react'
import type { Metadata } from 'next'
import './globals.css'
import '../linger/design.css'
import '../linger/theme.css'
import '../linger/growth.css'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages } from 'next-intl/server'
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
