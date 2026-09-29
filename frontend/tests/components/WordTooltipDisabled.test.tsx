import { act, render, renderHook, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { WordTooltip, useWordSave } from '@/components/ui/WordTooltip'
import { FLASHCARDS_ENABLED } from '@/lib/features'

const mockApiFetch = vi.hoisted(() => vi.fn())
vi.mock('@/lib/api', () => ({ apiFetch: mockApiFetch }))

afterEach(() => {
  vi.restoreAllMocks()
  mockApiFetch.mockClear()
})

it('hides word saving while flashcards are disabled in the application', async () => {
  expect(FLASHCARDS_ENABLED).toBe(false)
  render(
    <WordTooltip
      word="perro"
      pos={{ x: 0, y: 0 }}
      saveState="idle"
      onSave={vi.fn()}
      onDismiss={vi.fn()}
      labels={{
        saveWord: 'Save',
        wordSaved: 'Saved',
        wordAlreadySaved: 'Already saved',
        wordSaveError: 'Error',
      }}
    />
  )
  expect(screen.queryByRole('button', { name: 'Save' })).toBeNull()

  const selection = vi.spyOn(window, 'getSelection')
  const { result } = renderHook(() => useWordSave())
  await act(async () => {
    result.current.handleTextSelection('El perro corre', 'A1')
    await result.current.handleSaveWord()
  })
  expect(result.current.selectedWord).toBeNull()
  expect(selection).not.toHaveBeenCalled()
  expect(mockApiFetch).not.toHaveBeenCalled()
})
