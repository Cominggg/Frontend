import { useState } from 'react'

import { getPlayStoreUrl } from '@/constants/site'
import { isAndroid } from '@/utils/platform'
import styles from './AppInstallBanner.module.css'

const DISMISSED_AT_KEY = 'appInstallBannerDismissedAt'
const HIDE_DURATION_MS = 7 * 24 * 60 * 60 * 1000

function shouldShow() {
  if (!isAndroid()) return false
  const dismissedAt = Number(localStorage.getItem(DISMISSED_AT_KEY))
  return !dismissedAt || Date.now() - dismissedAt >= HIDE_DURATION_MS
}

function AppInstallBanner() {
  // 첫 렌더 전에 동기 판정해야 배너가 나중에 끼어들며 화면을 밀지 않는다
  const [visible, setVisible] = useState(shouldShow)

  if (!visible) return null

  function handleClose() {
    localStorage.setItem(DISMISSED_AT_KEY, String(Date.now()))
    setVisible(false)
    // 닫기 버튼이 사라져 포커스가 body로 빠지지 않도록 헤더 첫 링크(로고)로 옮긴다
    document.querySelector('header a')?.focus()
  }

  return (
    <aside className={styles.banner} aria-label="앱 설치 안내">
      <div className={styles.inner}>
        <img src="/apple-touch-icon.png" alt="" className={styles.icon} width={36} height={36} />
        <div className={styles.text}>
          <p className={styles.title}>커밍 앱</p>
          <p className={styles.subtitle}>내한 공연 소식을 앱에서 받아보세요</p>
        </div>
        <a href={getPlayStoreUrl('banner')} className={styles.cta}>설치</a>
        <button type="button" className={styles.close} aria-label="앱 설치 안내 닫기" onClick={handleClose}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </aside>
  )
}

export default AppInstallBanner
