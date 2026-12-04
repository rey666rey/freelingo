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

export function AuthoredGrammar({
  title,
  rules,
  language,
}: {
  title: string
  rules: GrammarRule[]
  language: string
}) {
  return (
    <section
      lang="ru"
      aria-labelledby="authored-grammar-heading"
      className="bg-fl-bg border-fl-border mt-5 max-w-[72ch] space-y-4 rounded-xl border p-4 sm:p-5"
    >
      <h2 id="authored-grammar-heading" className="text-fl-fg text-lg font-semibold">
        {title}
      </h2>
      <dl className="divide-fl-border border-fl-border divide-y border-t">
        {rules.map((rule) => (
          <div key={rule.name} className="py-3 last:pb-0">
            <dt className="text-fl-fg text-sm font-semibold">{rule.name}</dt>
            <dd className="text-fl-muted-1 mt-1 space-y-2 text-sm leading-relaxed">
              <p>{rule.text}</p>
              <TargetLanguageText
                as="p"
                languageCode={language}
                className="bg-fl-surface text-fl-fg rounded-md px-3 py-2 font-medium whitespace-pre-line"
              >
                {rule.example}
              </TargetLanguageText>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
