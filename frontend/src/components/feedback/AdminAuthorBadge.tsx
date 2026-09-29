export function AdminAuthorBadge({ role }: { role: string }) {
  if (role !== 'admin') return null

  return (
    <span className="border-fl-accent/40 text-fl-accent text-xs inline-flex border px-1.5 py-px font-sans leading-none font-bold rounded-md">
      ADMIN
    </span>
  )
}
