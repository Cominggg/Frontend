import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { RELEASE_TYPE_LABEL } from '@/constants/release'
import { ROUTES } from '@/constants/routes'
import { useQuery } from '@tanstack/react-query'

import ReleaseCard from '@/components/release/ReleaseCard'
import ReleaseCardSkeleton from '@/components/release/ReleaseCardSkeleton'
import PageHeader from '@/components/layout/PageHeader'
import EmptyState from '@/components/ui/EmptyState'
import FilterTabs from '@/components/ui/FilterTabs'
import FilterToggle from '@/components/ui/FilterToggle'
import Pagination from '@/components/ui/Pagination'
import { getReleases } from '@/services/releaseApi'
import useAuthStore from '@/stores/authStore'
import useLoginModalStore from '@/stores/loginModalStore'
import usePageMeta from '@/hooks/usePageMeta'
import { trackEvent } from '@/utils/analytics'
import { STATIC_PAGE_META } from '@/utils/pageMeta'
import SpotifyLogo from '@/components/ui/SpotifyLogo'
import styles from './ReleasesPage.module.css'

const MAIN_TYPES = ['Album', 'Single']
const TYPE_FILTERS = ['전체', ...MAIN_TYPES]
const PAGE_SIZE = 20
// 첫 화면에 보이는 카드 수(모바일 2열 × 2행). 이 카드들의 이미지는 LCP 후보라 먼저 받는다.
const PRIORITY_CARD_COUNT = 4

function ReleasesPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const urlQuery = searchParams.get('q') || ''
  const selectedType = TYPE_FILTERS.includes(searchParams.get('type'))
    ? searchParams.get('type')
    : '전체'
  const followedOnly = searchParams.get('followed') === 'true'
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))

  const urlQueryRef = useRef(urlQuery)
  useEffect(() => { urlQueryRef.current = urlQuery })
  const [inputValue, setInputValue] = useState(urlQuery)
  const user = useAuthStore((s) => s.user)
  const openLoginModal = useLoginModalStore((s) => s.open)
  const effectiveFollowedOnly = followedOnly && !!user

  usePageMeta({
    ...STATIC_PAGE_META['/releases'],
    path: page > 1 ? `/releases?page=${page}` : '/releases',
  })

  useEffect(() => {
    if (inputValue === urlQueryRef.current) return
    const timer = setTimeout(() => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        if (inputValue) {
          next.set('q', inputValue)
          trackEvent('search', { search_term_length: inputValue.length, page_type: 'releases' })
        } else {
          next.delete('q')
        }
        next.delete('page')
        return next
      }, { replace: true })
    }, 300)
    return () => clearTimeout(timer)
  }, [inputValue, setSearchParams])

  function updateParams(updates) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      Object.entries(updates).forEach(([k, v]) => {
        if (v == null || v === '전체' || v === '1' || v === 1) {
          next.delete(k)
        } else {
          next.set(k, String(v))
        }
      })
      return next
    }, { replace: false })
  }

  const typeParam = selectedType === '전체' ? undefined : selectedType

  // GET /api/releases — q 선택, type·following 동시 적용
  const pageQuery = (p) => ({
    queryKey: ['releases', urlQuery || undefined, typeParam, effectiveFollowedOnly, p],
    queryFn: () => getReleases({
      q: urlQuery || undefined,
      type: typeParam,
      following: effectiveFollowedOnly || undefined,
      page: p - 1,
      size: PAGE_SIZE,
    }),
  })

  // 이전 응답은 페이지네이션을 유지하는 데만 쓰고(누른 링크의 포커스 보존), 목록·건수 자리에는 스켈레톤을 보인다
  const { data, isLoading, isPlaceholderData } = useQuery({ ...pageQuery(page), placeholderData: (prev) => prev })
  const showSkeleton = isLoading || isPlaceholderData

  const releases = data?.content ?? []
  const totalElements = data?.totalElements ?? 0
  const totalPages = data?.totalPages ?? 1

  // 다음 페이지를 미리 받아 두어 '다음'으로 넘길 때는 API 대기 없이 바로 바뀌게 한다
  useQuery({ ...pageQuery(page + 1), enabled: page < totalPages, retry: false })

  function handleQueryClear() {
    setInputValue('')
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.delete('q')
      next.delete('page')
      return next
    }, { replace: true })
  }

  function handleTypeChange(type) {
    updateParams({ type, page: 1 })
    window.scrollTo(0, 0)
  }

  function handlePageChange(p) {
    updateParams({ page: p })
    window.scrollTo(0, 0)
  }

  function handleFollowedToggle() {
    if (!user) {
      openLoginModal(window.location.pathname + window.location.search)
      return
    }
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (followedOnly) {
        next.delete('followed')
      } else {
        next.set('followed', 'true')
      }
      next.delete('page')
      return next
    }, { replace: false })
    window.scrollTo(0, 0)
  }

  return (
    <div className={styles.page}>
      <div className={styles.inner}>

        {/* 헤더 */}
        <PageHeader title="음악">
          <p className={styles.pageCount}>
            {showSkeleton ? '' : `${totalElements.toLocaleString()}건`}
          </p>
        </PageHeader>

        {/* 검색 */}
        <div className={styles.searchWrap}>
          <span className={styles.searchIcon} aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="음악, 아티스트 검색..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            aria-label="음악 검색"
          />
          {inputValue && (
            <button
              className={styles.searchClear}
              onClick={handleQueryClear}
              aria-label="검색어 지우기"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>

        {/* 타입 필터 + 관심 아티스트 토글 */}
        <div className={styles.filterRow}>
          <FilterTabs
            ariaLabel="음반 타입 필터"
            options={TYPE_FILTERS.map((t) => ({ value: t, label: RELEASE_TYPE_LABEL[t] ?? t }))}
            value={selectedType}
            onChange={handleTypeChange}
          />
          <FilterToggle
            pressed={effectiveFollowedOnly}
            onClick={handleFollowedToggle}
            icon={
              <svg width="14" height="14" viewBox="0 0 24 24" fill={effectiveFollowedOnly ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            }
          >
            관심 아티스트만
          </FilterToggle>
        </div>

        {/* 그리드 */}
        {showSkeleton ? (
          <div className={styles.grid}>
            {Array.from({ length: 8 }).map((_, i) => (
              <ReleaseCardSkeleton key={i} />
            ))}
          </div>
        ) : releases.length > 0 ? (
          <>
            <div className={styles.grid}>
              {releases.map((release, i) => (
                <ReleaseCard key={release.id} release={release} priority={i < PRIORITY_CARD_COUNT} />
              ))}
            </div>
            <div className={styles.spotifyCredit}>
              <SpotifyLogo />
            </div>
          </>
        ) : (
          <EmptyState
            icon={
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 18V5l12-2v13" />
                <circle cx="6" cy="18" r="3" />
                <circle cx="18" cy="16" r="3" />
              </svg>
            }
            message={
              urlQuery
                ? `'${urlQuery}'에 해당하는 음반이 없습니다.`
                : effectiveFollowedOnly
                  ? '관심 아티스트의 음반이 없습니다.'
                  : selectedType !== '전체'
                    ? `${RELEASE_TYPE_LABEL[selectedType] ?? selectedType} 음반이 없습니다.`
                    : '아직 수집된 음반 정보가 없습니다.'
            }
            action={
              !urlQuery && !effectiveFollowedOnly && selectedType === '전체'
                ? { to: ROUTES.ARTISTS, label: '아티스트 둘러보기' }
                : undefined
            }
          />
        )}

        {/* 페이지네이션 */}
        {!isLoading && totalPages > 1 && (
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            pageParam="page"
          />
        )}

      </div>
    </div>
  )
}

export default ReleasesPage
