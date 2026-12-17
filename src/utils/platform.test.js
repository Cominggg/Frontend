import { afterEach, describe, expect, it, vi } from 'vitest'
import { isAndroid } from './platform'

const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
const IPHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'

function stubNavigator({ userAgent, platform }) {
  vi.stubGlobal('navigator', {
    userAgent,
    userAgentData: platform === undefined ? undefined : { platform },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('isAndroid', () => {
  it.each([
    ['Android', true],
    ['iOS', false],
    ['Windows', false],
  ])('userAgentData.platform이 %s이면 %s', (platform, expected) => {
    stubNavigator({ userAgent: '', platform })

    expect(isAndroid()).toBe(expected)
  })

  it('userAgentData.platform이 있으면 userAgent보다 우선', () => {
    stubNavigator({ userAgent: ANDROID_UA, platform: 'Windows' })

    expect(isAndroid()).toBe(false)
  })

  it.each([
    ['Android UA', ANDROID_UA, true],
    ['iPhone UA', IPHONE_UA, false],
  ])('userAgentData가 없고 %s면 %s', (_, userAgent, expected) => {
    stubNavigator({ userAgent, platform: undefined })

    expect(isAndroid()).toBe(expected)
  })

  it('userAgentData.platform이 빈 문자열이면 userAgent로 판별', () => {
    stubNavigator({ userAgent: ANDROID_UA, platform: '' })

    expect(isAndroid()).toBe(true)
  })
})
