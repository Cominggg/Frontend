import { describe, expect, it } from 'vitest'
import { buildDynamicUrls } from './buildSitemapUrls'

describe('buildDynamicUrls', () => {
  it('공연 상세 URL을 공연마다 하나씩 만든다', () => {
    const { concertUrls } = buildDynamicUrls([{ id: 1, artists: [] }, { id: 2, artists: [] }])

    expect(concertUrls.map(({ loc }) => loc)).toEqual(['/concerts/1', '/concerts/2'])
  })

  it('공연에 등장한 아티스트만 중복 없이 아티스트 상세 URL로 만든다', () => {
    const { artistUrls } = buildDynamicUrls([
      { id: 1, artists: [{ artistId: 10, name: 'A' }, { artistId: 20, name: 'B' }] },
      { id: 2, artists: [{ artistId: 10, name: 'A' }] },
    ])

    expect(artistUrls.map(({ loc }) => loc)).toEqual(['/artists/10', '/artists/20'])
  })

  it('artists가 없거나 artistId가 비어 있으면 건너뛴다', () => {
    const { artistUrls } = buildDynamicUrls([{ id: 1 }, { id: 2, artists: [{ name: 'X' }] }])

    expect(artistUrls).toEqual([])
  })
})
