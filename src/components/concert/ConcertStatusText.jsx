import { getKstDday } from '@/utils/date'
import styles from './ConcertStatusText.module.css'

// 공연 상태 문구 (spec/client/design.md "공연 상태"). 색 배지 대신 문구만 쓴다.
// ENDED는 문구가 없고 호출부가 공연 정보를 흐리게, CANCELLED는 호출부가 공연명에 취소선을 긋는다
function getStatusText(status, startDate) {
  if (status === 'ONGOING') return '공연 중'
  if (status === 'CANCELLED') return '공연 취소'
  if (status !== 'UPCOMING') return null
  const dday = getKstDday(startDate)
  if (!dday) return null
  return dday === 'D-DAY' ? dday : `공연까지 ${dday}`
}

// onStage: 포스터 위 — 흰 글자 + 반투명 검정 바탕(주황은 티켓 오픈 전용)
function ConcertStatusText({ status, startDate, onStage = false, className = '' }) {
  const text = getStatusText(status, startDate)
  if (!text) return null
  return (
    <span className={`${styles.text} ${onStage ? styles.onStage : ''} ${className}`}>{text}</span>
  )
}

export default ConcertStatusText
