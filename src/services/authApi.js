import api from './api'

export async function getMe() {
  const { data } = await api.get('/auth/me')
  return data
}

export async function updateMe({ nickname }) {
  const { data } = await api.put('/auth/me', new URLSearchParams({ nickname }), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
  return data
}

export async function withdraw() {
  await api.delete('/auth/withdraw')
}

export async function register(body) {
  const { data } = await api.post('/auth/register', body)
  return data
}

export async function updateMarketing(agreedMarketing) {
  await api.patch('/auth/me/marketing', { agreedMarketing })
}

export async function checkNickname(nickname) {
  const { data } = await api.get('/auth/check-nickname', { params: { nickname } })
  return data
}

export async function devLogin(nickname, role) {
  const { data } = await api.post('/dev/login', { nickname, role })
  return data
}

// 프로필 사진 — purpose=PROFILE 업로드의 complete url을 연결한다. 응답은 GET /auth/me와 같은 구조
export async function setProfileImage(imageUrl) {
  const { data } = await api.put('/auth/me/profile-image', { imageUrl })
  return data
}

export async function deleteProfileImage() {
  const { data } = await api.delete('/auth/me/profile-image')
  return data
}
