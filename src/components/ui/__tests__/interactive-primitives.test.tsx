import * as React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ColorPicker } from '@/components/ui/color-picker'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import { Composer, useLocalComposer } from '@/components/ui/composer'
import { FileUpload } from '@/components/ui/file-upload'
import { Pagination } from '@/components/ui/pagination'
import { TooltipProvider } from '@/components/ui/tooltip'
import { TreeView, type TreeNode } from '@/components/ui/tree-view'

function makeFile(name: string, sizeBytes: number, type: string): File {
  const f = new File(['x'.repeat(Math.min(sizeBytes, 16))], name, { type })
  Object.defineProperty(f, 'size', { value: sizeBytes })
  return f
}

describe('FileUpload validation & state lifecycle', () => {
  it('enforces accept, maxSizeBytes, and maxFiles while allowing valid files and clean clear/remove', async () => {
    const user = userEvent.setup()
    const onAccept = vi.fn()
    const onReject = vi.fn()

    const { container } = render(
      <FileUpload.Root
        accept="image/*,.pdf"
        multiple
        maxFiles={2}
        maxSizeBytes={1024}
        onFilesAccept={onAccept}
        onFilesReject={onReject}
      >
        <FileUpload.Trigger>Upload</FileUpload.Trigger>
        <FileUpload.List />
        <FileUpload.Errors />
        <FileUpload.Clear />
      </FileUpload.Root>
    )

    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!
    const goodPdf = makeFile('spec.pdf', 512, 'application/pdf')
    const badType = makeFile('script.exe', 100, 'application/octet-stream')
    const tooBig = makeFile('huge.png', 2048, 'image/png')
    const goodImg = makeFile('photo.png', 400, 'image/png')
    const overLimit = makeFile('extra.pdf', 300, 'application/pdf')

    fireEvent.change(input, {
      target: { files: [goodPdf, badType, tooBig, goodImg, overLimit] },
    })

    // Accepted: spec.pdf + photo.png (maxFiles=2). Rejected: script.exe (type), huge.png (size), extra.pdf (count).
    expect(onAccept).toHaveBeenCalledTimes(1)
    expect(onAccept.mock.calls[0][0].map((e: { file: File }) => e.file.name)).toEqual([
      'spec.pdf',
      'photo.png',
    ])
    expect(onReject).toHaveBeenCalledTimes(1)
    expect(onReject.mock.calls[0][0].map((r: { reason: string }) => r.reason)).toEqual([
      'type',
      'size',
      'count',
    ])

    // Remove one file -> remaining file stays.
    await user.click(screen.getByRole('button', { name: /remove spec\.pdf/i }))
    expect(screen.queryByRole('button', { name: /remove spec\.pdf/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /remove photo\.png/i })).toBeInTheDocument()

    // Clear removes all files and clears rejection alerts.
    await user.click(screen.getByRole('button', { name: /clear/i }))
    expect(screen.queryByRole('button', { name: /remove photo\.png/i })).not.toBeInTheDocument()
    expect(screen.queryByText(/script\.exe/i)).not.toBeInTheDocument()
  })

  it('replaces the existing file in single-file mode (multiple=false)', () => {
    const { container } = render(
      <FileUpload.Root accept=".pdf" multiple={false}>
        <FileUpload.List />
      </FileUpload.Root>
    )

    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!
    fireEvent.change(input, { target: { files: [makeFile('first.pdf', 100, 'application/pdf')] } })
    expect(screen.getByRole('button', { name: /remove first\.pdf/i })).toBeInTheDocument()

    fireEvent.change(input, { target: { files: [makeFile('second.pdf', 120, 'application/pdf')] } })
    expect(screen.queryByRole('button', { name: /remove first\.pdf/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /remove second\.pdf/i })).toBeInTheDocument()
  })
})

