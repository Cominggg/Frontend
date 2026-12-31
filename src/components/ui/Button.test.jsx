import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Button from './Button'
import styles from './Button.module.css'

describe('Button', () => {
  it('variant를 주지 않으면 ink 변형과 md 크기', () => {
    render(<Button>확인</Button>)

    const button = screen.getByRole('button', { name: '확인' })
    expect(button).toHaveClass(styles.btn, styles.ink, styles.md)
  })

  it.each(['primary', 'outline', 'onStage', 'translucent'])('%s 변형 클래스를 붙인다', (variant) => {
    render(<Button variant={variant}>예매</Button>)

    expect(screen.getByRole('button', { name: '예매' })).toHaveClass(styles[variant])
  })

  it('size와 className을 함께 붙인다', () => {
    render(<Button size="sm" className="extra">저장</Button>)

    expect(screen.getByRole('button', { name: '저장' })).toHaveClass(styles.sm, 'extra')
  })

  it('클릭하면 onClick 호출', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button onClick={onClick}>확인</Button>)

    await user.click(screen.getByRole('button', { name: '확인' }))

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('disabled면 비활성화되고 onClick을 호출하지 않는다', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    render(<Button disabled onClick={onClick}>확인</Button>)

    const button = screen.getByRole('button', { name: '확인' })
    await user.click(button)

    expect(button).toBeDisabled()
    expect(onClick).not.toHaveBeenCalled()
  })
})
