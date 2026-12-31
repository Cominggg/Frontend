import { useState } from 'react'
import { Link } from 'react-router-dom'

import ArtistAliasName from '@/components/artist/ArtistAliasName'
import SpotifyIcon from '@/components/ui/SpotifyIcon'
import StarRating from '@/components/ui/StarRating'
import { ROUTES } from '@/constants/routes'
import { RELEASE_TYPE_LABEL } from '@/constants/release'
import { getArtistColor } from '@/utils/artistColor'
import { isNewRelease } from '@/utils/date'
import { getSpotifyAlbumUrl, getSpotifyCoverThumbnail } from '@/utils/spotify'
import styles from './ReleaseCard.module.css'

// priority: 첫 화면에 바로 보이는 카드(LCP 후보)는 지연 로드하지 않고 먼저 받는다
function ReleaseCard({ release, priority = false }) {
  const { id, coverUrl, artistName, artistKoreanName, title, releaseDate, type, spotifyId, averageRating } = release
  const [imgFailed, setImgFailed] = useState(false)
  const showPlaceholder = !coverUrl || imgFailed
  const [colorFrom, colorTo] = getArtistColor(artistName)
  const typeLabel = RELEASE_TYPE_LABEL[type] ?? type
  const isNew = isNewRelease(releaseDate)
  const spotifyUrl = getSpotifyAlbumUrl(spotifyId)

  return (
    <Link to={ROUTES.RELEASE_DETAIL(id)} className={styles.card}>
      <div className={styles.coverWrap}>
        {showPlaceholder ? (
          <div
            className={styles.coverPlaceholder}
            style={{ '--p-from': colorFrom, '--p-to': colorTo }}
          >
            <span className={styles.placeholderArtist}>{artistName}</span>
            <span className={styles.placeholderType}>{type}</span>
          </div>
        ) : (
          <img
            src={getSpotifyCoverThumbnail(coverUrl)}
            alt={title}
            className={styles.cover}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        )}
      </div>

      {/* Spotify 커버 위에는 아무것도 얹지 않는다 (디자인 가이드) — Spotify 링크는 정보 영역에 둔다 */}
      <div className={styles.info}>
        <p className={styles.artist}><ArtistAliasName name={artistName} koreanName={artistKoreanName} /></p>
        <div className={styles.titleRow}>
          <h3 className={styles.title}>{title}</h3>
          {spotifyUrl && (
            <button
              type="button"
              className={styles.spotifyBtn}
              aria-label={`${title} Spotify에서 듣기`}
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                window.open(spotifyUrl, '_blank', 'noopener,noreferrer')
              }}
            >
              <SpotifyIcon size={22} />
            </button>
          )}
        </div>
        <div className={styles.meta}>
          {[typeLabel, releaseDate?.replaceAll('-', '.')].filter(Boolean).join(' · ')}
          {isNew && <span className={styles.newBadge}>NEW</span>}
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

export default ReleaseCard
