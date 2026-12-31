import { formatTicketOpen, getKstDday, isTicketOpenPending } from '@/utils/date'
import styles from './ConcertStatusText.module.css'

// 공연 상태 문구 (spec/client/design.md "공연 상태"). 색 배지 대신 문구만 쓴다.
// ENDED는 문구가 없고 호출부가 공연 정보를 흐리게, CANCELLED는 호출부가 공연명에 취소선을 긋는다
// 티켓 오픈 전(UPCOMING)이면 주황 티켓 문구: 목록은 "티켓 오픈 M.DD (요일) HH:MM", 상세(detail)는 "티켓 오픈까지 D-n"
function getStatus(status, startDate, ticketOpenAt, detail) {
  if (status === 'ONGOING') return { text: '공연 중' }
  if (status === 'CANCELLED') return { text: '공연 취소' }
  if (status !== 'UPCOMING') return null
  if (isTicketOpenPending(ticketOpenAt)) {
    const ticketDday = getKstDday(ticketOpenAt)
    if (!detail) return { text: `티켓 오픈 ${formatTicketOpen(ticketOpenAt)}`, ticket: true }
    if (ticketDday) return { text: ticketDday === 'D-DAY' ? '티켓 오픈 D-DAY' : `티켓 오픈까지 ${ticketDday}`, ticket: true }
  }
  const dday = getKstDday(startDate)
  if (!dday) return null
  return { text: dday === 'D-DAY' ? dday : `공연까지 ${dday}` }
}

// onStage: 포스터 위 — 흰 글자 + 반투명 검정 바탕(티켓 문구는 반투명 주황 바탕)
function ConcertStatusText({ status, startDate, ticketOpenAt, detail = false, onStage = false, className = '' }) {
  const result = getStatus(status, startDate, ticketOpenAt, detail)
  if (!result) return null
  const cls = [styles.text, onStage && styles.onStage, result.ticket && styles.ticket, className].filter(Boolean).join(' ')
  return <span className={cls}>{result.text}</span>
}

export default ConcertStatusText
