export const SITE_URL = 'https://www.comingg.com'
export const SITE_LOGO_URL = 'https://www.comingg.com/logo.png'
export const SUPPORT_EMAIL = 'coming0626@gmail.com'

// referrer는 Play Console 설치 경로 추적용 (utm_medium: banner | footer)
export const getPlayStoreUrl = (medium) =>
  `https://play.google.com/store/apps/details?id=com.comingg.app&referrer=utm_source%3Dweb%26utm_medium%3D${medium}`
