export interface DialogueTurn {
  speaker: string
  text: string
  voice?: 'female' | 'male'
}

export interface LessonTextBlock {
  type: 'paragraph' | 'turn'
  text: string
  speaker?: string
}

export interface LessonTextBlockOptions {
  /** Inline `Speaker:` parsing is only valid for real dialogue lessons. */
  allowInlineDialogue?: boolean
}

const SPEAKER_PATTERN = /(^|\s)([\p{L}][\p{L}'’.-]{0,30}):\s*/gu
const EXPLANATION_MARKER =
  /\s+(?=(?:In speech|In spoken language|In (?:this|the) dialogue|Notice|Listen for|Pay attention|The word|This dialogue|The speakers)\b)/i

function paragraphs(text: string): string[] {
  const explicit = text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean)
  if (explicit.length > 1) return explicit

  const sentences = text
    .trim()
    .split(/(?<=[.!?。！？])\s+/u)
    .map((sentence) => sentence.trim())
    .filter(Boolean)
  if (sentences.length < 3) return sentences

  const result: string[] = []
  let current = ''
  let sentenceCount = 0
  for (const sentence of sentences) {
    if (
      current &&
      (current.length + sentence.length > 260 || sentenceCount >= 2)
    ) {
      result.push(current)
      current = sentence
      sentenceCount = 1
    } else {
      current = current ? `${current} ${sentence}` : sentence
      sentenceCount += 1
    }
  }
  if (current) result.push(current)
  return result
}

export function parseInlineDialogue(text: string): {
  before: string
  turns: DialogueTurn[]
  after: string
} {
  const matches = [...text.matchAll(SPEAKER_PATTERN)]
  if (matches.length < 2) return { before: text, turns: [], after: '' }

  const turns: DialogueTurn[] = []
  let after = ''
  for (let index = 0; index < matches.length; index += 1) {
    const match = matches[index]
    const start = (match.index ?? 0) + match[0].length
    const end = matches[index + 1]?.index ?? text.length
    let turnText = text.slice(start, end).trim()
    const explanationStart = turnText.search(EXPLANATION_MARKER)
    if (explanationStart >= 0) {
      const absoluteExplanationStart = start + explanationStart
      after = text.slice(absoluteExplanationStart).trim()
      turnText = turnText.slice(0, explanationStart).trim()
    }
    if (turnText) {
      turns.push({
        speaker: match[2],
        text: turnText,
        voice: turns.find((turn) => turn.speaker === match[2])?.voice,
      })
    }
    if (explanationStart >= 0) break
  }

  if (new Set(turns.map((turn) => turn.speaker)).size < 2) {
    return { before: text, turns: [], after: '' }
  }

  const firstMatchIndex = matches[0].index ?? 0
  return {
    before: text.slice(0, firstMatchIndex).trim(),
    turns,
    after,
  }
}

export function getDialogueTurns(
  explanation: Record<string, unknown>
): DialogueTurn[] {
  if (Array.isArray(explanation.dialogue)) {
    const turns = explanation.dialogue.flatMap((item) => {
      if (!item || typeof item !== 'object') return []
      const value = item as Record<string, unknown>
      if (typeof value.speaker !== 'string' || typeof value.text !== 'string') {
        return []
      }
      const voice: DialogueTurn['voice'] =
        value.voice === 'female' || value.voice === 'male'
          ? value.voice
          : undefined
      return [
        {
          speaker: value.speaker,
          text: value.text,
          voice,
        },
      ]
    })
    if (turns.length > 0) return turns
  }

  return parseInlineDialogue(String(explanation.text ?? '')).turns
}

export function getLessonTextBlocks(
  explanation: Record<string, unknown>,
  options: LessonTextBlockOptions = {}
): LessonTextBlock[] {
  const text = String(explanation.text ?? '').trim()
  if (!text) return []

  if (options.allowInlineDialogue === false) {
    return paragraphs(text).map((paragraph) => ({
      type: 'paragraph',
      text: paragraph,
    }))
  }

  const parsed = parseInlineDialogue(text)
  if (parsed.turns.length === 0) {
    return paragraphs(text).map((paragraph) => ({
      type: 'paragraph',
      text: paragraph,
    }))
  }

  return [
    ...paragraphs(parsed.before).map(
      (paragraph): LessonTextBlock => ({
        type: 'paragraph',
        text: paragraph,
      })
    ),
    ...parsed.turns.map(
      (turn): LessonTextBlock => ({
        type: 'turn',
        speaker: turn.speaker,
        text: turn.text,
      })
    ),
    ...paragraphs(parsed.after).map(
      (paragraph): LessonTextBlock => ({
        type: 'paragraph',
        text: paragraph,
      })
    ),
  ]
}