describe('Composer compound behavior', () => {
  function ComposerHarness({
    submitOn = 'enter',
    charLimit,
    onSubmit,
  }: {
    submitOn?: 'enter' | 'mod-enter'
    charLimit?: number
    onSubmit: (payload: { value: string }) => void
  }) {
    const composer = useLocalComposer({ charLimit, onSubmit })
    return (
      <TooltipProvider>
        <Composer.Provider {...composer}>
          <Composer.Frame>
            <Composer.Input aria-label="Message" submitOn={submitOn} />
            <Composer.Footer>
              <Composer.Actions>
                <Composer.FormatAction format="bold" />
              </Composer.Actions>
              <Composer.CharCount />
            </Composer.Footer>
          </Composer.Frame>
          {/* Lifted external submit button outside the visual frame */}
          <Composer.Submit>Send</Composer.Submit>
        </Composer.Provider>
      </TooltipProvider>
    )
  }

  it('blocks whitespace-only submit, respects Enter vs Shift+Enter, and resets on submit', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<ComposerHarness submitOn="enter" onSubmit={onSubmit} />)

    const input = screen.getByRole('textbox', { name: 'Message' })
    const submitBtn = screen.getByRole('button', { name: /send/i })

    expect(submitBtn).toBeDisabled()
    await user.type(input, '   ')
    expect(submitBtn).toBeDisabled()
    await user.keyboard('{Enter}')
    expect(onSubmit).not.toHaveBeenCalled()

    await user.clear(input)
    await user.type(input, 'Line 1{Shift>}{Enter}{/Shift}Line 2')
    expect(onSubmit).not.toHaveBeenCalled()
    expect(input).toHaveValue('Line 1\nLine 2')

    await user.keyboard('{Enter}')
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ value: 'Line 1\nLine 2' }))
    expect(input).toHaveValue('')
  })

  it('blocks both button click and keyboard submit when exceeding charLimit', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<ComposerHarness submitOn="enter" charLimit={5} onSubmit={onSubmit} />)

    const input = screen.getByRole('textbox', { name: 'Message' })
    const submitBtn = screen.getByRole('button', { name: /send/i })

    await user.type(input, '123456')
    expect(submitBtn).toBeDisabled()
    await user.keyboard('{Enter}')
    expect(onSubmit).not.toHaveBeenCalled()

    await user.keyboard('{Backspace}')
    expect(submitBtn).not.toBeDisabled()
    await user.click(submitBtn)
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ value: '12345' }))
  })

  it('wraps selected text via FormatAction', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<ComposerHarness onSubmit={onSubmit} />)

    const input = screen.getByRole('textbox', { name: 'Message' }) as HTMLTextAreaElement
    await user.type(input, 'hello world')
    input.setSelectionRange(6, 11)
    await user.click(screen.getByRole('button', { name: /bold/i }))

    expect(input).toHaveValue('hello **world**')
  })
})

describe('TreeView WAI-ARIA keyboard navigation', () => {
  const NODES: TreeNode[] = [
    {
      id: 'src',
      label: 'src',
      children: [
        { id: 'app', label: 'App.tsx' },
        { id: 'main', label: 'main.tsx' },
      ],
    },
    { id: 'readme', label: 'README.md' },
  ]

  it('expands with ArrowRight, enters first child, jumps to parent with ArrowLeft, and collapses', async () => {
    const user = userEvent.setup()
    render(<TreeView label="Project files" nodes={NODES} />)

    const src = screen.getByRole('treeitem', { name: /src/i })
    expect(src).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('treeitem', { name: /App\.tsx/i })).not.toBeInTheDocument()

    src.focus()
    // First ArrowRight expands folder without moving focus yet.
    await user.keyboard('{ArrowRight}')
    expect(src).toHaveAttribute('aria-expanded', 'true')
    const app = screen.getByRole('treeitem', { name: /App\.tsx/i })

    // Second ArrowRight moves focus into first child.
    await user.keyboard('{ArrowRight}')
    expect(document.activeElement).toBe(app)

    // End jumps to last visible row; Home jumps back to first.
    await user.keyboard('{End}')
    expect(document.activeElement).toBe(screen.getByRole('treeitem', { name: /README\.md/i }))
    await user.keyboard('{Home}')
    expect(document.activeElement).toBe(src)

    // Move to child, then ArrowLeft jumps back to parent, second ArrowLeft collapses parent.
    await user.keyboard('{ArrowDown}')
    expect(document.activeElement).toBe(app)
    await user.keyboard('{ArrowLeft}')
    expect(document.activeElement).toBe(src)
    await user.keyboard('{ArrowLeft}')
    expect(src).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('treeitem', { name: /App\.tsx/i })).not.toBeInTheDocument()
  })
})

