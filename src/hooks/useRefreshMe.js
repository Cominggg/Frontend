import { useEffect } from 'react'

import { getMe } from '@/services/authApi'
import useAuthStore from '@/stores/authStore'

// 화면에 들어올 때 내 정보를 다시 받아 authStore를 갱신한다.
// imageUploadEnabled는 공개 시각이 되면 배포 없이 true가 되므로, 열려 있던 탭도 다시 들어오면 반영된다
// (image-policy.md "공개 순서"). 실패하면 기존 값을 그대로 둔다
export default function useRefreshMe() {
  const hasToken = useAuthStore((s) => Boolean(s.accessToken))

  useEffect(() => {
    if (!hasToken) return
    let cancelled = false
    getMe()
      .then((me) => {
        if (!cancelled) useAuthStore.getState().setUser(me)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [hasToken])
}
