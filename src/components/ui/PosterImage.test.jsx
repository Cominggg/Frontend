import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import PosterImage from './PosterImage'

const SRC = 'https://img.comingg.com/concerts/posters/yoasobi.jpg'

function stubCached() {
  vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true)
  vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(600)
}

describe('PosterImage', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('받는 중이면 로딩 상태(aria-busy)로 표시', () => {
    render(<PosterImage src={SRC} alt="YOASOBI" />)

    expect(screen.getByRole('img', { name: 'YOASOBI' }).parentElement).toHaveAttribute('aria-busy', 'true')
  })

  it('load 이벤트가 오면 로딩 상태 해제', () => {
    render(<PosterImage src={SRC} alt="YOASOBI" />)
    const img = screen.getByRole('img', { name: 'YOASOBI' })

    fireEvent.load(img)

    expect(img.parentElement).toHaveAttribute('aria-busy', 'false')
  })

  it('마운트 시 이미 캐시된 이미지면 바로 표시', () => {
    stubCached()

    render(<PosterImage src={SRC} alt="YOASOBI" />)

    expect(screen.getByRole('img', { name: 'YOASOBI' }).parentElement).toHaveAttribute('aria-busy', 'false')
  })

  it('src가 바뀌면 다시 로딩 상태', () => {
    const { rerender } = render(<PosterImage src={SRC} alt="YOASOBI" />)
    fireEvent.load(screen.getByRole('img', { name: 'YOASOBI' }))

    rerender(<PosterImage src="https://img.comingg.com/concerts/posters/ado.jpg" alt="YOASOBI" />)

    expect(screen.getByRole('img', { name: 'YOASOBI' }).parentElement).toHaveAttribute('aria-busy', 'true')
  })

  it('error 이벤트가 오면 onError 호출', () => {
    const onError = vi.fn()
    render(<PosterImage src={SRC} alt="YOASOBI" onError={onError} />)

    fireEvent.error(screen.getByRole('img', { name: 'YOASOBI' }))

    expect(onError).toHaveBeenCalledTimes(1)
  })

  it('img 속성(loading·fetchPriority·decoding)을 그대로 전달', () => {
    render(<PosterImage src={SRC} alt="YOASOBI" loading="lazy" fetchPriority="high" decoding="async" />)
    const img = screen.getByRole('img', { name: 'YOASOBI' })

    expect(img).toHaveAttribute('src', SRC)
    expect(img).toHaveAttribute('loading', 'lazy')
    expect(img).toHaveAttribute('fetchpriority', 'high')
    expect(img).toHaveAttribute('decoding', 'async')
  })
})
