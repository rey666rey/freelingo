import { redirect } from 'next/navigation'
import { FLASHCARDS_ENABLED } from '@/lib/features'

export default function FlashcardsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  if (!FLASHCARDS_ENABLED) redirect('/dashboard')
  return children
}
