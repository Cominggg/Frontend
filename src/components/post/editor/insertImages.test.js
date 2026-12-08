import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Editor } from '@tiptap/core'

import { prepareAdminImage, prepareMemberImage, uploadImage } from '@/utils/imageUpload'
import { ImageUploading } from './imageExtensions'
import { insertImages } from './insertImages'
import { postContentExtensions } from './postExtensions'

vi.mock('@/utils/imageUpload', () => ({
  prepareMemberImage: vi.fn(),
  prepareAdminImage: vi.fn(),
  uploadImage: vi.fn(),
  imageUploadErrorMessage: (error) => `오류:${error.message}`,
}))

let editor

const p = (text) => ({ type: 'paragraph', content: text ? [{ type: 'text', text }] : undefined })
const image = (src) => ({ type: 'image', attrs: { src, width: 10, height: 10 } })
const file = (name) => new File(['x'], name, { type: 'image/jpeg' })
const types = () => editor.getJSON().content.map((node) => node.type)

function createEditor(content) {
  editor = new Editor({ extensions: [...postContentExtensions, ImageUploading], content: { type: 'doc', content } })
  return editor
}

function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('URL', { ...URL, createObjectURL: vi.fn(() => 'blob:preview'), revokeObjectURL: vi.fn() })
  prepareMemberImage.mockImplementation(async (f) => ({ blob: f, width: 2048, height: 1536 }))
  prepareAdminImage.mockImplementation(async (f) => ({ blob: f, width: 4000, height: 3000 }))
  uploadImage.mockImplementation(async (blob) => `https://img.comingg.com/posts/${blob.name}`)
})

afterEach(() => {
  editor?.destroy()
  editor = undefined
  vi.unstubAllGlobals()
})

