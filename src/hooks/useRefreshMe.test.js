import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'

import { getMe } from '@/services/authApi'
import useAuthStore from '@/stores/authStore'
import useRefreshMe from './useRefreshMe'

vi.mock('@/services/authApi', () => ({ getMe: vi.fn() }))

beforeEach(() => {
  vi.clearAllMocks()
  useAuthStore.setState(useAuthStore.getInitialState(), true)
  localStorage.clear()
})

describe('useRefreshMe', () => {
  it('로그인 상태면 내 정보를 다시 받아 authStore에 반영', async () => {
    useAuthStore.setState({ user: { id: 1, imageUploadEnabled: false }, accessToken: 'token' })
    getMe.mockResolvedValue({ id: 1, imageUploadEnabled: true })

    renderHook(() => useRefreshMe())

    await waitFor(() => expect(useAuthStore.getState().user.imageUploadEnabled).toBe(true))
  })

  it('비로그인 상태면 조회하지 않음', () => {
    renderHook(() => useRefreshMe())

    expect(getMe).not.toHaveBeenCalled()
  })

  it('조회에 실패하면 기존 정보를 유지', async () => {
    const user = { id: 1, imageUploadEnabled: false }
    useAuthStore.setState({ user, accessToken: 'token' })
    getMe.mockRejectedValue(new Error('500'))

    renderHook(() => useRefreshMe())

    await waitFor(() => expect(getMe).toHaveBeenCalled())
    expect(useAuthStore.getState().user).toBe(user)
  })
})
