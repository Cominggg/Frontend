import { ROUTES } from '../../src/constants/routes.js'

// 발매 상세는 내용이 얇은데 수가 많아 크롤링 예산을 분산시키고, 공연이 없는 아티스트 상세도 마찬가지라
// sitemap에는 공연 상세와 공연에 등장한 아티스트 상세만 넣는다. 핵심인 공연 상세의 우선순위를 가장 높게 둔다.
// API에 수정 시각 필드가 없어 부정확한 값을 줄 바엔 lastmod는 넣지 않는다.
export function buildDynamicUrls(concerts) {
  const concertUrls = concerts.map(({ id }) => ({ loc: ROUTES.CONCERT_DETAIL(id), changefreq: 'weekly', priority: '0.6' }))
  const artistIds = new Set(
    concerts.flatMap(({ artists }) => (artists ?? []).map(({ artistId }) => artistId)).filter((id) => id != null),
  )
  const artistUrls = [...artistIds].map((id) => ({ loc: ROUTES.ARTIST_DETAIL(id), changefreq: 'weekly', priority: '0.5' }))
  return { concertUrls, artistUrls }
}
