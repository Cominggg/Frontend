import { describe, expect, it } from 'vitest'
import { getPlayStoreUrl } from './site'

describe('getPlayStoreUrl', () => {
  it.each(['banner', 'footer'])('utm_medium이 %s인 referrer를 붙인 스토어 URL', (medium) => {
    const url = new URL(getPlayStoreUrl(medium))

    expect(url.origin + url.pathname).toBe('https://play.google.com/store/apps/details')
    expect(url.searchParams.get('id')).toBe('com.comingg.app')
    expect(url.searchParams.get('referrer')).toBe(`utm_source=web&utm_medium=${medium}`)
  })
})
