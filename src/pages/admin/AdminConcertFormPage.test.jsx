import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import AdminConcertFormPage from './AdminConcertFormPage'
import { getAdminConcert, updateConcert } from '@/services/adminApi'
import { prepareAdminImage, uploadImage } from '@/utils/imageUpload'

vi.mock('@/services/adminApi', () => ({
  getAdminConcert: vi.fn(),
  updateConcert: vi.fn(),
  updateConcertState: vi.fn(),
  triggerConcertSetlistCollect: vi.fn(),
  removeConcertArtist: vi.fn(),
}))
vi.mock('@/utils/imageUpload', () => ({
  IMAGE_ACCEPT: 'image/jpeg,image/png,image/webp',
  prepareAdminImage: vi.fn(),
  uploadImage: vi.fn(),
  imageUploadErrorMessage: () => '사진을 올리지 못했어요.',
}))

const OLD_POSTER = 'http://www.kopis.or.kr/upload/pfmPoster/PF_1.gif'
const NEW_POSTER = 'https://img.comingg.com/concerts/posters/2026/12/b.jpg'
const CONCERT = {
  id: 5, title: 'YOASOBI ASIA TOUR', cast: 'YOASOBI', startDate: '2027-01-10', endDate: '2027-01-11',
  venueName: 'KSPO DOME', posterUrl: OLD_POSTER, price: null, ticketOpenAt: null, bookingLinks: [],
  status: 'UPCOMING', artists: [], imageUrls: [],
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/concerts/5/edit']}>
      <Routes>
        <Route path="/admin/concerts/:id/edit" element={<AdminConcertFormPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

async function save(user) {
  await user.click(screen.getByRole('button', { name: '수정 저장' }))
}

beforeEach(() => {
  vi.clearAllMocks()
  getAdminConcert.mockResolvedValue(CONCERT)
  updateConcert.mockResolvedValue({})
})

describe('AdminConcertFormPage 포스터', () => {
  it('포스터를 건드리지 않고 저장하면 posterUrl·imageUrls를 보내지 않음', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('button', { name: '포스터 바꾸기' })

    await save(user)

    const body = updateConcert.mock.calls[0][1]
    expect(body.posterUrl).toBeUndefined()
    expect(body).not.toHaveProperty('imageUrls')
  })

  it('포스터를 삭제하고 저장하면 posterUrl에 빈 문자열', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(await screen.findByRole('button', { name: '포스터 삭제' }))

    await save(user)

    expect(updateConcert.mock.calls[0][1].posterUrl).toBe('')
  })

  it('새 포스터를 올리고 저장하면 업로드 URL을 보냄', async () => {
    const user = userEvent.setup()
    const file = new File(['x'], 'poster.jpg', { type: 'image/jpeg' })
    prepareAdminImage.mockResolvedValue({ blob: file, width: 600, height: 800 })
    uploadImage.mockResolvedValue(NEW_POSTER)
    renderPage()
    await screen.findByRole('button', { name: '포스터 바꾸기' })

    await user.upload(screen.getByLabelText('포스터 파일 선택'), file)
    await save(user)

    expect(updateConcert.mock.calls[0][1].posterUrl).toBe(NEW_POSTER)
  })

  it('CONCERT_POSTER_INVALID로 실패하면 포스터 안내 문구 표시', async () => {
    const user = userEvent.setup()
    updateConcert.mockRejectedValue({ response: { data: { code: 'CONCERT_POSTER_INVALID' } } })
    renderPage()
    await user.click(await screen.findByRole('button', { name: '포스터 삭제' }))

    await save(user)

    expect(await screen.findByText('포스터를 저장하지 못했습니다. 포스터를 다시 올려주세요.')).toBeInTheDocument()
  })

  it('공연 정보 이미지 편집기는 없음', async () => {
    renderPage()
    await screen.findByRole('button', { name: '포스터 바꾸기' })

    expect(screen.queryByText('공연 정보 이미지')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '+ 이미지 URL 추가' })).not.toBeInTheDocument()
  })
})
