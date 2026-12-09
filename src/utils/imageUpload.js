import { completeUpload, putUploadObject, startUpload } from '@/services/uploadApi'

// 이미지 업로드 준비·전송 (spec/policy/image-policy.md "제한값"·"메타데이터", spec/api/uploads.md)
// 회원 사진은 canvas로 다시 인코딩해 EXIF(위치 정보 등)를 지우고 크기를 줄인다. 관리자 사진은 원본 그대로 올린다

const MB = 1024 * 1024

export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp'
const ALLOWED_TYPES = IMAGE_ACCEPT.split(',')

const MEMBER_SOURCE_MAX_SIZE = 20 * MB
const MEMBER_UPLOAD_MAX_SIZE = 2 * MB
const MEMBER_LONG_SIDE = 2048
const MEMBER_QUALITY = 0.85
// 2MB를 넘으면 한 번만 더 낮춰 시도한다
const MEMBER_RETRY_QUALITY = 0.7
const PROFILE_SIZE = 512
const ADMIN_UPLOAD_MAX_SIZE = 10 * MB

export class ImageUploadError extends Error {
  constructor(code) {
    super(code)
    this.name = 'ImageUploadError'
    this.code = code
  }
}

const ERROR_MESSAGE = {
  UNSUPPORTED_TYPE: 'JPG·PNG·WEBP 사진만 올릴 수 있어요.',
  FILE_TOO_LARGE: '20MB 이하의 사진만 올릴 수 있어요.',
  ADMIN_FILE_TOO_LARGE: '10MB 이하의 사진만 올릴 수 있어요.',
  IMAGE_TOO_LARGE: '사진을 줄여도 2MB가 넘어요. 다른 사진을 골라주세요.',
  DECODE_FAILED: '사진을 읽지 못했어요. 다른 사진을 골라주세요.',
  UPLOAD_NOT_OPEN: '아직 사진 올리기가 열리지 않았어요. 공개된 뒤에 다시 시도해주세요.',
  UPLOAD_OBJECT_MISSING: '사진 전송이 끝나지 않았어요. 다시 시도해주세요.',
  PROFILE_IMAGE_INVALID: '이 사진은 프로필로 쓸 수 없어요. 사진을 다시 골라주세요.',
  UPLOAD_LIMIT_EXCEEDED: '하루에 올릴 수 있는 사진 수를 넘었어요. 내일 다시 시도해주세요.',
  UPLOAD_SIZE_EXCEEDED: '사진 용량이 너무 커요.',
  UPLOAD_CONTENT_TYPE_NOT_ALLOWED: 'JPG·PNG·WEBP 사진만 올릴 수 있어요.',
}

export function imageUploadErrorMessage(error) {
  const code = error?.code ?? error?.response?.data?.code
  return ERROR_MESSAGE[code] ?? '사진을 올리지 못했어요. 잠시 후 다시 시도해주세요.'
}

function checkType(file) {
  if (!ALLOWED_TYPES.includes(file.type)) throw new ImageUploadError('UNSUPPORTED_TYPE')
}

// EXIF 방향은 브라우저가 반영해 디코딩한다 (createImageBitmap 기본값 imageOrientation: 'from-image')
async function decode(file) {
  try {
    return await createImageBitmap(file)
  } catch {
    throw new ImageUploadError('DECODE_FAILED')
  }
}

function toBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

// webp로 인코딩하고, 브라우저가 webp 인코딩을 못 하면(PNG로 돌려줌) 흰 배경 JPEG로 바꾼다
async function encode(bitmap, crop, width, height, quality) {
  const draw = (background) => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (background) {
      ctx.fillStyle = background
      ctx.fillRect(0, 0, width, height)
    }
    ctx.drawImage(bitmap, crop.x, crop.y, crop.w, crop.h, 0, 0, width, height)
    return canvas
  }
  const webp = await toBlob(draw(null), 'image/webp', quality)
  if (webp?.type === 'image/webp') return webp
  const jpeg = await toBlob(draw('#fff'), 'image/jpeg', quality)
  if (!jpeg) throw new ImageUploadError('DECODE_FAILED')
  return jpeg
}

async function encodeUnderLimit(bitmap, crop, width, height) {
  const first = await encode(bitmap, crop, width, height, MEMBER_QUALITY)
  if (first.size <= MEMBER_UPLOAD_MAX_SIZE) return first
  const second = await encode(bitmap, crop, width, height, MEMBER_RETRY_QUALITY)
  if (second.size <= MEMBER_UPLOAD_MAX_SIZE) return second
  throw new ImageUploadError('IMAGE_TOO_LARGE')
}

function checkMemberSource(file) {
  checkType(file)
  if (file.size > MEMBER_SOURCE_MAX_SIZE) throw new ImageUploadError('FILE_TOO_LARGE')
}

// 회원 게시글 사진: 긴 변 2048px 이하로 줄이고(키우지 않음) 다시 인코딩해 2MB 이하로 만든다
export async function prepareMemberImage(file) {
  checkMemberSource(file)
  const bitmap = await decode(file)
  try {
    const scale = Math.min(1, MEMBER_LONG_SIDE / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const blob = await encodeUnderLimit(bitmap, { x: 0, y: 0, w: bitmap.width, h: bitmap.height }, width, height)
    return { blob, width, height }
  } finally {
    bitmap.close?.()
  }
}

// 프로필 사진: 가운데를 정사각형으로 잘라 512×512로 만든다
export async function prepareProfileImage(file) {
  checkMemberSource(file)
  const bitmap = await decode(file)
  try {
    const side = Math.min(bitmap.width, bitmap.height)
    const crop = {
      x: Math.floor((bitmap.width - side) / 2),
      y: Math.floor((bitmap.height - side) / 2),
      w: side,
      h: side,
    }
    const blob = await encodeUnderLimit(bitmap, crop, PROFILE_SIZE, PROFILE_SIZE)
    return { blob, width: PROFILE_SIZE, height: PROFILE_SIZE }
  } finally {
    bitmap.close?.()
  }
}

// 관리자 포스터·공지 사진: 원본 그대로. 공지 본문 image 노드에 넣을 크기만 읽는다
export async function prepareAdminImage(file) {
  checkType(file)
  if (file.size > ADMIN_UPLOAD_MAX_SIZE) throw new ImageUploadError('ADMIN_FILE_TOO_LARGE')
  const bitmap = await decode(file)
  const { width, height } = bitmap
  bitmap.close?.()
  return { blob: file, width, height }
}

// 발급 → PUT → 완료 확인. 도메인 API에 넘길 공개 URL을 돌려준다
export async function uploadImage(blob, purpose) {
  const { uploadId, uploadUrl, headers } = await startUpload({ purpose, contentType: blob.type, size: blob.size })
  await putUploadObject(uploadUrl, headers, blob)
  const { url } = await completeUpload(uploadId)
  return url
}
