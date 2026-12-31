export function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

// 'YYYY-MM-DD' → 'YYYY.MM.DD'
export function formatDate(isoStr) {
  if (!isoStr) return ''
  return isoStr.replace(/-/g, '.')
}

// ISO datetime → 'YYYY.MM.DD HH:mm'
export function formatDateTime(isoStr) {
  if (!isoStr) return ''
  const [datePart, timePart] = isoStr.split('T')
  const date = datePart.replace(/-/g, '.')
  const time = timePart ? timePart.slice(0, 5) : ''
  return time ? `${date} ${time}` : date
}

// ISO datetime → 'N일 전', '어제', '오늘'
export function formatRelativeDate(isoStr) {
  if (!isoStr) return ''
  const diff = Math.floor((Date.now() - new Date(isoStr)) / 86400000)
  if (diff <= 0) return '오늘'
  if (diff === 1) return '어제'
  if (diff < 7) return `${diff}일 전`
  if (diff < 28) return `${Math.floor(diff / 7)}주 전`
  return `${Math.floor(diff / 30)}개월 전`
}

// 게시글 목록·백링크용 날짜 표기 정책 (고정 시각 표기 — 재렌더 없이도 값이 낡지 않음)
// 24시간 이내 → 'HH:mm', 올해 → 'MM.dd', 해가 다르면 → 'yy.MM.dd'
export function formatPostDate(isoStr) {
  if (!isoStr) return ''
  const date = new Date(isoStr)
  const now = new Date()

  if (now - date >= 0 && now - date < 86400000) {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }
  if (date.getFullYear() === now.getFullYear()) {
    return `${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
  }
  return `${String(date.getFullYear()).slice(-2)}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
}

const KST_DATE = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }) // en-CA → 'YYYY-MM-DD'

// 'YYYY-MM-DD'(뒤에 시각이 붙어도 됨)까지 남은 날을 오늘(KST) 날짜 기준으로 'D-n'·'D-DAY'. 지났거나 값이 없으면 null
export function getKstDday(dateStr, now = new Date()) {
  if (!dateStr) return null
  const diff = (Date.parse(dateStr.slice(0, 10)) - Date.parse(KST_DATE.format(now))) / 86400000
  if (Number.isNaN(diff) || diff < 0) return null
  return diff === 0 ? 'D-DAY' : `D-${diff}`
}

// 티켓 오픈 전인지. ticketOpenAt은 KST 벽시계 시각('YYYY-MM-DDTHH:mm…', 시간대 없음)
export function isTicketOpenPending(ticketOpenAt, now = new Date()) {
  if (!ticketOpenAt) return false
  return ticketOpenAt.slice(0, 16) > new Date(now.getTime() + 9 * 3600000).toISOString().slice(0, 16)
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

// 'YYYY-MM-DDTHH:mm…' → 'M.DD (요일) HH:MM'. 시각이 없으면 'M.DD (요일)'
export function formatTicketOpen(isoStr) {
  if (!isoStr) return ''
  const [datePart, timePart] = isoStr.split('T')
  const [y, m, d] = datePart.split('-').map(Number)
  const day = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  const base = `${m}.${String(d).padStart(2, '0')} (${day})`
  return timePart ? `${base} ${timePart.slice(0, 5)}` : base
}

// 'YYYY-MM-DD'가 오늘(KST)보다 며칠 전인지. 오늘=0, 미래·값 없음·형식 오류는 null
export function getKstDaysSince(dateStr, now = new Date()) {
  if (!dateStr) return null
  const diff = (Date.parse(KST_DATE.format(now)) - Date.parse(dateStr.slice(0, 10))) / 86400000
  return Number.isNaN(diff) || diff < 0 ? null : diff
}

// 발매 후 7일 이내(오늘 포함, KST)면 NEW
export function isNewRelease(dateStr, now = new Date()) {
  const days = getKstDaysSince(dateStr, now)
  return days !== null && days <= 7
}
