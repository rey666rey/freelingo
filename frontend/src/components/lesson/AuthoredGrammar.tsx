import { useImperativeHandle, useRef, useState, type Ref } from 'react'
import { BookOpen, X } from 'lucide-react'
import { TargetLanguageText } from '@/components/TargetLanguageText'

export interface GrammarRule {
  name: string
  text: string
  example: string
}

function isRule(value: unknown): value is GrammarRule {
  if (!value || typeof value !== 'object') return false
  const rule = value as Record<string, unknown>
  return [rule.name, rule.text, rule.example].every(
    (part) => typeof part === 'string' && part.trim().length > 0
  )
}

export function getAuthoredGrammar(value: unknown) {
  if (!value || typeof value !== 'object') return
  const { title, rules } = value as Record<string, unknown>
  if (
    typeof title !== 'string' ||
    !title.trim() ||
    !Array.isArray(rules) ||
    !rules.length ||
    !rules.every(isRule)
  ) {
    return
  }
  return { title, rules }
}


// Topic indices follow the authored A1 question order. Unknown lessons open the first topic.
const topics: Record<string, number[]> = {
  '1A': [2,0,1,0,2,1,2,1,2,3,3,3,3],
  '2A': [0,0,0,0,0,0,1,1,2,2,2,2,2,2,2,2],
  '3A': [0,1,1,2,2,2,2,4,1,2,2,1],
  '4A': [0,0,0,0,1,1,1,0,0,0,0,0,1],
  '5A': [0,0,0,0,3,3,3,0,0,0,0],
  '6A': [0,0,0,1,1,1,2,2,1,1,1],
  '8A': [0,0,0,0,0,1,1,1,1,1],
  '10A': [0,0,0,2,2,0,0,2,2],
  '12A': [0,0,0,0,1,1,0,0,1],
}

export type RulePanel = { reveal: (index: number, open?: boolean) => void }

export function AuthoredGrammar({
  title, rules, language, lessonTitle, count, start, ref,
}: {
  title: string
  rules: GrammarRule[]
  language: string
  lessonTitle: string
  count: number
  start: number
  ref: Ref<RulePanel>
}) {
  const order = topics[lessonTitle.match(/Empower Unit (\d+A)\b/)?.[1] ?? '']
  function topic(index: number) {
    return order?.length === count && rules[order[index]] ? order[index] : 0
  }
  const [active, setActive] = useState(() => topic(start))
  const dialog = useRef<HTMLDialogElement>(null)
  const rail = useRef<HTMLElement>(null)
  useImperativeHandle(ref, () => ({
    reveal(index, open) {
      setActive(topic(index))
      if (open && window.matchMedia('(max-width: 850px)').matches) {
        dialog.current?.showModal()
      }
      if (open) requestAnimationFrame(() => {
        const panel = dialog.current?.open ? dialog.current : rail.current
        panel?.querySelector('details[open]')?.scrollIntoView({ block: 'nearest' })
      })
    },
  }))
  function contents(mobile: boolean) {
    return (
      <div className="ruleBook" lang="ru">
        <header>
          <h2 title={title}><BookOpen size={23} />Правила</h2>
          {mobile && <button type="button" aria-label="Закрыть правила" onClick={() => dialog.current?.close()}><X size={20} /></button>}
        </header>
        {rules.map((rule, i) => (
          <details key={rule.name} open={active === i}>
            <summary onClick={event => {
              event.preventDefault()
              setActive(active === i ? -1 : i)
            }}>{rule.name}</summary>
            <p>{rule.text}</p>
            <TargetLanguageText as="p" languageCode={language} className="example">
              {rule.example}
            </TargetLanguageText>
          </details>
        ))}
      </div>
    )
  }
  return (
    <>
      <aside className="ruleRail" ref={rail} aria-label={title}>{contents(false)}</aside>
      <button className="openRules" type="button" onClick={() => dialog.current?.showModal()}>
        <BookOpen size={21} />Правила
      </button>
      <dialog ref={dialog} className="ruleDialog" aria-label={title}
        onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
        {contents(true)}
      </dialog>
    </>
  )
}
