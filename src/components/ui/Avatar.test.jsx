import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Avatar from './Avatar'

const SRC = 'https://img.comingg.com/profiles/2026/12/a.webp'

describe('Avatar', () => {
  it('사진이 있으면 사진을 표시하고 이니셜은 없음', () => {
    const { container } = render(<Avatar src={SRC} name="요네즈러버" size={24} />)

    expect(container.querySelector('img')).toHaveAttribute('src', SRC)
    expect(screen.queryByText('요')).not.toBeInTheDocument()
  })

  it('사진이 없으면 닉네임 첫 글자 표시', () => {
    const { container } = render(<Avatar src={null} name="요네즈러버" size={24} />)

    expect(screen.getByText('요')).toBeInTheDocument()
    expect(container.querySelector('img')).toBeNull()
  })

  it('사진을 불러오지 못하면 닉네임 첫 글자로 바꿈', () => {
    const { container } = render(<Avatar src={SRC} name="요네즈러버" size={24} />)

    fireEvent.error(container.querySelector('img'))

    expect(screen.getByText('요')).toBeInTheDocument()
  })

  it('닉네임이 없으면(탈퇴 회원) 기본 아이콘 표시', () => {
    const { container } = render(<Avatar src={null} name={null} size={24} />)

    expect(container.querySelector('svg')).toBeInTheDocument()
    expect(container.firstChild).toHaveTextContent('')
  })

  it('보조 기술에는 숨김', () => {
    const { container } = render(<Avatar src={null} name="요네즈러버" size={24} />)

    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true')
  })
})
