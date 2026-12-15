import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

const { mockHas } = vi.hoisted(() => ({
  mockHas: vi.fn(),
}))

vi.mock('next/headers', () => ({
  cookies: async () => ({ has: mockHas }),
}))

import Landing from '@/app/page'

beforeEach(() => {
  mockHas.mockReset().mockReturnValue(false)
})

afterEach(() => {
  vi.unstubAllEnvs()
  cleanup()
})

describe('Landing Home', () => {
  it('only offers login on a private installation', async () => {
    vi.stubEnv('ALLOW_REGISTRATION', 'false')
    const { container } = render(await Landing())
    expect(container.querySelector('video')).toHaveAttribute(
      'src',
      '/downloads/Hello.mp4'
    )
    expect(screen.getByRole('link', { name: 'Расширение' })).toHaveAttribute(
      'href',
      '#extension'
    )
    expect(screen.queryByText('Урок в кафе')).toBeNull()
    expect(container.querySelector('a[href="/register"]')).toBeNull()
    expect(screen.queryByText(/Войти как гость/)).toBeNull()
    expect(
      screen.getAllByText('Войти в кабинет')[0].closest('a')
    ).toHaveAttribute('href', '/login')
  })
  it('shows Linger hero, guest CTAs, and FAQ for anonymous visitors', async () => {
    render(await Landing())

    expect(mockHas).toHaveBeenCalledWith('refresh_token')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /Английский.*с огоньком!/
    )
    expect(
      screen.getAllByRole('link', { name: /Начать учиться/ })[0]
    ).toHaveAttribute('href', '/register')
    expect(screen.getByRole('link', { name: 'Войти' })).toHaveAttribute(
      'href',
      '/login'
    )
    expect(
      screen.getByRole('button', { name: /Войти как гость/ })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Как установить/ })
    ).toBeInTheDocument()
    expect(screen.getByText('Можно начать с нуля?')).toBeInTheDocument()
  })

  it('shows cabinet and course CTAs for authenticated visitors', async () => {
    mockHas.mockImplementation((name: string) => name === 'refresh_token')

    render(await Landing())

    expect(mockHas).toHaveBeenCalledWith('refresh_token')
    expect(
      screen.getAllByRole('link', { name: /Продолжить/ })[0]
    ).toHaveAttribute('href', '/dashboard')
    expect(screen.getByRole('link', { name: 'Мой кабинет' })).toHaveAttribute(
      'href',
      '/dashboard'
    )
    expect(screen.getByRole('link', { name: /Карта курса/ })).toHaveAttribute(
      'href',
      '/plan'
    )
    expect(
      screen.getByRole('link', { name: 'Скачать расширение' })
    ).toHaveAttribute('href', '/downloads/Linger-Chrome.zip')
    expect(screen.queryByRole('button', { name: /Войти как гость/ })).toBeNull()
  })
})
