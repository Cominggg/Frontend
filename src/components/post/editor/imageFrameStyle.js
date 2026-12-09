// 본문 폭에 맞추되 원본보다 키우지 않고, width·height 비율로 자리를 먼저 잡는다 (post-content.md "표시 규칙")
export function imageFrameStyle(width, height) {
  if (!width || !height) return undefined
  return { maxWidth: `${width}px`, aspectRatio: `${width} / ${height}` }
}
