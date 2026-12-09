import { NodeViewWrapper } from '@tiptap/react'

import { imageFrameStyle } from './imageFrameStyle'
import styles from './PostImage.module.css'

// 올리는 중 자리표시 — 줄인 사진이 준비되면 그 미리보기(blob URL)를 흐리게 보여 준다
function ImageUploadingView({ node }) {
  const { width, height, previewSrc } = node.attrs

  return (
    <NodeViewWrapper className={styles.figure}>
      <div
        className={`${styles.frame} ${styles.uploading}`}
        style={imageFrameStyle(width, height)}
        role="status"
        aria-label="사진 올리는 중"
      >
        {previewSrc && <img src={previewSrc} alt="" className={`${styles.img} ${styles.preview}`} />}
        <span className={styles.spinner} aria-hidden="true" />
      </div>
    </NodeViewWrapper>
  )
}

export default ImageUploadingView
