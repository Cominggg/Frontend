import { Extension } from '@tiptap/core'
import Suggestion from '@tiptap/suggestion'
import { createRoot } from 'react-dom/client'

import { filterFormatOptions } from './mentionSearch'
import SlashCommandMenu from './SlashCommandMenu'

const FORMAT_APPLIERS = {
  heading2: (chain) => chain.setNode('heading', { level: 2 }),
  heading3: (chain) => chain.setNode('heading', { level: 3 }),
  bulletList: (chain) => chain.toggleBulletList(),
  orderedList: (chain) => chain.toggleOrderedList(),
  blockquote: (chain) => chain.toggleBlockquote(),
}

function renderSlashMenu() {
  let root
  let container
  let unmount
  const menuRef = { current: null }

  return {
    onStart: (props) => {
      container = document.createElement('div')
      root = createRoot(container)
      root.render(<SlashCommandMenu ref={menuRef} items={props.items} command={props.command} />)
      unmount = props.mount(container)
    },
    onUpdate: (props) => {
      root.render(<SlashCommandMenu ref={menuRef} items={props.items} command={props.command} />)
    },
    onKeyDown: (props) => menuRef.current?.onKeyDown(props) ?? false,
    onExit: () => {
      unmount?.()
      root?.unmount()
    },
  }
}

// '/' 메뉴 — 서식과 사진. 공연·아티스트·음악 태그는 '@'(mentionTag)로 넣는다.
// 사진 항목은 canInsertImage()가 true일 때만 보이고, 고르면 onPickImage()로 파일 선택을 연다
const SlashCommand = Extension.create({
  name: 'slashCommand',

  addOptions() {
    return {
      canInsertImage: () => false,
      onPickImage: () => {},
    }
  },

  addProseMirrorPlugins() {
    const { canInsertImage, onPickImage } = this.options
    return [
      Suggestion({
        editor: this.editor,
        char: '/',
        startOfLine: false,
        items: ({ query }) => filterFormatOptions(query, { image: canInsertImage() }),
        render: renderSlashMenu,
        command: ({ editor, range, props }) => {
          const chain = editor.chain().focus().deleteRange(range)
          if (props.format === 'image') {
            chain.run()
            onPickImage()
            return
          }
          FORMAT_APPLIERS[props.format](chain).run()
        },
      }),
    ]
  },
})

export default SlashCommand
