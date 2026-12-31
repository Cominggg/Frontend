import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formatDate, formatDateTime, formatRelativeDate, formatTicketOpen, getKstDday, isNewRelease, isSameDay, isTicketOpenPending } from './date'

describe('isSameDay', () => {
  it('시각이 달라도 같은 날짜면 true', () => {
    expect(isSameDay(new Date(2026, 8, 26, 1), new Date(2026, 8, 26, 23))).toBe(true)
  })

  it('날짜가 다르면 false', () => {
    expect(isSameDay(new Date(2026, 8, 26), new Date(2026, 8, 27))).toBe(false)
  })
})

describe('formatDate', () => {
  it('YYYY-MM-DD를 YYYY.MM.DD로 변환', () => {
    expect(formatDate('2026-09-26')).toBe('2026.09.26')
  })

  it('빈 값이면 빈 문자열', () => {
    expect(formatDate(null)).toBe('')
  })
})

describe('formatDateTime', () => {
  it('ISO datetime을 YYYY.MM.DD HH:mm로 변환', () => {
    expect(formatDateTime('2026-09-26T19:30:00')).toBe('2026.09.26 19:30')
  })

  it('시간 부분이 없으면 날짜만 반환', () => {
    expect(formatDateTime('2026-09-26')).toBe('2026.09.26')
  })
})

describe('formatRelativeDate', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-09-26T12:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it.each([
    ['2026-09-26T09:00:00Z', '오늘'],
    ['2026-09-25T12:00:00Z', '어제'],
    ['2026-09-23T12:00:00Z', '3일 전'],
    ['2026-09-12T12:00:00Z', '2주 전'],
    ['2026-07-28T12:00:00Z', '2개월 전'],
  ])('%s → %s', (input, expected) => {
    expect(formatRelativeDate(input)).toBe(expected)
  })
})

describe('getKstDday', () => {
  // 2026-09-25 23:30 KST = 2026-09-25T14:30Z
  const now = new Date('2026-09-25T14:30:00Z')

  it('공연일까지 남은 날을 D-n으로', () => {
    expect(getKstDday('2026-09-28', now)).toBe('D-3')
  })

  it('오늘(KST)이면 D-DAY, 시각이 붙어도 날짜만 본다', () => {
    expect(getKstDday('2026-09-25T19:00:00', now)).toBe('D-DAY')
  })

  it('UTC로는 전날이어도 KST 자정이 지나면 하루가 줄어든다', () => {
    // 2026-09-26 00:10 KST = 2026-09-25T15:10Z
    expect(getKstDday('2026-09-26', new Date('2026-09-25T15:10:00Z'))).toBe('D-DAY')
    expect(getKstDday('2026-09-26', new Date('2026-09-25T14:50:00Z'))).toBe('D-1')
  })

  it('지난 날짜나 빈 값이면 null', () => {
    expect(getKstDday('2026-09-24', now)).toBeNull()
    expect(getKstDday(null, now)).toBeNull()
  })

  it('형식이 잘못된 날짜면 null', () => {
    expect(getKstDday('not-a-date', now)).toBeNull()
  })
})

describe('isNewRelease', () => {
  const NOW = new Date('2026-12-31T03:00:00Z') // KST 12:00

  it.each([
    ['2026-12-31', true],
    ['2026-12-24', true],
    ['2026-12-23', false],
    ['2027-01-01', false],
    [null, false],
  ])('isNewRelease(%s) → %s', (date, expected) => {
    expect(isNewRelease(date, NOW)).toBe(expected)
  })

  it('KST 날짜 경계: UTC로는 전날이어도 KST 기준으로 계산', () => {
    const lateUtc = new Date('2026-12-30T16:00:00Z') // KST 12-31 01:00
    expect(isNewRelease('2026-12-24', lateUtc)).toBe(true)
    expect(isNewRelease('2026-12-23', lateUtc)).toBe(false)
  })
})

describe('isTicketOpenPending', () => {
  const now = new Date('2026-09-25T03:00:00Z') // 2026-09-25 12:00 KST

  it('KST 벽시계 기준으로 오픈 시각 전이면 true, 지났거나 값이 없으면 false', () => {
    expect(isTicketOpenPending('2026-09-25T12:01:00', now)).toBe(true)
    expect(isTicketOpenPending('2026-09-25T12:00:00', now)).toBe(false)
    expect(isTicketOpenPending(null, now)).toBe(false)
  })
})

describe('formatTicketOpen', () => {
  it("'M.DD (요일) HH:MM'", () => {
    expect(formatTicketOpen('2026-06-05T20:00:00')).toBe('6.05 (금) 20:00')
    expect(formatTicketOpen('2026-12-31')).toBe('12.31 (목)')
  })
})
