import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import ConcertStatusText from './ConcertStatusText'

describe('ConcertStatusText', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-09-25T03:00:00Z')) // 2026-09-25 12:00 KST
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('UPCOMING은 "공연까지 D-n"', () => {
    render(<ConcertStatusText status="UPCOMING" startDate="2026-09-28" />)
    expect(screen.getByText('공연까지 D-3')).toBeInTheDocument()
  })

  it('UPCOMING 당일은 "D-DAY"', () => {
    render(<ConcertStatusText status="UPCOMING" startDate="2026-09-25" />)
    expect(screen.getByText('D-DAY')).toBeInTheDocument()
  })

  it('ONGOING은 "공연 중", CANCELLED는 "공연 취소"', () => {
    const { rerender } = render(<ConcertStatusText status="ONGOING" startDate="2026-09-20" />)
    expect(screen.getByText('공연 중')).toBeInTheDocument()
    rerender(<ConcertStatusText status="CANCELLED" startDate="2026-09-28" />)
    expect(screen.getByText('공연 취소')).toBeInTheDocument()
  })

  it('ENDED와 날짜가 지난 UPCOMING은 아무것도 그리지 않는다', () => {
    const { container, rerender } = render(<ConcertStatusText status="ENDED" startDate="2026-09-01" />)
    expect(container).toBeEmptyDOMElement()
    rerender(<ConcertStatusText status="UPCOMING" startDate="2026-09-24" />)
    expect(container).toBeEmptyDOMElement()
  })
})
