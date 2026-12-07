import { useState } from 'react'
import { NodeViewWrapper } from '@tiptap/react'

import { imageFrameStyle } from './imageFrameStyle'
import styles from './PostImage.module.css'

// 불러오지 못하면 같은 비율의 회색 박스 (post-content.md "표시 규칙")

function PostImageView({ node, editor, deleteNode, selected }) {
  const { src, width, height } = node.attrs
  const [failedSrc, setFailedSrc] = useState(null)
  const failed = failedSrc === src

  return (
    <NodeViewWrapper className={selected ? `${styles.figure} ${styles.selected}` : styles.figure}>
      <div className={styles.frame} style={imageFrameStyle(width, height)}>
        {failed ? (
          <div className={styles.failed} role="img" aria-label="불러오지 못한 사진" />
        ) : (
          <img
            src={src}
            alt="본문 사진"
            className={styles.img}
            loading="lazy"
            decoding="async"
            draggable={false}
            onError={() => setFailedSrc(src)}
          />
        )}
        {editor.isEditable && (
          <button
            type="button"
            className={styles.remove}
            onMouseDown={(e) => e.preventDefault()}
            onClick={deleteNode}
            aria-label="사진 삭제"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </NodeViewWrapper>
  )
}

export default PostImageView
