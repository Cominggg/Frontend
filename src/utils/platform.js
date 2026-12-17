export function isAndroid() {
  const platform = navigator.userAgentData?.platform
  if (platform) return platform === 'Android'
  return /Android/i.test(navigator.userAgent)
}
