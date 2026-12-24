import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ROUTES } from './routes'

// vercel.json rewrite에 없는 경로는 404.html이 404 상태로 서빙돼 화면은 떠도 구글 색인에서 빠진다.
// 라우트를 추가하고 rewrite를 빠뜨리면 눈에 띄지 않으므로 여기서 잡는다.
const { rewrites } = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../vercel.json'), 'utf-8'))
const spaSources = rewrites.filter(({ destination }) => destination === '/index.html').map(({ source }) => source)

// shortcut: :param·:param* 두 형태만 변환한다. vercel.json에 다른 패턴 문법을 쓰면 이 변환도 확장할 것
function toRegExp(source) {
  const pattern = source.replace(/\/:\w+\*/g, '(?:/.*)?').replace(/:\w+/g, '[^/]+')
  return new RegExp(`^${pattern}$`)
}

describe('vercel.json rewrites', () => {
  const paths = Object.values(ROUTES).map((route) => (typeof route === 'function' ? route('1') : route))

  it.each(paths)('%s 경로가 SPA rewrite에 포함된다', (path) => {
    expect(spaSources.some((source) => toRegExp(source).test(path))).toBe(true)
  })

  it('라우트가 아닌 경로는 rewrite에 걸리지 않는다', () => {
    expect(spaSources.some((source) => toRegExp(source).test('/no-such-page'))).toBe(false)
  })
})
