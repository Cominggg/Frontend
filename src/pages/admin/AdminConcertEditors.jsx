import { useRef, useState } from 'react'

import { IMAGE_ACCEPT, imageUploadErrorMessage, prepareAdminImage, uploadImage } from '@/utils/imageUpload'
import { toKopisHttpsUrl } from '@/utils/kopis'
import styles from './AdminFormPage.module.css'
import concertStyles from './AdminConcertFormPage.module.css'

function resizeIds(ids, length) {
  if (ids.length > length) return ids.slice(0, length)
  return [...ids, ...Array.from({ length: length - ids.length }, () => crypto.randomUUID())]
}

// 공연 포스터 — 관리자가 고른 파일을 원본 그대로(10MB 이하) CONCERT_POSTER로 올리고 공개 URL을 넘긴다.
// 외부 URL은 받지 않는다 (admin.md "포스터 URL 규칙"). 삭제는 빈 문자열
export function PosterUploadField({ value, onChange, onUploadingChange }) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [failedUrl, setFailedUrl] = useState(null)
  const fileInputRef = useRef(null)

  function setBusy(busy) {
    setUploading(busy)
    onUploadingChange?.(busy)
  }

  async function handleFile(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const { blob } = await prepareAdminImage(file)
      onChange(await uploadImage(blob, 'CONCERT_POSTER'))
    } catch (err) {
      setError(imageUploadErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={concertStyles.posterField}>
      {value && failedUrl !== value ? (
        <img
          src={toKopisHttpsUrl(value)}
          alt="포스터 미리보기"
          className={concertStyles.posterPreview}
          onError={() => setFailedUrl(value)}
        />
      ) : (
        <div className={concertStyles.posterPreviewEmpty}>{value ? '불러오지 못함' : '포스터 없음'}</div>
      )}
      <div className={concertStyles.posterActions}>
        <button
          type="button"
          className={concertStyles.bookingAddBtn}
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
        >
          {uploading ? '올리는 중...' : value ? '포스터 바꾸기' : '포스터 올리기'}
        </button>
        {value && (
          <button type="button" className={concertStyles.bookingAddBtn} onClick={() => onChange('')} disabled={uploading}>
            포스터 삭제
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept={IMAGE_ACCEPT}
          hidden
          aria-label="포스터 파일 선택"
          onChange={handleFile}
        />
        <span className={styles.fieldHint}>JPG·PNG·WEBP, 10MB 이하. 원본 그대로 올립니다.</span>
        {error && <span className={styles.errorMsg} role="alert">{error}</span>}
      </div>
    </div>
  )
}

export function BookingLinksEditor({ links, onChange }) {
  const [ids, setIds] = useState(() => links.map(() => crypto.randomUUID()))

  if (ids.length !== links.length) {
    setIds(resizeIds(ids, links.length))
  }

  function add() {
    setIds([...ids, crypto.randomUUID()])
    onChange([...links, { name: '', url: '' }])
  }
  function remove(i) {
    setIds(ids.filter((_, idx) => idx !== i))
    onChange(links.filter((_, idx) => idx !== i))
  }
  function update(i, key, value) {
    onChange(links.map((l, idx) => idx === i ? { ...l, [key]: value } : l))
  }

  return (
    <div className={concertStyles.bookingLinks}>
      {links.map((link, i) => (
        <div key={ids[i]} className={concertStyles.bookingLinkRow}>
          <input
            type="text"
            className={styles.input}
            placeholder="예매처 이름 (예: 인터파크)"
            value={link.name}
            onChange={(e) => update(i, 'name', e.target.value)}
          />
          <input
            type="url"
            className={styles.input}
            placeholder="https://..."
            value={link.url}
            onChange={(e) => update(i, 'url', e.target.value)}
          />
          <button type="button" className={concertStyles.bookingRemoveBtn} onClick={() => remove(i)} aria-label="삭제">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      ))}
      <button type="button" className={concertStyles.bookingAddBtn} onClick={add}>
        + 예매처 추가
      </button>
    </div>
  )
}
