import * as React from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Banner } from '@/components/ui/banner'
import { Inbox, useLocalInbox, type InboxItem } from '@/components/ui/inbox'
import { TagInput } from '@/components/ui/tag-input'

function ControlledTags(props: Partial<React.ComponentProps<typeof TagInput>> & { initial?: string[] }) {
  const { initial = [], ...rest } = props
  const [tags, setTags] = React.useState(initial)
  return (
    <>
      <TagInput aria-label="Tags" value={tags} onValueChange={setTags} {...rest} />
      <output data-testid="tags">{tags.join('|')}</output>
    </>
  )
}

describe('TagInput', () => {
  it('adds on Enter and comma, trims, dedupes case-insensitively and reports rejects', async () => {
    const user = userEvent.setup()
    const onReject = vi.fn()
    render(<ControlledTags onReject={onReject} />)
    const input = screen.getByLabelText('Tags')

    await user.type(input, '  alpha {Enter}beta,ALPHA{Enter}')
    expect(screen.getByTestId('tags').textContent).toBe('alpha|beta')
    expect(onReject).toHaveBeenCalledWith('ALPHA', 'Already added')
    expect(input).toHaveValue('')
  })

  it('splits pasted lists and respects max', async () => {
    const user = userEvent.setup()
    const onReject = vi.fn()
    render(<ControlledTags max={3} onReject={onReject} />)
    const input = screen.getByLabelText('Tags')
    await user.click(input)
    await user.paste('a@x.io, b@x.io\nc@x.io;d@x.io')
    expect(screen.getByTestId('tags').textContent).toBe('a@x.io|b@x.io|c@x.io')
    expect(onReject).toHaveBeenCalledWith('d@x.io', 'Up to 3 tags')
  })

  it('runs validate and normalize before accepting', async () => {
    const user = userEvent.setup()
    const onReject = vi.fn()
    render(
      <ControlledTags
        normalize={(t) => t.trim().toLowerCase()}
        validate={(t) => (t.includes('@') ? null : 'Not an email')}
        onReject={onReject}
      />
    )
    await user.type(screen.getByLabelText('Tags'), 'Ops@Corp.io{Enter}nope{Enter}')
    expect(screen.getByTestId('tags').textContent).toBe('ops@corp.io')
    expect(onReject).toHaveBeenCalledWith('nope', 'Not an email')
  })

  it('needs two Backspaces on an empty input to remove the last tag, and commits on blur', async () => {
    const user = userEvent.setup()
    render(<ControlledTags initial={['one', 'two']} />)
    const input = screen.getByLabelText('Tags')
    await user.click(input)
    await user.keyboard('{Backspace}')
    expect(screen.getByTestId('tags').textContent).toBe('one|two')
    await user.keyboard('{Backspace}')
    expect(screen.getByTestId('tags').textContent).toBe('one')

    await user.type(input, 'three')
    await user.tab()
    expect(screen.getByTestId('tags').textContent).toBe('one|three')
  })

  it('removes a tag from its chip button', async () => {
    const user = userEvent.setup()
    render(<ControlledTags initial={['keep', 'drop']} />)
    await user.click(screen.getByRole('button', { name: 'Remove drop' }))
    expect(screen.getByTestId('tags').textContent).toBe('keep')
  })
})

const SEED: InboxItem[] = [
  { id: 'a', group: 'Today', title: 'Deploy done', time: '1m', read: false },
  { id: 'b', group: 'Today', title: 'Mentioned you', time: '5m', read: false },
  { id: 'c', group: 'Earlier', title: 'Weekly report', time: 'Sun', read: true },
]

function InboxHarness({ onOpen }: { onOpen?: (item: InboxItem) => void }) {
  const inbox = useLocalInbox(SEED, onOpen)
  return (
    <Inbox.Provider state={inbox.state} actions={inbox.actions}>
      <div data-testid="unread">
        <Inbox.UnreadBadge />
      </div>
      <Inbox.Header>
        <Inbox.MarkAllRead />
      </Inbox.Header>
      <Inbox.Filter />
      <Inbox.List />
    </Inbox.Provider>
  )
}

describe('Inbox', () => {
  it('counts unread, opens (and marks read), toggles read, dismisses and filters', async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()
    render(<InboxHarness onOpen={onOpen} />)
    expect(screen.getByTestId('unread').textContent).toBe('2')

    await user.click(screen.getByRole('button', { name: /^Unread: Deploy done/ }))
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }))
    expect(screen.getByTestId('unread').textContent).toBe('1')

    const report = screen.getByRole('button', { name: /^Weekly report/ }).parentElement!
    await user.click(within(report).getByRole('button', { name: 'Mark as unread' }))
    expect(screen.getByTestId('unread').textContent).toBe('2')

    await user.click(screen.getByRole('tab', { name: /Unread/ }))
    expect(screen.queryByRole('button', { name: /Deploy done/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Unread: Weekly report/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Mark all read' }))
    expect(screen.getByTestId('unread').textContent).toBe('')
    expect(screen.getByText('No unread notifications')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Mark all read' })).toBeDisabled()

    await user.click(screen.getByRole('tab', { name: 'All' }))
    const deploy = screen.getByRole('button', { name: /^Deploy done/ }).parentElement!
    await user.click(within(deploy).getByRole('button', { name: 'Dismiss' }))
    expect(screen.queryByRole('button', { name: /Deploy done/ })).not.toBeInTheDocument()
  })
})

describe('Banner', () => {
  it('goes shown -> leaving -> dismissed once, even when Dismiss is clicked twice', () => {
    vi.useFakeTimers()
    const onOpenChange = vi.fn()
    render(
      <Banner.Root tone="warning" onOpenChange={onOpenChange}>
        <Banner.Content title="Maintenance." />
        <Banner.Dismiss />
      </Banner.Root>
    )
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(screen.getByRole('alert')).toHaveAttribute('data-state', 'closed')
    expect(onOpenChange).not.toHaveBeenCalled()
    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    vi.useRealTimers()
  })
})