describe('insertImages', () => {
  it('고른 순서대로 현재 블록 뒤에 사진과 빈 문단을 넣음', async () => {
    createEditor([p('첫 줄'), p('둘째 줄')])
    editor.commands.setTextSelection(2)

    await insertImages(editor, [file('a.webp'), file('b.webp')], { purpose: 'POST' })

    expect(editor.getJSON().content).toEqual([
      p('첫 줄'),
      { type: 'image', attrs: { src: 'https://img.comingg.com/posts/a.webp', width: 2048, height: 1536 } },
      { type: 'paragraph' },
      { type: 'image', attrs: { src: 'https://img.comingg.com/posts/b.webp', width: 2048, height: 1536 } },
      { type: 'paragraph' },
      p('둘째 줄'),
    ])
    expect(uploadImage).toHaveBeenCalledWith(expect.any(File), 'POST')
  })

  it('올리는 동안 자리표시가 있고 끝나면 사진으로 바뀜', async () => {
    createEditor([p('글')])
    const upload = deferred()
    uploadImage.mockReturnValue(upload.promise)

    const done = insertImages(editor, [file('a.webp')], { purpose: 'POST' })
    await vi.waitFor(() => expect(uploadImage).toHaveBeenCalled())

    expect(types()).toEqual(['paragraph', 'imageUploading', 'paragraph'])
    expect(editor.getJSON().content[1].attrs).toMatchObject({ width: 2048, height: 1536, previewSrc: 'blob:preview' })

    upload.resolve('https://img.comingg.com/posts/a.webp')
    await done

    expect(types()).toEqual(['paragraph', 'image', 'paragraph'])
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview')
  })

  it('실패하면 자리표시와 빈 문단을 지우고 오류를 알림', async () => {
    createEditor([p('글')])
    uploadImage.mockRejectedValue(new Error('네트워크'))
    const onError = vi.fn()

    await insertImages(editor, [file('a.webp')], { purpose: 'POST', onError })

    expect(editor.getJSON().content).toEqual([p('글')])
    expect(onError).toHaveBeenCalledWith('오류:네트워크')
  })

  it('공지 사진이면 원본 그대로 NOTICE로 올림', async () => {
    createEditor([p('글')])

    await insertImages(editor, [file('a.png')], { purpose: 'NOTICE' })

    expect(prepareAdminImage).toHaveBeenCalled()
    expect(prepareMemberImage).not.toHaveBeenCalled()
    expect(uploadImage).toHaveBeenCalledWith(expect.any(File), 'NOTICE')
    expect(editor.getJSON().content[1].attrs).toMatchObject({ width: 4000, height: 3000 })
  })

  it('남은 장수를 넘게 고르면 앞의 사진만 넣고 알림', async () => {
    createEditor([...Array.from({ length: 8 }, (_, i) => image(`https://img.comingg.com/posts/${i}.webp`)), p('글')])
    const onError = vi.fn()

    await insertImages(editor, [file('a.webp'), file('b.webp'), file('c.webp')], { purpose: 'POST', onError })

    expect(uploadImage).toHaveBeenCalledTimes(2)
    expect(types().filter((t) => t === 'image')).toHaveLength(10)
    expect(onError).toHaveBeenCalledWith('사진은 10장까지 넣을 수 있어요. 앞의 2장만 넣었어요.')
  })

  it('이미 10장이면 넣지 않고 알림', async () => {
    createEditor(Array.from({ length: 10 }, (_, i) => image(`https://img.comingg.com/posts/${i}.webp`)))
    const onError = vi.fn()

    await insertImages(editor, [file('a.webp')], { purpose: 'POST', onError })

    expect(prepareMemberImage).not.toHaveBeenCalled()
    expect(onError).toHaveBeenCalledWith('사진은 10장까지 넣을 수 있어요.')
  })

  it('자리표시를 넣고 바꾸는 동작은 되돌리기 기록에 남지 않음', async () => {
    createEditor([p('글')])

    await insertImages(editor, [file('a.webp')], { purpose: 'POST' })
    editor.commands.undo()

    expect(types()).toEqual(['paragraph', 'image', 'paragraph'])
  })

  it('올리는 중 지운 자리표시를 업로드가 끝난 뒤 되돌리기로 되살려도 남지 않음', async () => {
    createEditor([p('글')])
    const upload = deferred()
    uploadImage.mockReturnValue(upload.promise)
    const done = insertImages(editor, [file('a.webp')], { purpose: 'POST' })
    await vi.waitFor(() => expect(uploadImage).toHaveBeenCalled())
    // [p('글')=0..3, 자리표시=3..4, 빈 문단]
    editor.chain().deleteRange({ from: 3, to: 4 }).run()
    expect(types()).not.toContain('imageUploading')

    upload.resolve('https://img.comingg.com/posts/a.webp')
    await done
    editor.commands.undo()

    expect(types()).not.toContain('imageUploading')
  })

  it('업로드가 진행 중일 때 되살린 자리표시는 그대로 두고 끝나면 사진으로 바꿈', async () => {
    createEditor([p('글')])
    const upload = deferred()
    uploadImage.mockReturnValue(upload.promise)
    const done = insertImages(editor, [file('a.webp')], { purpose: 'POST' })
    await vi.waitFor(() => expect(uploadImage).toHaveBeenCalled())
    editor.chain().deleteRange({ from: 3, to: 4 }).run()
    editor.commands.undo()
    expect(types()).toContain('imageUploading')

    upload.resolve('https://img.comingg.com/posts/a.webp')
    await done

    expect(types()).toEqual(['paragraph', 'image', 'paragraph'])
  })

  it('사진은 한 장씩 순서대로 줄임', async () => {
    createEditor([p('글')])
    const first = deferred()
    prepareMemberImage.mockImplementationOnce(() => first.promise)

    const done = insertImages(editor, [file('a.webp'), file('b.webp')], { purpose: 'POST' })
    await Promise.resolve()

    expect(prepareMemberImage).toHaveBeenCalledTimes(1)
    first.resolve({ blob: file('a.webp'), width: 10, height: 10 })
    await done
    expect(prepareMemberImage).toHaveBeenCalledTimes(2)
  })

  it('전송은 최대 2장만 함께 진행', async () => {
    createEditor([p('글')])
    const uploads = []
    uploadImage.mockImplementation(() => {
      const d = deferred()
      uploads.push(d)
      return d.promise
    })

    const done = insertImages(editor, [file('a.webp'), file('b.webp'), file('c.webp')], { purpose: 'POST' })
    await vi.waitFor(() => expect(uploads).toHaveLength(2))
    await new Promise((r) => setTimeout(r, 0))

    expect(uploads).toHaveLength(2)
    uploads[0].resolve('https://img.comingg.com/posts/a.webp')
    await vi.waitFor(() => expect(uploads).toHaveLength(3))
    uploads[1].resolve('https://img.comingg.com/posts/b.webp')
    uploads[2].resolve('https://img.comingg.com/posts/c.webp')
    await done
    expect(types().filter((t) => t === 'image')).toHaveLength(3)
  })

  it('줄이기에 실패한 사진만 빠지고 나머지는 계속 올림', async () => {
    createEditor([p('글')])
    const onError = vi.fn()
    prepareMemberImage.mockRejectedValueOnce(new Error('디코딩'))

    await insertImages(editor, [file('a.webp'), file('b.webp')], { purpose: 'POST', onError })

    expect(types()).toEqual(['paragraph', 'image', 'paragraph'])
    expect(onError).toHaveBeenCalledWith('오류:디코딩')
  })

  it('줄이는 중에 에디터가 사라지면 그 사진은 올리지 않고 남은 사진도 줄이지 않음', async () => {
    createEditor([p('글')])
    const first = deferred()
    prepareMemberImage.mockImplementationOnce(() => first.promise)

    const done = insertImages(editor, [file('a.webp'), file('b.webp'), file('c.webp')], { purpose: 'POST' })
    await vi.waitFor(() => expect(prepareMemberImage).toHaveBeenCalledTimes(1))
    editor.destroy()
    first.resolve({ blob: file('a.webp'), width: 10, height: 10 })
    await done

    expect(prepareMemberImage).toHaveBeenCalledTimes(1)
    expect(uploadImage).not.toHaveBeenCalled()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview')
  })

  it('전송 중에 에디터가 사라지면 다음 사진부터 줄이지 않음', async () => {
    createEditor([p('글')])
    const uploads = []
    uploadImage.mockImplementation(() => {
      const d = deferred()
      uploads.push(d)
      return d.promise
    })

    const done = insertImages(editor, [file('a.webp'), file('b.webp'), file('c.webp')], { purpose: 'POST' })
    await vi.waitFor(() => expect(uploads).toHaveLength(2))
    editor.destroy()
    uploads[0].resolve('https://img.comingg.com/posts/a.webp')
    uploads[1].resolve('https://img.comingg.com/posts/b.webp')
    await done

    expect(prepareMemberImage).toHaveBeenCalledTimes(2)
    expect(uploadImage).toHaveBeenCalledTimes(2)
  })

  describe('넣는 자리', () => {
    const ul = (...texts) => ({
      type: 'bulletList',
      content: texts.map((t) => ({ type: 'listItem', content: [p(t)] })),
    })
    const bq = (text) => ({ type: 'blockquote', content: [p(text)] })

    it('커서가 빈 문단에 있으면 그 문단 자리에 넣음', async () => {
      createEditor([p('첫 줄'), p(), p('끝')])
      editor.commands.setTextSelection(6)
      expect(editor.state.selection.$from.parent.type.name).toBe('paragraph')
      expect(editor.state.selection.$from.parent.content.size).toBe(0)

      await insertImages(editor, [file('a.webp')], { purpose: 'POST' })

      expect(types()).toEqual(['paragraph', 'image', 'paragraph', 'paragraph'])
      expect(editor.getJSON().content[3]).toEqual(p('끝'))
    })

    it('커서가 목록 안에 있으면 목록 전체 뒤에 넣음', async () => {
      createEditor([ul('하나', '둘'), p('끝')])
      editor.commands.setTextSelection(4)

      await insertImages(editor, [file('a.webp')], { purpose: 'POST' })

      expect(types()).toEqual(['bulletList', 'image', 'paragraph', 'paragraph'])
      expect(editor.getJSON().content[0].content).toHaveLength(2)
    })

    it('커서가 인용 안에 있으면 인용 전체 뒤에 넣음', async () => {
      createEditor([bq('인용'), p('끝')])
      editor.commands.setTextSelection(3)

      await insertImages(editor, [file('a.webp')], { purpose: 'POST' })

      expect(types()).toEqual(['blockquote', 'image', 'paragraph', 'paragraph'])
    })

    it('목록 안 빈 항목이어도 목록 전체 뒤에 넣음', async () => {
      createEditor([ul('하나', ''), p('끝')])
      editor.commands.setTextSelection(9)
      expect(editor.state.selection.$from.parent.type.name).toBe('paragraph')
      expect(editor.state.selection.$from.parent.content.size).toBe(0)

      await insertImages(editor, [file('a.webp')], { purpose: 'POST' })

      expect(types()).toEqual(['bulletList', 'image', 'paragraph', 'paragraph'])
    })
  })
})
