import { Node, mergeAttributes } from '@tiptap/core'
import { Fragment, Slice } from '@tiptap/pm/model'
import { Plugin } from '@tiptap/pm/state'
import { ReactNodeViewRenderer } from '@tiptap/react'

import { POST_IMAGE_MAX_COUNT } from '@/constants/post'
import ImageUploadingView from './ImageUploadingView'
import PostImageView from './PostImageView'

// 본문 사진 (spec/client/post-content.md "사진") — attrs는 src·width·height만 둔다.
// 올리는 중인 사진은 저장 스키마에 없는 imageUploading 노드로 자리를 잡고, 끝나면 image로 바꾼다

export const isImageNode = (node) => node.type.name === 'image' || node.type.name === 'imageUploading'

const intAttr = (name) => ({
  default: null,
  parseHTML: (element) => {
    const value = Number(element.getAttribute(name))
    return Number.isInteger(value) && value > 0 ? value : null
  },
})

// 사진은 최상위에만 온다
export function countImages(doc) {
  let count = 0
  doc.forEach((node) => {
    if (isImageNode(node)) count += 1
  })
  return count
}

// 같은 에디터에서 복사해 붙여넣은 사진은 src가 겹쳐 BE가 거부하므로 뺀다(잘라내기는 원본이 없어 통과).
// 10장을 넘는 사진과 올리는 중 자리표시도 뺀다. 나머지 내용과 서식은 그대로 둔다
export function filterPastedImages(slice, doc, selection = null) {
  // 붙여넣기로 지워질 선택 범위 안의 사진은 본문에 남지 않으므로 중복·장수 계산에서 뺀다
  const from = selection?.from ?? 0
  const to = selection?.to ?? 0
  const srcs = new Set()
  let count = 0
  doc.forEach((node, offset) => {
    if (!isImageNode(node)) return
    if (offset >= from && offset + node.nodeSize <= to) return
    if (node.type.name === 'image') srcs.add(node.attrs.src)
    count += 1
  })
  const kept = []
  const keptIndexes = []
  slice.content.forEach((node, _offset, index) => {
    if (node.type.name === 'imageUploading') return
    if (node.type.name === 'image') {
      if (srcs.has(node.attrs.src) || count >= POST_IMAGE_MAX_COUNT) return
      srcs.add(node.attrs.src)
      count += 1
    }
    kept.push(node)
    keptIndexes.push(index)
  })
  if (kept.length === slice.content.childCount) return slice
  // 첫·마지막 노드가 남았으면 원래 열린 깊이를 유지하고, 빠졌으면 새 끝 노드는 닫힌 노드다
  const openStart = keptIndexes[0] === 0 ? slice.openStart : 0
  const openEnd = keptIndexes.at(-1) === slice.content.childCount - 1 ? slice.openEnd : 0
  return new Slice(Fragment.fromArray(kept), openStart, openEnd)
}

function sliceHasImage(slice) {
  let found = false
  slice.content.descendants((node) => {
    if (isImageNode(node)) found = true
    return !found
  })
  return found
}

export const PostImage = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: false,

  addAttributes() {
    return {
      src: { default: null },
      width: intAttr('width'),
      height: intAttr('height'),
    }
  },

  // 이 에디터가 만든 HTML(복사한 사진)만 다시 사진으로 읽는다. 외부 <img>는 일반 텍스트 붙여넣기로 사라진다
  parseHTML() {
    return [{ tag: 'img[data-post-image]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return ['img', mergeAttributes(HTMLAttributes, { 'data-post-image': '' })]
  },

  addNodeView() {
    return ReactNodeViewRenderer(PostImageView)
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          transformPasted: (slice, view) => filterPastedImages(slice, view.state.doc, view.state.selection),
          // 밖에서 끌어다 놓은 파일·사진은 넣지 않는다
          handleDrop: (view, event, slice, moved) => {
            if (moved) return false
            return (event.dataTransfer?.files?.length ?? 0) > 0 || sliceHasImage(slice)
          },
        },
      }),
    ]
  },
})

// 진행 중인 업로드. 여기 없는 uploadId의 자리표시는 끝날 업로드가 없는 것이다
// (업로드 중 사용자가 자리표시를 지웠다가, 업로드가 끝난 뒤 되돌리기로 되살린 경우)
const activeUploads = new Set()

export function startUploadTracking(uploadId) {
  activeUploads.add(uploadId)
}

export function finishUploadTracking(uploadId) {
  activeUploads.delete(uploadId)
}

// 작성 화면 전용 — 저장되는 본문에는 남지 않는다 (올리는 중엔 등록 버튼을 막는다)
export const ImageUploading = Node.create({
  name: 'imageUploading',
  group: 'block',
  atom: true,
  selectable: false,
  draggable: false,

  addAttributes() {
    return {
      uploadId: { default: null },
      width: { default: null },
      height: { default: null },
      previewSrc: { default: null },
    }
  },

  parseHTML() {
    return []
  },

  renderHTML() {
    return ['div', { 'data-image-uploading': '' }]
  },

  addNodeView() {
    return ReactNodeViewRenderer(ImageUploadingView)
  },

  // 끝날 업로드가 없는 자리표시는 남기지 않는다. 남으면 등록 버튼이 계속 막힌다
  addProseMirrorPlugins() {
    return [
      new Plugin({
        appendTransaction: (transactions, _oldState, newState) => {
          if (!transactions.some((tr) => tr.docChanged)) return null
          const stale = []
          newState.doc.forEach((node, offset) => {
            if (node.type.name === 'imageUploading' && !activeUploads.has(node.attrs.uploadId)) {
              stale.push({ from: offset, to: offset + node.nodeSize })
            }
          })
          if (stale.length === 0) return null
          const tr = newState.tr
          stale.reverse().forEach(({ from, to }) => tr.delete(from, to))
          return tr.setMeta('addToHistory', false)
        },
      }),
    ]
  },
})

export function hasUploadingImage(contentJson) {
  return Boolean(contentJson?.content?.some((node) => node.type === 'imageUploading'))
}
