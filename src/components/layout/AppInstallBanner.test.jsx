import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AppInstallBanner from './AppInstallBanner'
import { isAndroid } from '@/utils/platform'

vi.mock('@/utils/platform', () => ({
  isAndroid: vi.fn(),
}))

const DISMISSED_AT_KEY = 'appInstallBannerDismissedAt'
const NOW = new Date('2026-12-17T12:00:00Z').getTime()
const DAY_MS = 24 * 60 * 60 * 1000

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
  localStorage.clear()
  isAndroid.mockReturnValue(true)
})

afterEach(() => {
  vi.useRealTimers()
})

describe('AppInstallBanner', () => {
  it('Android이면 Google Play 설치 링크를 노출', () => {
    render(<AppInstallBanner />)

    const banner = screen.getByRole('complementary', { name: '앱 설치 안내' })
    expect(banner).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '설치' })).toHaveAttribute(
      'href',
      'https://play.google.com/store/apps/details?id=com.comingg.app&referrer=utm_source%3Dweb%26utm_medium%3Dbanner',
    )
  })

  it('설치 링크는 같은 탭으로 이동', () => {
    render(<AppInstallBanner />)

    expect(screen.getByRole('link', { name: '설치' })).not.toHaveAttribute('target')
  })

  it('Android가 아니면 렌더링하지 않음', () => {
    isAndroid.mockReturnValue(false)

    render(<AppInstallBanner />)

    expect(screen.queryByRole('complementary', { name: '앱 설치 안내' })).not.toBeInTheDocument()
  })

  it('닫기를 누르면 배너가 사라지고 닫은 시각을 저장', async () => {
    const user = userEvent.setup()
    render(<AppInstallBanner />)

    await user.click(screen.getByRole('button', { name: '앱 설치 안내 닫기' }))

    expect(screen.queryByRole('complementary', { name: '앱 설치 안내' })).not.toBeInTheDocument()
    expect(localStorage.getItem(DISMISSED_AT_KEY)).toBe(String(NOW))
  })

  it('닫으면 포커스를 헤더 첫 링크로 이동', async () => {
    const user = userEvent.setup()
    render(
      <>
        <AppInstallBanner />
        <header><a href="/">커밍</a></header>
      </>,
    )

    await user.click(screen.getByRole('button', { name: '앱 설치 안내 닫기' }))

    expect(screen.getByRole('link', { name: '커밍' })).toHaveFocus()
  })

  it('닫은 지 7일이 안 지났으면 렌더링하지 않음', () => {
    localStorage.setItem(DISMISSED_AT_KEY, String(NOW - 7 * DAY_MS + 1))

    render(<AppInstallBanner />)

    expect(screen.queryByRole('complementary', { name: '앱 설치 안내' })).not.toBeInTheDocument()
  })

  it('닫은 지 7일이 지났으면 다시 노출', () => {
    localStorage.setItem(DISMISSED_AT_KEY, String(NOW - 7 * DAY_MS))

    render(<AppInstallBanner />)

    expect(screen.getByRole('complementary', { name: '앱 설치 안내' })).toBeInTheDocument()
  })

  it('저장된 값이 숫자가 아니면 노출', () => {
    localStorage.setItem(DISMISSED_AT_KEY, 'invalid')

    render(<AppInstallBanner />)

    expect(screen.getByRole('complementary', { name: '앱 설치 안내' })).toBeInTheDocument()
  })
})
