import api from './api'

export async function getAdminArtist(id) {
  const { data } = await api.get(`/admin/artists/${id}`)
  return data
}

export async function updateArtist(id, body) {
  await api.put(`/admin/artists/${id}`, body)
}

export async function getAdminConcert(id) {
  const { data } = await api.get(`/admin/concerts/${id}`)
  return data
}

export async function createConcert(body) {
  const { data } = await api.post('/admin/concerts', body)
  return data
}

export async function updateConcert(id, body) {
  await api.put(`/admin/concerts/${id}`, body)
}

export async function updateConcertState(id, body) {
  await api.put(`/admin/concerts/${id}/state`, body)
}

export async function getInquiries(params) {
  const { data } = await api.get('/admin/inquiries', { params })
  return data
}

export async function getInquiry(id) {
  const { data } = await api.get(`/admin/inquiries/${id}`)
  return data
}

export async function updateInquiryStatus(id, body) {
  const { data } = await api.patch(`/admin/inquiries/${id}/status`, body)
  return data
}

export async function getReports(params) {
  const { data } = await api.get('/admin/reports', { params })
  return data
}

export async function getReport(id) {
  const { data } = await api.get(`/admin/reports/${id}`)
  return data
}

export async function updateReportStatus(id, body) {
  const { data } = await api.patch(`/admin/reports/${id}/status`, body)
  return data
}

export async function searchUsers(params) {
  const { data } = await api.get('/admin/users', { params })
  return data
}

// body: { days: 7 | 30 | null(영구), reason, detail? }
export async function suspendUser(id, body) {
  await api.post(`/admin/users/${id}/suspension`, body)
}

export async function liftSuspension(id) {
  await api.delete(`/admin/users/${id}/suspension`)
}

export async function withdrawUser(id) {
  await api.delete(`/admin/users/${id}`)
}

export async function deleteUserProfileImage(id) {
  await api.delete(`/admin/users/${id}/profile-image`)
}

export async function getAdminNotices(params) {
  const { data } = await api.get('/admin/notices', { params })
  return data
}

export async function getAdminNotice(id) {
  const { data } = await api.get(`/admin/notices/${id}`)
  return data
}

export async function createNotice(body) {
  const { data } = await api.post('/admin/notices', body)
  return data
}

export async function updateNotice(id, body) {
  const { data } = await api.patch(`/admin/notices/${id}`, body)
  return data
}

export async function deleteNotice(id) {
  await api.delete(`/admin/notices/${id}`)
}

// PENDING 공연 검토
export async function getPendingConcerts(params) {
  const { data } = await api.get('/admin/concerts/pending', { params })
  return data
}

// EXCLUDED 공연 목록
export async function getExcludedConcerts(params) {
  const { data } = await api.get('/admin/concerts/excluded', { params })
  return data
}

// DB 아티스트 검색 (별칭 포함 부분 일치, EXCLUDED 아티스트 지정용)
export async function searchDbArtists(name, params) {
  const { data } = await api.get('/admin/artists', { params: { name, ...params } })
  return data
}

export async function approveConcert(id, body = {}) {
  await api.put(`/admin/concerts/${id}/approve`, body)
}

export async function rejectConcert(id) {
  await api.put(`/admin/concerts/${id}/reject`)
}

export async function addConcertArtist(concertId, artistId) {
  await api.post(`/admin/concerts/${concertId}/artists`, { artistId })
}

export async function removeConcertArtist(concertId, artistId) {
  await api.delete(`/admin/concerts/${concertId}/artists/${artistId}`)
}

export async function addConcertCandidate(concertId, artistId) {
  await api.post(`/admin/concerts/${concertId}/candidates`, { artistId })
}

export async function removeConcertCandidate(concertId, artistId) {
  await api.delete(`/admin/concerts/${concertId}/candidates/${artistId}`)
}

// 파이프라인 트리거
export async function triggerArtistCollect(mbid) {
  const { data } = await api.post('/admin/data/collect/artists', { mbid })
  return data
}

export async function triggerConcertCollect(kopisId) {
  const { data } = await api.post('/admin/data/collect/concerts', { kopisId })
  return data
}

export async function triggerArtistReleasesCollect(artistId) {
  await api.post(`/admin/data/collect/artists/${artistId}/releases`)
}

export async function triggerConcertSetlistCollect(concertId) {
  const { data } = await api.post(`/admin/data/collect/concerts/${concertId}/setlist`)
  return data
}

// 정책(약관·개인정보처리방침) 새 버전 등록 — 등록 트랜잭션 커밋 후 변경 이메일 고지 배치 자동 트리거
export async function registerPolicy(body) {
  const { data } = await api.post('/admin/policies', body)
  return data
}

// 파이프라인 검색
export async function searchMbArtists(query) {
  const { data } = await api.get('/admin/data/search/artists', { params: { name: query } })
  return data
}

export async function searchKopisConcerts(query) {
  const { data } = await api.get('/admin/data/search/concerts', { params: { title: query } })
  return data
}
