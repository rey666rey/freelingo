import { useTranslations } from 'next-intl'

export default function AppLoading() {
  const t = useTranslations('common')

  return (
    <div className="waiting">
      <img width="125" src="/linger/cat1.svg" alt="" />
      <span>{t('loading')}</span>
    </div>
  )
}
