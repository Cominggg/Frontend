import api from './api'

// 이미지 업로드 (spec/api/uploads.md) — 발급 → R2에 직접 PUT → 완료 확인
export async function startUpload({ purpose, contentType, size }) {
  const { data } = await api.post('/uploads', { purpose, contentType, size })
  return data
}

export async function completeUpload(uploadId) {
  const { data } = await api.post(`/uploads/${uploadId}/complete`)
  return data
}

// presigned URL은 R2 주소라 api 인스턴스(baseURL·Authorization 헤더)를 쓰지 않는다.
// 서명된 헤더(headers의 Content-Type)만 붙이고, Content-Length는 브라우저가 본문 길이로 채운다
export async function putUploadObject(uploadUrl, headers, body) {
  const response = await fetch(uploadUrl, { method: 'PUT', headers, body })
  if (!response.ok) throw new Error(`R2 PUT failed: ${response.status}`)
}
