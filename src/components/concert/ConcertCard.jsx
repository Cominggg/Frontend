import { useState } from 'react'
import { Link } from 'react-router-dom'

import ArtistAliasName from '@/components/artist/ArtistAliasName'
import ConcertStatusText from '@/components/concert/ConcertStatusText'
import PosterImage from '@/components/ui/PosterImage'
import StarRating from '@/components/ui/StarRating'
import { ROUTES } from '@/constants/routes'
import { formatDate } from '@/utils/date'
import { getArtistColor } from '@/utils/artistColor'
import { toKopisHttpsUrl } from '@/utils/kopis'
import styles from './ConcertCard.module.css'

function getTicketDday(ticketOpenAt) {
  if (!ticketOpenAt) return null
  const [datePart] = ticketOpenAt.split('T')
  const [y, m, d] = datePart.split('-').map(Number)
  const target = new Date(y, m - 1, d)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24))
  if (diff < 0) return null
  if (diff === 0) return 'D-DAY'
  return `D-${diff}`
}

// priority: 첫 화면에 바로 보이는 카드(LCP 후보)는 지연 로드하지 않고 먼저 받는다
// dimEnded: 목록 전체가 종료 공연이면(지난 공연 필터) 흐림이 구분을 주지 않으므로 끈다
function ConcertCard({ concert, priority = false, dimEnded = true }) {
  const { id, posterUrl, artists = [], title, startDate, endDate, venue, status, ticketOpenAt, averageRating } = concert
  const [imgFailed, setImgFailed] = useState(false)
  const showPlaceholder = !posterUrl || imgFailed
  const primaryArtistName = artists[0]?.name ?? ''
  const artistDisplayName = artists.map((a) => a.name).join(' · ')
  const [colorFrom, colorTo] = getArtistColor(primaryArtistName)

  const ticketDday = getTicketDday(ticketOpenAt)

  const dateRange = endDate && endDate !== startDate
    ? `${formatDate(startDate)} ~ ${formatDate(endDate)}`
    : formatDate(startDate)

  return (
    <Link
      to={ROUTES.CONCERT_DETAIL(id)}
      className={`${styles.card} ${dimEnded && status === 'ENDED' ? styles.ended : ''}`}
    >
      <div className={styles.posterWrap}>
        {showPlaceholder ? (
          <div
            className={styles.posterPlaceholder}
            style={{ '--p-from': colorFrom, '--p-to': colorTo }}
          >
            <span className={styles.posterArtistName}>{artistDisplayName}</span>
          </div>
        ) : (
          <PosterImage
            src={toKopisHttpsUrl(posterUrl)}
            alt={title}
            className={styles.poster}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        )}
        {/* 티켓팅 D-n이 있으면 공연 상태 문구는 그리지 않는다 (계약: 배치는 시안에서 정할 때까지 티켓팅만) */}
        {!ticketDday && (
          <div className={styles.badgeWrap}>
            <ConcertStatusText status={status} startDate={startDate} onStage />
          </div>
        )}
        {ticketDday && (
          <div className={styles.ticketBadge}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2z" />
            </svg>
            티켓팅 {ticketDday}
          </div>
        )}
      </div>

      <div className={styles.info}>
        <p className={styles.artist}>
          {artists.map((a, i) => (
            <span key={a.artistId ?? i}>
              {i > 0 && ' · '}
              <ArtistAliasName name={a.name} koreanName={a.koreanName} />
            </span>
          ))}
        </p>
        <h3 className={`${styles.title} ${status === 'CANCELLED' ? styles.cancelled : ''}`}>{title}</h3>
        <div className={styles.meta}>
          <span className={styles.metaIcon}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </span>
          {dateRange}
        </div>
        <div className={styles.meta}>
          <span className={styles.metaIcon}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
          </span>
          <span className={styles.metaText}>{venue}</span>
        </div>
        <div className={styles.meta}>
          {averageRating != null ? (
            <>
              <StarRating value={averageRating} size={12} ariaLabel={`평균 별점 ${averageRating}점`} />
              <span className={styles.ratingValue}>{averageRating.toFixed(1)}</span>
            </>
          ) : (
            <span className={styles.ratingEmpty}>평점 없음</span>
          )}
        </div>
      </div>
    </Link>
  )
}

export default ConcertCard
