import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import ReleasesPage from './ReleasesPage'
import { getReleases } from '@/services/releaseApi'
import useAuthStore from '@/stores/authStore'

vi.mock('@/services/releaseApi', () => ({
  getReleases: vi.fn(),
}))

function pageResponse(page, totalPages) {
  return {
    content: [{ id: page + 1, title: `YOASOBI ${page + 1}페이지`, coverUrl: null, artistName: 'YOASOBI', artistKoreanName: null, releaseDate: '2026-09-26', type: 'ALBUM', spotifyId: null, averageRating: null }],
    totalElements: totalPages * 20,
    totalPages,
  }
}

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/releases']}>
        <ReleasesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  useAuthStore.setState(useAuthStore.getInitialState(), true)
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }))
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('ReleasesPage 페이지 전환', () => {
  it('다른 페이지로 넘기면 응답 전까지 이전 페이지 음악을 보이지 않음', async () => {
    const user = userEvent.setup()
    getReleases.mockImplementation(({ page }) =>
      page === 2 ? new Promise(() => {}) : Promise.resolve(pageResponse(page, 3)),
    )
    renderPage()
    await screen.findByText('YOASOBI 1페이지')

    await user.click(screen.getByRole('link', { name: '3페이지' }))

    expect(screen.queryByText('YOASOBI 1페이지')).not.toBeInTheDocument()
  })

  it('다른 페이지 응답을 기다리는 동안에도 페이지네이션 유지', async () => {
    const user = userEvent.setup()
    getReleases.mockImplementation(({ page }) =>
      page === 2 ? new Promise(() => {}) : Promise.resolve(pageResponse(page, 3)),
    )
    renderPage()
    await screen.findByText('YOASOBI 1페이지')

    await user.click(screen.getByRole('link', { name: '3페이지' }))

    expect(screen.getByRole('link', { name: '3페이지' })).toBeInTheDocument()
  })

  it('마지막 페이지면 다음 페이지를 요청하지 않음', async () => {
    getReleases.mockImplementation(({ page }) => Promise.resolve(pageResponse(page, 1)))

    renderPage()
    await screen.findByText('YOASOBI 1페이지')

    expect(getReleases).toHaveBeenCalledTimes(1)
  })

  it('미리 받아 둔 다음 페이지로 넘기면 바로 표시', async () => {
    const user = userEvent.setup()
    getReleases.mockImplementation(({ page }) => Promise.resolve(pageResponse(page, 3)))
    renderPage()
    await screen.findByText('YOASOBI 1페이지')
    await waitFor(() => expect(getReleases).toHaveBeenCalledWith(expect.objectContaining({ page: 1 })))

    await user.click(screen.getByRole('link', { name: '2페이지' }))

    expect(screen.getByText('YOASOBI 2페이지')).toBeInTheDocument()
  })
})
