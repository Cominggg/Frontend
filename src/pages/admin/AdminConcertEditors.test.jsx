import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { prepareAdminImage, uploadImage } from '@/utils/imageUpload'
import { PosterUploadField } from './AdminConcertEditors'

vi.mock('@/utils/imageUpload', () => ({
  IMAGE_ACCEPT: 'image/jpeg,image/png,image/webp',
  prepareAdminImage: vi.fn(),
  uploadImage: vi.fn(),
  imageUploadErrorMessage: () => '10MB 이하의 사진만 올릴 수 있어요.',
}))

const POSTER_URL = 'https://img.comingg.com/concerts/posters/2026/12/a.jpg'
const posterFile = () => new File(['x'], 'poster.jpg', { type: 'image/jpeg' })

beforeEach(() => {
  vi.clearAllMocks()
})

describe('PosterUploadField', () => {
  it('포스터가 없으면 올리기 버튼만 표시하고 URL 입력칸은 없음', () => {
    render(<PosterUploadField value="" onChange={vi.fn()} />)

    expect(screen.getByRole('button', { name: '포스터 올리기' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '포스터 삭제' })).not.toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('파일을 고르면 원본을 CONCERT_POSTER로 올리고 공개 URL을 전달', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const onUploadingChange = vi.fn()
    const file = posterFile()
    prepareAdminImage.mockResolvedValue({ blob: file, width: 600, height: 800 })
    uploadImage.mockResolvedValue(POSTER_URL)
    render(<PosterUploadField value="" onChange={onChange} onUploadingChange={onUploadingChange} />)

    await user.upload(screen.getByLabelText('포스터 파일 선택'), file)

    expect(uploadImage).toHaveBeenCalledWith(file, 'CONCERT_POSTER')
    expect(onChange).toHaveBeenCalledWith(POSTER_URL)
    expect(onUploadingChange.mock.calls).toEqual([[true], [false]])
  })

  it('올리기에 실패하면 안내 문구를 표시하고 값은 그대로', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    prepareAdminImage.mockRejectedValue(new Error('too large'))
    render(<PosterUploadField value="" onChange={onChange} />)

    await user.upload(screen.getByLabelText('포스터 파일 선택'), posterFile())

    expect(await screen.findByRole('alert')).toHaveTextContent('10MB 이하의 사진만 올릴 수 있어요.')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('포스터가 있으면 미리보기와 삭제 버튼 표시, 삭제하면 빈 문자열 전달', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<PosterUploadField value={POSTER_URL} onChange={onChange} />)

    expect(screen.getByRole('img', { name: '포스터 미리보기' })).toHaveAttribute('src', POSTER_URL)
    await user.click(screen.getByRole('button', { name: '포스터 삭제' }))

    expect(onChange).toHaveBeenCalledWith('')
  })
})
