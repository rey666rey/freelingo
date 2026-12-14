import Auth from '@/linger/Auth'
export const dynamic = 'force-dynamic'
export default function Page() {
  const closed = process.env.ALLOW_REGISTRATION === 'false'
  return <Auth login={closed} closed={closed} />
}
