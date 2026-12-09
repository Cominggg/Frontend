import { POST_IMAGE_MAX_COUNT } from '@/constants/post'
import {
  imageUploadErrorMessage,
  prepareAdminImage,
  prepareMemberImage,
  uploadImage,
} from '@/utils/imageUpload'
import { countImages, finishUploadTracking, startUploadTracking } from './imageExtensions'

// 자리표시를 넣고 바꾸는 트랜잭션은 되돌리기 기록에 남기지 않는다.
// 되돌리기로 자리표시가 되살아나면 끝나지 않는 업로드가 남아 등록 버튼이 계속 막히기 때문이다
function dispatch(editor, build) {
  if (editor.isDestroyed) return
  const tr = editor.state.tr
  if (build(tr) === false) return
  tr.setMeta('addToHistory', false)
  editor.view.dispatch(tr)
}

function findPlaceholder(doc, uploadId) {
  let found = null
  doc.forEach((node, offset) => {
    if (node.type.name === 'imageUploading' && node.attrs.uploadId === uploadId) found = { node, pos: offset }
  })
  return found
}

// 넣을 자리 (post-content.md "사진 넣기") — 커서가 있는 최상위 블록(목록·인용이면 그 전체) 바로 뒤.
// 커서가 최상위 빈 문단에 있으면 그 문단 자리. 사진·언급 카드를 선택 중이면 그 뒤
function insertRange(selection) {
  const { $from } = selection
  if ($from.depth === 0) return { from: selection.to, to: selection.to }
  const top = $from.node(1)
  if (top.type.name === 'paragraph' && top.content.size === 0) return { from: $from.before(1), to: $from.after(1) }
  const after = $from.after(1)
  return { from: after, to: after }
}

function updatePlaceholder(editor, uploadId, attrs) {
  dispatch(editor, (tr) => {
    const target = findPlaceholder(tr.doc, uploadId)
    if (!target) return false
    tr.setNodeMarkup(target.pos, undefined, { ...target.node.attrs, ...attrs })
  })
}

function replacePlaceholder(editor, uploadId, imageAttrs) {
  dispatch(editor, (tr) => {
    const target = findPlaceholder(tr.doc, uploadId)
    if (!target) return false
    tr.replaceWith(target.pos, target.pos + target.node.nodeSize, editor.schema.nodes.image.create(imageAttrs))
  })
}

// 실패하면 자리표시와, 함께 넣은 빈 문단(아직 비어 있으면)을 지운다
function removePlaceholder(editor, uploadId) {
  dispatch(editor, (tr) => {
    const target = findPlaceholder(tr.doc, uploadId)
    if (!target) return false
    let end = target.pos + target.node.nodeSize
    const next = tr.doc.nodeAt(end)
    if (next?.type.name === 'paragraph' && next.content.size === 0) end += next.nodeSize
    tr.delete(target.pos, end)
  })
}

// 줄이기(디코딩·canvas)는 메모리를 많이 써서 한 장씩 한다. 전송만 이만큼 함께 돌린다
const UPLOAD_CONCURRENCY = 2

// 회원 사진은 줄이고 다시 인코딩(메타데이터 제거), 공지 사진(관리자)은 원본 그대로
async function prepareOne(editor, file, uploadId, purpose) {
  const prepare = purpose === 'NOTICE' ? prepareAdminImage : prepareMemberImage
  const prepared = await prepare(file)
  const previewSrc = URL.createObjectURL(prepared.blob)
  updatePlaceholder(editor, uploadId, { width: prepared.width, height: prepared.height, previewSrc })
  return { ...prepared, previewSrc }
}

async function uploadPrepared(editor, uploadId, purpose, { blob, width, height }) {
  const src = await uploadImage(blob, purpose)
  replacePlaceholder(editor, uploadId, { src, width, height })
}

// "사진 넣기" (post-content.md) — 고른 순서대로 넣고(자리는 insertRange), 사진마다 빈 문단을 붙인다.
// 남은 장수를 넘는 사진은 넣지 않는다. 오류 문구는 onError로 알린다
export async function insertImages(editor, files, { purpose, onError }) {
  const remaining = POST_IMAGE_MAX_COUNT - countImages(editor.state.doc)
  if (remaining <= 0) {
    onError?.(`사진은 ${POST_IMAGE_MAX_COUNT}장까지 넣을 수 있어요.`)
    return
  }
  const picked = files.slice(0, remaining)
  if (files.length > remaining) {
    onError?.(`사진은 ${POST_IMAGE_MAX_COUNT}장까지 넣을 수 있어요. 앞의 ${remaining}장만 넣었어요.`)
  }

  const uploadIds = picked.map(() => crypto.randomUUID())
  uploadIds.forEach(startUploadTracking)
  const { schema } = editor
  dispatch(editor, (tr) => {
    const nodes = uploadIds.flatMap((uploadId) => [
      schema.nodes.imageUploading.create({ uploadId }),
      schema.nodes.paragraph.create(),
    ])
    const { from, to } = insertRange(tr.selection)
    tr.replaceWith(from, to, nodes)
  })

  const errors = []
  const inFlight = new Set()
  const fail = (uploadId, error) => {
    removePlaceholder(editor, uploadId)
    errors.push(imageUploadErrorMessage(error))
  }

  // 에디터가 사라졌으면(글쓰기 화면을 떠남) 남은 사진은 줄이지도 올리지도 않는다
  const stopIfDestroyed = (fromIndex) => {
    if (!editor.isDestroyed) return false
    uploadIds.slice(fromIndex).forEach(finishUploadTracking)
    return true
  }

  for (const [i, file] of picked.entries()) {
    const uploadId = uploadIds[i]
    if (stopIfDestroyed(i)) break
    let prepared
    try {
      prepared = await prepareOne(editor, file, uploadId, purpose)
    } catch (error) {
      fail(uploadId, error)
      finishUploadTracking(uploadId)
      continue
    }
    if (stopIfDestroyed(i)) {
      URL.revokeObjectURL(prepared.previewSrc)
      break
    }
    const task = uploadPrepared(editor, uploadId, purpose, prepared)
      .catch((error) => fail(uploadId, error))
      .finally(() => {
        finishUploadTracking(uploadId)
        URL.revokeObjectURL(prepared.previewSrc)
        inFlight.delete(task)
      })
    inFlight.add(task)
    if (inFlight.size >= UPLOAD_CONCURRENCY) await Promise.race(inFlight)
  }
  await Promise.all(inFlight)

  if (errors.length > 0) onError?.(errors[0])
}
