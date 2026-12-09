import { useState } from 'react'

import styles from './Avatar.module.css'

// 프로필 사진 (ux-policy.md "이미지 처리 정책") — 사진이 없거나 불러오지 못하면 닉네임 첫 글자,
// 닉네임이 없으면(탈퇴 회원) 기본 아이콘. 옆에 닉네임을 함께 쓰므로 읽기 보조 기술에는 숨긴다.
// size를 주면 지름(px)을 정하고, 주지 않으면 className이 크기를 정한다
function Avatar({ src, name, size, className }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const showImage = Boolean(src) && failedSrc !== src
  const style = size ? { width: size, height: size, fontSize: Math.round(size * 0.42) } : undefined
  const classes = [styles.avatar, !name && !showImage && styles.withdrawn, className].filter(Boolean).join(' ')

  return (
    <span className={classes} style={style} aria-hidden="true">
      {showImage ? (
        <img src={src} alt="" className={styles.img} loading="lazy" decoding="async" onError={() => setFailedSrc(src)} />
      ) : name ? (
        name.charAt(0)
      ) : (
        <svg width="60%" height="60%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      )}
    </span>
  )
}

export default Avatar
