import { describe, expect, it } from 'vitest'
import {
  getDialogueTurns,
  getLessonTextBlocks,
  parseInlineDialogue,
} from '@/lib/dialogue'

describe('lesson dialogue parsing', () => {
  it('extracts inline speakers and separates the following explanation', () => {
    const parsed = parseInlineDialogue(
      'Listen carefully. Lena: Hi, Tom. Tom: Hello! Lena: Nice to see you. In speech, words link together.'
    )

    expect(parsed.before).toBe('Listen carefully.')
    expect(parsed.turns).toEqual([
      { speaker: 'Lena', text: 'Hi, Tom.', voice: undefined },
      { speaker: 'Tom', text: 'Hello!', voice: undefined },
      { speaker: 'Lena', text: 'Nice to see you.', voice: undefined },
    ])
    expect(parsed.after).toBe('In speech, words link together.')
  })

  it('uses structured dialogue when generated lesson data provides it', () => {
    expect(
      getDialogueTurns({
        text: 'Listen for weak forms.',
        dialogue: [
          { speaker: 'Mia', voice: 'female', text: 'Is this yours?' },
          { speaker: 'Ben', voice: 'male', text: 'Yes, it is.' },
        ],
      })
    ).toEqual([
      { speaker: 'Mia', voice: 'female', text: 'Is this yours?' },
      { speaker: 'Ben', voice: 'male', text: 'Yes, it is.' },
    ])
  })

  it('breaks dense prose into readable paragraphs', () => {
    const blocks = getLessonTextBlocks({
      text: 'First short sentence. Second short sentence. Third short sentence. Fourth short sentence. Fifth short sentence.',
    })

    expect(blocks.length).toBeGreaterThan(1)
    expect(blocks.every((block) => block.type === 'paragraph')).toBe(true)
  })
})
