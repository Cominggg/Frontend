import { useLayoutEffect, useRef, useState } from 'react'

import styles from './PosterImage.module.css'

// 받는 동안은 이미지를 숨기고 shimmer를 보여 줄 단위로 그려지는 모습을 가린다.
// 이미 캐시된 이미지는 재방문 깜빡임이 없도록 스켈레톤·페이드 없이 바로 보인다.
// onError는 그대로 넘긴다: 호출부가 플레이스홀더로 바꿔 이 컴포넌트를 언마운트해야 shimmer가 멈춘다.
function PosterImage({ src, ...imgProps }) {
  const imgRef = useRef(null)
  const [loadedSrc, setLoadedSrc] = useState(null)
  const loaded = loadedSrc === src

  // 첫 paint 전에 loaded로 바뀌므로 opacity 0이 그려지지 않아 페이드도 걸리지 않는다
  useLayoutEffect(() => {
    const img = imgRef.current
    if (img.complete && img.naturalWidth > 0) setLoadedSrc(src)
  }, [src])

  return (
    <span className={`${styles.root} ${loaded ? styles.fadeIn : styles.loading}`} aria-busy={!loaded}>
      <img ref={imgRef} src={src} {...imgProps} onLoad={() => setLoadedSrc(src)} />
    </span>
  )
}

export default PosterImage
