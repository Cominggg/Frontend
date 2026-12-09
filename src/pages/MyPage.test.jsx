import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'

import MyPage from './MyPage'
import { deleteProfileImage, getMe, setProfileImage } from '@/services/authApi'
import { prepareProfileImage, uploadImage } from '@/utils/imageUpload'
import useAuthStore from '@/stores/authStore'

vi.mock('@/services/authApi', () => ({
  getMe: vi.fn(),
  updateMe: vi.fn(),
  withdraw: vi.fn(),
  updateMarketing: vi.fn(),
  setProfileImage: vi.fn(),
  deleteProfileImage: vi.fn(),
}))
vi.mock('@/services/artistApi', () => ({ getFollowingArtists: vi.fn().mockResolvedValue([]), unfollowArtist: vi.fn() }))
vi.mock('@/services/calendarApi', () => ({ getUpcomingConcerts: vi.fn() }))
vi.mock('@/services/myApi', () => ({ getConcertHistory: vi.fn(), getMyInquiries: vi.fn() }))
vi.mock('@/utils/imageUpload', () => ({
  IMAGE_ACCEPT: 'image/jpeg,image/png,image/webp',
  prepareProfileImage: vi.fn(),
  uploadImage: vi.fn(),
  imageUploadErrorMessage: () => '사진을 올리지 못했어요. 잠시 후 다시 시도해주세요.',
}))

const PHOTO_URL = 'https://img.comingg.com/profiles/2026/12/a.webp'
const ME = { id: 1, nickname: '요네즈러버', role: 'USER', agreedMarketing: false, profileImageUrl: null, imageUploadEnabled: true }

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/me']}>
        <MyPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function openProfileEdit(user) {
  await screen.findByText('요네즈러버')
  await user.click(screen.getByRole('button', { name: '프로필 수정' }))
}

beforeEach(() => {
  vi.clearAllMocks()
  useAuthStore.setState(useAuthStore.getInitialState(), true)
  useAuthStore.setState({ user: ME, accessToken: 'token', isInitialized: true })
})

describe('MyPage 프로필 사진', () => {
  it('imageUploadEnabled가 true고 사진이 없으면 사진 등록 버튼만 표시', async () => {
    const user = userEvent.setup()
    getMe.mockResolvedValue(ME)
    renderPage()

    await openProfileEdit(user)

    expect(screen.getByRole('button', { name: '사진 등록' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '사진 삭제' })).not.toBeInTheDocument()
  })

  it('imageUploadEnabled가 false고 사진이 없으면 사진 영역을 숨김', async () => {
    const user = userEvent.setup()
    getMe.mockResolvedValue({ ...ME, imageUploadEnabled: false })
    renderPage()

    await openProfileEdit(user)

    expect(screen.queryByText('프로필 사진')).not.toBeInTheDocument()
  })

  it('imageUploadEnabled가 false여도 사진이 있으면 삭제만 가능', async () => {
    const user = userEvent.setup()
    getMe.mockResolvedValue({ ...ME, imageUploadEnabled: false, profileImageUrl: PHOTO_URL })
    renderPage()

    await openProfileEdit(user)

    expect(screen.getByRole('button', { name: '사진 삭제' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /사진 (등록|변경)/ })).not.toBeInTheDocument()
  })

  it('사진을 고르면 512 정사각 PROFILE로 올려 연결하고 헤더 사용자 정보도 갱신', async () => {
    const user = userEvent.setup()
    const blob = new Blob(['x'], { type: 'image/webp' })
    getMe.mockResolvedValue(ME)
    prepareProfileImage.mockResolvedValue({ blob, width: 512, height: 512 })
    uploadImage.mockResolvedValue(PHOTO_URL)
    setProfileImage.mockResolvedValue({ ...ME, profileImageUrl: PHOTO_URL })
    renderPage()
    await openProfileEdit(user)

    await user.upload(screen.getByLabelText('프로필 사진 선택'), new File(['x'], 'me.jpg', { type: 'image/jpeg' }))

    expect(uploadImage).toHaveBeenCalledWith(blob, 'PROFILE')
    expect(setProfileImage).toHaveBeenCalledWith(PHOTO_URL)
    expect(await screen.findByRole('button', { name: '사진 변경' })).toBeInTheDocument()
    expect(useAuthStore.getState().user.profileImageUrl).toBe(PHOTO_URL)
  })

  it('올리기에 실패하면 안내 문구 표시', async () => {
    const user = userEvent.setup()
    getMe.mockResolvedValue(ME)
    prepareProfileImage.mockRejectedValue(new Error('broken'))
    renderPage()
    await openProfileEdit(user)

    await user.upload(screen.getByLabelText('프로필 사진 선택'), new File(['x'], 'me.jpg', { type: 'image/jpeg' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('사진을 올리지 못했어요.')
    expect(setProfileImage).not.toHaveBeenCalled()
  })

  it('사진 삭제를 누르면 지우고 사진 등록 버튼으로 바뀜', async () => {
    const user = userEvent.setup()
    getMe.mockResolvedValue({ ...ME, profileImageUrl: PHOTO_URL })
    deleteProfileImage.mockResolvedValue({ ...ME, profileImageUrl: null })
    renderPage()
    await openProfileEdit(user)

    await user.click(screen.getByRole('button', { name: '사진 삭제' }))

    expect(deleteProfileImage).toHaveBeenCalled()
    expect(await screen.findByRole('button', { name: '사진 등록' })).toBeInTheDocument()
    expect(useAuthStore.getState().user.profileImageUrl).toBeNull()
  })

  it('진입할 때 받은 imageUploadEnabled를 authStore에 반영', async () => {
    useAuthStore.setState({ user: { ...ME, imageUploadEnabled: false } })
    getMe.mockResolvedValue(ME)
    renderPage()

    await screen.findByText('요네즈러버')

    expect(useAuthStore.getState().user.imageUploadEnabled).toBe(true)
  })
})
