import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ConcertCard from './ConcertCard'

function makeConcert(overrides = {}) {
  return {
    id: 1,
    posterUrl: 'https://example.com/poster/yoasobi.jpg',
    artists: [{ artistId: 1, name: 'YOASOBI' }],
    title: 'YOASOBI ASIA TOUR 2026 IN SEOUL',
    startDate: '2026-09-26',
    endDate: '2026-09-27',
    venue: 'KSPO DOME',
    status: 'UPCOMING',
    ticketOpenAt: null,
    averageRating: null,
    ...overrides,
  }
}

function renderCard(props) {
  return render(
    <MemoryRouter>
      <ConcertCard {...props} />
    </MemoryRouter>,
  )
}

describe('ConcertCard', () => {
  it('priority를 지정하지 않으면 포스터를 지연 로드', () => {
    const concert = makeConcert()
    renderCard({ concert })

    const poster = screen.getByRole('img', { name: concert.title })

    expect(poster).toHaveAttribute('loading', 'lazy')
    expect(poster).toHaveAttribute('fetchpriority', 'auto')
  })

  it('priority를 지정하면 포스터를 우선 로드', () => {
    const concert = makeConcert()
    renderCard({ concert, priority: true })

    const poster = screen.getByRole('img', { name: concert.title })

    expect(poster).toHaveAttribute('loading', 'eager')
    expect(poster).toHaveAttribute('fetchpriority', 'high')
  })

  it('posterUrl이 http KOPIS 주소면 https://kopis.or.kr 주소로 포스터 요청', () => {
    const concert = makeConcert({ posterUrl: 'http://www.kopis.or.kr/upload/pfmPoster/PF_PF123456.jpg' })
    renderCard({ concert })

    const poster = screen.getByRole('img', { name: concert.title })

    expect(poster).toHaveAttribute('src', 'https://kopis.or.kr/upload/pfmPoster/PF_PF123456.jpg')
  })

  it.each([false, true])('posterUrl이 없으면 priority가 %s여도 포스터 이미지 없음', (priority) => {
    const concert = makeConcert({ posterUrl: null })
    renderCard({ concert, priority })

    expect(screen.queryByRole('img', { name: concert.title })).not.toBeInTheDocument()
  })

  it('포스터 로드가 실패하면 이미지 대신 아티스트 플레이스홀더 표시', () => {
    const concert = makeConcert()
    renderCard({ concert })

    fireEvent.error(screen.getByRole('img', { name: concert.title }))

    expect(screen.queryByRole('img', { name: concert.title })).not.toBeInTheDocument()
    expect(screen.getAllByText('YOASOBI')).toHaveLength(2)
  })

  describe('공연 상태 문구', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date('2026-09-20T03:00:00Z')) // 2026-09-20 12:00 KST
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('예정 공연은 "공연까지 D-n"', () => {
      renderCard({ concert: makeConcert() })
      expect(screen.getByText('공연까지 D-6')).toBeInTheDocument()
    })

    it('티켓 오픈 전이면 "공연까지 D-n" 대신 "티켓 오픈 M.DD (요일) HH:MM"', () => {
      renderCard({ concert: makeConcert({ ticketOpenAt: '2026-09-22T20:00:00' }) })
      expect(screen.getByText(/티켓팅 D-2/)).toBeInTheDocument()
      expect(screen.getByText('티켓 오픈 9.22 (화) 20:00')).toBeInTheDocument()
      expect(screen.queryByText(/공연까지/)).not.toBeInTheDocument()
    })

    it('티켓 오픈이 지났으면 "공연까지 D-n"', () => {
      renderCard({ concert: makeConcert({ ticketOpenAt: '2026-09-20T10:00:00' }) })
      expect(screen.getByText('공연까지 D-6')).toBeInTheDocument()
    })

    it('티켓팅 D-n은 3일 이내만 주황, 4일 이상은 회색', () => {
      const { unmount } = renderCard({ concert: makeConcert({ ticketOpenAt: '2026-09-23T20:00:00' }) })
      expect(screen.getByText(/티켓팅 D-3/).className).not.toMatch(/ticketFar/)
      unmount()
      renderCard({ concert: makeConcert({ ticketOpenAt: '2026-09-24T20:00:00' }) })
      expect(screen.getByText(/티켓팅 D-4/).className).toMatch(/ticketFar/)
    })

    it('티켓 오픈 전 취소 공연은 티켓팅 D-n 대신 "공연 취소"', () => {
      renderCard({ concert: makeConcert({ status: 'CANCELLED', ticketOpenAt: '2026-09-22T20:00:00' }) })
      expect(screen.getByText('공연 취소')).toBeInTheDocument()
      expect(screen.queryByText(/티켓팅/)).not.toBeInTheDocument()
    })

    it('공연 중이면 티켓팅 D-n이 있어도 "공연 중"을 그린다', () => {
      renderCard({ concert: makeConcert({ status: 'ONGOING', ticketOpenAt: '2026-09-22T20:00:00' }) })
      expect(screen.getByText('공연 중')).toBeInTheDocument()
      expect(screen.getByText(/티켓팅 D-2/)).toBeInTheDocument()
    })

    it('티켓팅 D-n은 KST 날짜 기준', () => {
      vi.setSystemTime(new Date('2026-09-21T15:30:00Z')) // 2026-09-22 00:30 KST
      renderCard({ concert: makeConcert({ ticketOpenAt: '2026-09-22T20:00:00' }) })
      expect(screen.getByText(/티켓팅 D-DAY/)).toBeInTheDocument()
    })

    it('취소 공연은 "공연 취소" + 공연명 취소선', () => {
      renderCard({ concert: makeConcert({ status: 'CANCELLED' }) })
      expect(screen.getByText('공연 취소')).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'YOASOBI ASIA TOUR 2026 IN SEOUL' }).className).toMatch(/cancelled/)
    })

    it('종료 공연은 문구 없이 흐리고, dimEnded=false면 흐리지 않는다', () => {
      const { rerender } = renderCard({ concert: makeConcert({ status: 'ENDED' }) })
      expect(screen.getByRole('link').className).toMatch(/ended/)
      rerender(
        <MemoryRouter>
          <ConcertCard concert={makeConcert({ status: 'ENDED' })} dimEnded={false} />
        </MemoryRouter>,
      )
      expect(screen.getByRole('link').className).not.toMatch(/ended/)
    })
  })
})