describe('ColorPicker hex validation & swatches', () => {
  function ColorHarness({ initial = '#F8F546' }: { initial?: string }) {
    const [hex, setHex] = React.useState(initial)
    return <ColorPicker aria-label="Accent color" value={hex} onValueChange={setHex} />
  }

  it('normalizes 3-digit hex, reverts invalid hex on blur, and updates from swatches', async () => {
    const user = userEvent.setup()
    render(<ColorHarness />)

    const trigger = screen.getByRole('button', { name: 'Accent color' })
    expect(trigger).toHaveTextContent('#F8F546')

    await user.click(trigger)
    const hexInput = screen.getByRole('textbox', { name: 'Hex color code' })

    // 3-digit shorthand expands to uppercase 6-digit hex.
    await user.clear(hexInput)
    await user.type(hexInput, '0af')
    expect(trigger).toHaveTextContent('#00AAFF')

    // Invalid hex reverts cleanly to last valid color on blur.
    await user.clear(hexInput)
    await user.type(hexInput, 'not-a-hex')
    fireEvent.blur(hexInput)
    expect(hexInput).toHaveValue('#00AAFF')
    expect(trigger).toHaveTextContent('#00AAFF')

    // Clicking a swatch updates both hex input and trigger.
    await user.click(screen.getByRole('button', { name: 'Select color #4ADE80' }))
    expect(hexInput).toHaveValue('#4ADE80')
    expect(trigger).toHaveTextContent('#4ADE80')
  })
})

describe('Combobox multi-select & Backspace chip removal', () => {
  const OPTIONS: ComboboxOption[] = [
    { value: 'ts', label: 'TypeScript' },
    { value: 'rs', label: 'Rust' },
    { value: 'go', label: 'Go' },
  ]

  it('toggles multiple values, collapses overflow past maxChips, and removes last chip on Backspace', async () => {
    const user = userEvent.setup()
    function MultiHarness() {
      const [val, setVal] = React.useState<string[]>(['ts', 'rs'])
      return <Combobox multiple maxChips={2} options={OPTIONS} value={val} onValueChange={setVal} />
    }

    render(<MultiHarness />)
    const trigger = screen.getByRole('combobox')
    await user.click(trigger)

    // Pick 3rd item -> shows +1 overflow indicator.
    await user.click(screen.getByRole('option', { name: /Go/i }))
    expect(trigger).toHaveTextContent('+1')

    // Backspace on empty search removes the last selected chip (`go`).
    const search = screen.getByPlaceholderText('Search…')
    search.focus()
    await user.keyboard('{Backspace}')
    expect(trigger).not.toHaveTextContent('+1')
  })
})

describe('Pagination ellipsis window invariants', () => {
  it('keeps fixed 7-slot window across start, middle, and end pages and disables boundary arrows', () => {
    const onPageChange = vi.fn()
    const { rerender } = render(
      <Pagination pageIndex={0} pageCount={20} pageSize={10} totalRows={200} onPageChange={onPageChange} />
    )

    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next page' })).not.toBeDisabled()
    // Start window: 1, 2, 3, 4, 5, …, 20
    expect(screen.getAllByRole('button', { name: /^Page \d+$/ }).map((b) => b.textContent)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '20',
    ])

    // Middle window (pageIndex=9 -> Page 10): 1, …, 9, 10, 11, …, 20
    rerender(
      <Pagination pageIndex={9} pageCount={20} pageSize={10} totalRows={200} onPageChange={onPageChange} />
    )
    expect(screen.getAllByRole('button', { name: /^Page \d+$/ }).map((b) => b.textContent)).toEqual([
      '1',
      '9',
      '10',
      '11',
      '20',
    ])

    // End window (pageIndex=19 -> Page 20): 1, …, 16, 17, 18, 19, 20
    rerender(
      <Pagination pageIndex={19} pageCount={20} pageSize={10} totalRows={200} onPageChange={onPageChange} />
    )
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
    expect(screen.getAllByRole('button', { name: /^Page \d+$/ }).map((b) => b.textContent)).toEqual([
      '1',
      '16',
      '17',
      '18',
      '19',
      '20',
    ])
  })
})
