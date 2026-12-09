import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { completeUpload, putUploadObject, startUpload } from '@/services/uploadApi'
import {
  ImageUploadError,
  imageUploadErrorMessage,
  prepareAdminImage,
  prepareMemberImage,
  prepareProfileImage,
  uploadImage,
} from './imageUpload'

vi.mock('@/services/uploadApi', () => ({
  startUpload: vi.fn(),
  putUploadObject: vi.fn(),
  completeUpload: vi.fn(),
}))

const MB = 1024 * 1024

function fileOf(type, size = 1000) {
  const file = new File(['x'], 'photo', { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

function blobOf(type, size) {
  const blob = new Blob(['x'], { type })
  Object.defineProperty(blob, 'size', { value: size })
  return blob
}

let bitmap
let drawImage
let toBlob

beforeEach(() => {
  bitmap = { width: 4000, height: 3000, close: vi.fn() }
  vi.stubGlobal('createImageBitmap', vi.fn(async () => bitmap))
  drawImage = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage, fillRect: vi.fn() })
  // 기본: webp 인코딩 지원, 1MB 결과
  toBlob = vi.fn((cb, type) => cb(blobOf(type, MB)))
  HTMLCanvasElement.prototype.toBlob = function (cb, type, quality) {
    toBlob.call(this, cb, type, quality)
  }
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('prepareMemberImage', () => {
  it('긴 변이 2048px을 넘으면 비율대로 줄여 webp 품질 0.85로 인코딩', async () => {
    const result = await prepareMemberImage(fileOf('image/jpeg'))

    expect(result.width).toBe(2048)
    expect(result.height).toBe(1536)
    expect(result.blob.type).toBe('image/webp')
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/webp', 0.85)
    expect(drawImage).toHaveBeenCalledWith(bitmap, 0, 0, 4000, 3000, 0, 0, 2048, 1536)
    expect(bitmap.close).toHaveBeenCalled()
  })

  it('긴 변이 2048px 이하면 크기를 키우지 않음', async () => {
    bitmap = { width: 800, height: 1200, close: vi.fn() }

    const result = await prepareMemberImage(fileOf('image/png'))

    expect(result).toMatchObject({ width: 800, height: 1200 })
  })

  it('2MB를 넘으면 품질을 낮춰 한 번 더 인코딩', async () => {
    toBlob.mockImplementation((cb, type, quality) => cb(blobOf(type, quality === 0.85 ? 3 * MB : MB)))

    const result = await prepareMemberImage(fileOf('image/jpeg'))

    expect(toBlob).toHaveBeenCalledTimes(2)
    expect(toBlob.mock.calls[1][2]).toBeLessThan(0.85)
    expect(result.blob.size).toBe(MB)
  })

  it('다시 낮춰도 2MB를 넘으면 IMAGE_TOO_LARGE', async () => {
    toBlob.mockImplementation((cb, type) => cb(blobOf(type, 3 * MB)))

    await expect(prepareMemberImage(fileOf('image/jpeg'))).rejects.toMatchObject({ code: 'IMAGE_TOO_LARGE' })
  })

  it('브라우저가 webp를 인코딩하지 못하면 JPEG로 인코딩', async () => {
    toBlob.mockImplementation((cb, type) => cb(blobOf(type === 'image/webp' ? 'image/png' : type, MB)))

    const result = await prepareMemberImage(fileOf('image/jpeg'))

    expect(result.blob.type).toBe('image/jpeg')
  })

  it('원본이 20MB를 넘으면 FILE_TOO_LARGE', async () => {
    await expect(prepareMemberImage(fileOf('image/jpeg', 20 * MB + 1))).rejects.toMatchObject({ code: 'FILE_TOO_LARGE' })
  })

  it.each(['image/gif', 'image/heic', ''])('형식이 %s이면 UNSUPPORTED_TYPE', async (type) => {
    await expect(prepareMemberImage(fileOf(type))).rejects.toMatchObject({ code: 'UNSUPPORTED_TYPE' })
  })

  it('디코딩에 실패하면 DECODE_FAILED', async () => {
    createImageBitmap.mockRejectedValue(new Error('broken'))

    await expect(prepareMemberImage(fileOf('image/jpeg'))).rejects.toMatchObject({ code: 'DECODE_FAILED' })
  })
})

describe('prepareProfileImage', () => {
  it('가운데를 정사각형으로 잘라 512×512로 인코딩', async () => {
    const result = await prepareProfileImage(fileOf('image/jpeg'))

    expect(result).toMatchObject({ width: 512, height: 512 })
    expect(result.blob.type).toBe('image/webp')
    expect(drawImage).toHaveBeenCalledWith(bitmap, 500, 0, 3000, 3000, 0, 0, 512, 512)
  })
})

describe('prepareAdminImage', () => {
  it('원본 파일을 그대로 쓰고 크기만 읽음', async () => {
    const file = fileOf('image/png', 9 * MB)

    const result = await prepareAdminImage(file)

    expect(result).toEqual({ blob: file, width: 4000, height: 3000 })
    expect(toBlob).not.toHaveBeenCalled()
  })

  it('10MB를 넘으면 ADMIN_FILE_TOO_LARGE', async () => {
    await expect(prepareAdminImage(fileOf('image/png', 10 * MB + 1))).rejects.toMatchObject({ code: 'ADMIN_FILE_TOO_LARGE' })
  })
})

describe('uploadImage', () => {
  it('발급받은 URL에 headers를 붙여 PUT한 뒤 완료 확인의 공개 URL을 반환', async () => {
    const blob = blobOf('image/webp', 1234)
    startUpload.mockResolvedValue({ uploadId: 7, uploadUrl: 'https://r2/put', headers: { 'Content-Type': 'image/webp' } })
    completeUpload.mockResolvedValue({ uploadId: 7, url: 'https://img.comingg.com/posts/a.webp' })

    const url = await uploadImage(blob, 'POST')

    expect(startUpload).toHaveBeenCalledWith({ purpose: 'POST', contentType: 'image/webp', size: 1234 })
    expect(putUploadObject).toHaveBeenCalledWith('https://r2/put', { 'Content-Type': 'image/webp' }, blob)
    expect(completeUpload).toHaveBeenCalledWith(7)
    expect(url).toBe('https://img.comingg.com/posts/a.webp')
  })

  it('PUT이 실패하면 완료 확인을 하지 않음', async () => {
    startUpload.mockResolvedValue({ uploadId: 7, uploadUrl: 'https://r2/put', headers: {} })
    putUploadObject.mockRejectedValue(new Error('403'))

    await expect(uploadImage(blobOf('image/webp', 1), 'POST')).rejects.toThrow()
    expect(completeUpload).not.toHaveBeenCalled()
  })
})

describe('imageUploadErrorMessage', () => {
  it('클라이언트 오류 코드를 안내 문구로 바꿈', () => {
    expect(imageUploadErrorMessage(new ImageUploadError('FILE_TOO_LARGE'))).toBe('20MB 이하의 사진만 올릴 수 있어요.')
  })

  it('서버 오류 코드를 안내 문구로 바꿈', () => {
    const error = { response: { data: { code: 'UPLOAD_LIMIT_EXCEEDED' } } }

    expect(imageUploadErrorMessage(error)).toMatch('하루에 올릴 수 있는')
  })

  it.each([
    ['UPLOAD_NOT_OPEN', '아직 사진 올리기가 열리지 않았어요. 공개된 뒤에 다시 시도해주세요.'],
    ['UPLOAD_OBJECT_MISSING', '사진 전송이 끝나지 않았어요. 다시 시도해주세요.'],
    ['PROFILE_IMAGE_INVALID', '이 사진은 프로필로 쓸 수 없어요. 사진을 다시 골라주세요.'],
  ])('서버 코드가 %s이면 전용 문구', (code, message) => {
    expect(imageUploadErrorMessage({ response: { data: { code } } })).toBe(message)
  })

  it('모르는 오류면 기본 문구', () => {
    expect(imageUploadErrorMessage(new Error('network'))).toBe('사진을 올리지 못했어요. 잠시 후 다시 시도해주세요.')
  })
})
