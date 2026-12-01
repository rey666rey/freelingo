import { TargetLanguageText } from '@/components/TargetLanguageText'

interface GrammarRule {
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
      className="mt-5 max-w-[70ch] space-y-4"
    >
      <h2 id="authored-grammar-heading" className="text-fl-fg text-base font-medium">
        {title}
      </h2>
      <dl className="space-y-3">
        {rules.map((rule) => (
          <div key={rule.name}>
            <dt className="text-fl-fg text-sm font-medium">{rule.name}</dt>
            <dd className="text-fl-muted-1 mt-1 space-y-1 text-sm leading-relaxed">
              <p>{rule.text}</p>
              <TargetLanguageText as="p" languageCode={language} className="text-fl-fg">
                {rule.example}
              </TargetLanguageText>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
