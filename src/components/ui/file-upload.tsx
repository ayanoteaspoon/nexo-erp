import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cn } from '@/lib/utils'
import { Button, type ButtonProps } from './button'
import { ChipGroup } from './chip'
import { useFieldControl } from './field'
import { Icon } from './icon'
import { Progress } from './progress'

/* -------------------------------------------------------------------------- */
/* Helpers: formatting, MIME/extension validation, file icons                  */
/* -------------------------------------------------------------------------- */

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let idx = 0
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024
    idx += 1
  }
  return `${value >= 10 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`
}

/** Splits `quarterly-report-2026.pdf` into `[base, ext]` so CSS can truncate the middle while keeping `.pdf` visible. */
function splitFileName(name: string): [string, string] {
  const dot = name.lastIndexOf('.')
  if (dot <= 0 || dot === name.length - 1) return [name, '']
  return [name.slice(0, dot), name.slice(dot)]
}

export function getFileIcon(file: Pick<File, 'name' | 'type'>): string {
  if (file.type.startsWith('image/')) return 'image'
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) return 'picture_as_pdf'
  if (file.type.startsWith('audio/')) return 'audio_file'
  if (file.type.startsWith('video/')) return 'video_file'
  if (/\.(csv|tsv|xls|xlsx)$/i.test(file.name)) return 'table_chart'
  if (/\.json$/i.test(file.name)) return 'data_object'
  if (/\.(ts|tsx|js|jsx|py|rs|go|css|html|md|sql|sh)$/i.test(file.name)) return 'code'
  if (/\.(zip|tar|gz|7z|rar)$/i.test(file.name)) return 'folder_zip'
  return 'description'
}

function matchesAccept(file: File, accept?: string): boolean {
  if (!accept || !accept.trim()) return true
  const tokens = accept
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
  if (tokens.length === 0) return true
  const mime = (file.type || '').toLowerCase()
  const name = file.name.toLowerCase()
  return tokens.some((token) => {
    if (token === '*' || token === '*/*') return true
    if (token.startsWith('.')) return name.endsWith(token)
    if (token.endsWith('/*')) return mime.startsWith(token.slice(0, -1))
    return mime === token
  })
}

/* -------------------------------------------------------------------------- */
/* Decoupled { state, actions, meta } contract                                 */
/* -------------------------------------------------------------------------- */

/** Each status carries only its own data: progress exists only while uploading, a message only on error. */
export type UploadPhase =
  | { status: 'ready' }
  | { status: 'uploading'; /** 0–100, clamped on update. */ progress: number }
  | { status: 'done' }
  | { status: 'error'; error: string }

export type FileUploadStatus = UploadPhase['status']

export type UploadEntry = {
  id: string
  file: File
  /** Blob URL created automatically for image files and revoked on remove/unmount. */
  previewUrl?: string
} & UploadPhase

export interface RejectedFile {
  id: string
  file: File
  reason: 'type' | 'size' | 'count'
  message: string
}

export interface FileUploadState {
  files: UploadEntry[]
  rejected: RejectedFile[]
  dragging: boolean
  disabled: boolean
  invalid: boolean
}

export interface FileUploadActions {
  addFiles: (incoming: FileList | File[]) => void
  removeFile: (id: string) => void
  clearFiles: () => void
  clearRejected: () => void
  /** Moves a file to a new phase; the previous phase's data is dropped. */
  updateFile: (id: string, phase: UploadPhase) => void
  openPicker: () => void
  setDragging: (dragging: boolean) => void
}

export interface FileUploadMeta {
  inputRef: React.RefObject<HTMLInputElement | null>
  accept?: string
  multiple: boolean
  maxFiles?: number
  maxSizeBytes?: number
  inputId?: string
  describedBy?: string
}

export interface FileUploadContextValue {
  state: FileUploadState
  actions: FileUploadActions
  meta: FileUploadMeta
}

const FileUploadContext = React.createContext<FileUploadContextValue | null>(null)

export function useFileUpload(): FileUploadContextValue {
  const ctx = React.useContext(FileUploadContext)
  if (!ctx) {
    throw new Error('FileUpload primitives must be rendered inside <FileUpload.Root>.')
  }
  return ctx
}

/* -------------------------------------------------------------------------- */
/* Root / Provider                                                             */
/* -------------------------------------------------------------------------- */

export interface FileUploadRootProps {
  /** Comma-separated MIME types or extensions, e.g. `image/*,.pdf`. */
  accept?: string
  multiple?: boolean
  /** Maximum number of files kept at once. When `multiple` is false, defaults to 1 (replaces previous). */
  maxFiles?: number
  maxSizeBytes?: number
  disabled?: boolean
  /** Optional initial files (useful for demos or pre-populated forms). */
  defaultFiles?: File[]
  /** Called with newly accepted entries (e.g. kick off an async upload and call `actions.updateFile`). */
  onFilesAccept?: (accepted: UploadEntry[], actions: FileUploadActions) => void
  onFilesReject?: (rejected: RejectedFile[]) => void
  onFilesChange?: (files: UploadEntry[]) => void
  id?: string
  'aria-describedby'?: string
  'aria-invalid'?: React.AriaAttributes['aria-invalid']
  'aria-required'?: React.AriaAttributes['aria-required']
  className?: string
  children: React.ReactNode
}

let seq = 0
function nextId(prefix: string) {
  seq += 1
  return `${prefix}-${Date.now()}-${seq}`
}

function makeEntry(file: File): UploadEntry {
  const previewUrl =
    typeof URL !== 'undefined' && file.type.startsWith('image/') && file.size > 0
      ? URL.createObjectURL(file)
      : undefined
  return { id: nextId('file'), file, previewUrl, status: 'ready' }
}

function revokeEntry(entry: UploadEntry) {
  if (entry.previewUrl) {
    try {
      URL.revokeObjectURL(entry.previewUrl)
    } catch {
      // Ignore revoke failures
    }
  }
}

/**
 * Root provider for any FileUpload flavor. Owns validation, blob preview URL
 * lifecycle, visually-hidden native `<input type="file">`, and `aria-live`
 * screen-reader announcements. Lift it above external submit/clear buttons
 * whenever sibling UI needs access to selected files.
 */
export function FileUploadRoot({
  accept,
  multiple = false,
  maxFiles,
  maxSizeBytes,
  disabled = false,
  defaultFiles,
  onFilesAccept,
  onFilesReject,
  onFilesChange,
  className,
  children,
  ...fieldInputProps
}: FileUploadRootProps) {
  const { invalid, ...aria } = useFieldControl(fieldInputProps)
  const inputRef = React.useRef<HTMLInputElement | null>(null)
  const [files, setFiles] = React.useState<UploadEntry[]>(() => (defaultFiles ?? []).map(makeEntry))
  const [rejected, setRejected] = React.useState<RejectedFile[]>([])
  const [dragging, setDragging] = React.useState(false)
  const [announcement, setAnnouncement] = React.useState('')

  const filesRef = React.useRef(files)
  filesRef.current = files
  const callbacksRef = React.useRef({ onFilesAccept, onFilesReject, onFilesChange })
  callbacksRef.current = { onFilesAccept, onFilesReject, onFilesChange }

  // Revoke any remaining preview URLs on unmount.
  React.useEffect(() => {
    return () => {
      filesRef.current.forEach(revokeEntry)
    }
  }, [])

  const actionsRef = React.useRef<FileUploadActions | null>(null)

  const actions = React.useMemo<FileUploadActions>(() => {
    const api: FileUploadActions = {
      openPicker: () => {
        if (!disabled) inputRef.current?.click()
      },
      setDragging,
      clearRejected: () => setRejected([]),
      updateFile: (id, phase) => {
        const settled: UploadPhase =
          phase.status === 'uploading' ? { status: 'uploading', progress: Math.min(100, Math.max(0, phase.progress)) } : phase
        setFiles((prev) => {
          const next = prev.map((e): UploadEntry => (e.id === id ? { id: e.id, file: e.file, previewUrl: e.previewUrl, ...settled } : e))
          callbacksRef.current.onFilesChange?.(next)
          return next
        })
      },
      removeFile: (id) => {
        setFiles((prev) => {
          const target = prev.find((e) => e.id === id)
          if (target) {
            revokeEntry(target)
            setAnnouncement(`Removed ${target.file.name}`)
          }
          const next = prev.filter((e) => e.id !== id)
          callbacksRef.current.onFilesChange?.(next)
          return next
        })
      },
      clearFiles: () => {
        setFiles((prev) => {
          prev.forEach(revokeEntry)
          if (prev.length > 0) setAnnouncement('Cleared all selected files')
          callbacksRef.current.onFilesChange?.([])
          return []
        })
        setRejected([])
      },
      addFiles: (incoming) => {
        if (disabled) return
        const list = Array.from(incoming)
        if (list.length === 0) return

        const accepted: UploadEntry[] = []
        const newRejected: RejectedFile[] = []
        const current = filesRef.current
        const effectiveMax = multiple ? maxFiles : 1
        let slotsRemaining =
          effectiveMax === undefined
            ? Infinity
            : multiple
              ? Math.max(0, effectiveMax - current.length)
              : 1

        for (const file of list) {
          if (!matchesAccept(file, accept)) {
            newRejected.push({
              id: nextId('rej'),
              file,
              reason: 'type',
              message: `${file.name} isn’t an accepted file type (${accept}).`,
            })
            continue
          }
          if (maxSizeBytes !== undefined && file.size > maxSizeBytes) {
            newRejected.push({
              id: nextId('rej'),
              file,
              reason: 'size',
              message: `${file.name} is ${formatFileSize(file.size)} (max ${formatFileSize(maxSizeBytes)}).`,
            })
            continue
          }
          if (slotsRemaining <= 0) {
            newRejected.push({
              id: nextId('rej'),
              file,
              reason: 'count',
              message: `${file.name} skipped — limit is ${effectiveMax} file${effectiveMax === 1 ? '' : 's'}.`,
            })
            continue
          }
          accepted.push(makeEntry(file))
          slotsRemaining -= 1
        }

        if (accepted.length > 0) {
          let nextFiles: UploadEntry[]
          if (multiple) {
            nextFiles = [...current, ...accepted]
          } else {
            current.forEach(revokeEntry)
            nextFiles = accepted.slice(0, 1)
          }
          setFiles(nextFiles)
          callbacksRef.current.onFilesChange?.(nextFiles)
          callbacksRef.current.onFilesAccept?.(accepted, actionsRef.current ?? api)
        }

        setRejected(newRejected)
        if (newRejected.length > 0) {
          callbacksRef.current.onFilesReject?.(newRejected)
        }

        const parts: string[] = []
        if (accepted.length > 0) {
          parts.push(
            accepted.length === 1
              ? `Selected ${accepted[0].file.name}`
              : `Selected ${accepted.length} files`
          )
        }
        if (newRejected.length > 0) {
          parts.push(`${newRejected.length} file${newRejected.length === 1 ? '' : 's'} rejected`)
        }
        if (parts.length > 0) setAnnouncement(parts.join('. '))
      },
    }
    actionsRef.current = api
    return api
  }, [accept, disabled, maxFiles, maxSizeBytes, multiple])

  const state = React.useMemo<FileUploadState>(
    () => ({ files, rejected, dragging, disabled, invalid: invalid || rejected.length > 0 }),
    [files, rejected, dragging, disabled, invalid]
  )

  const meta = React.useMemo<FileUploadMeta>(
    () => ({
      inputRef,
      accept,
      multiple,
      maxFiles,
      maxSizeBytes,
      inputId: aria.id,
      describedBy: aria['aria-describedby'],
    }),
    [accept, aria, maxFiles, maxSizeBytes, multiple]
  )

  const ctx = React.useMemo<FileUploadContextValue>(() => ({ state, actions, meta }), [state, actions, meta])

  return (
    <FileUploadContext.Provider value={ctx}>
      <div className={cn('flex flex-col gap-2.5', className)}>
        <input
          ref={inputRef}
          id={aria.id}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          aria-describedby={aria['aria-describedby']}
          aria-invalid={aria['aria-invalid']}
          aria-required={aria['aria-required']}
          tabIndex={-1}
          onChange={(e) => {
            if (e.target.files) actions.addFiles(e.target.files)
            // Reset so removing and re-selecting the exact same file still fires onChange.
            e.target.value = ''
          }}
          className="sr-only"
        />
        <span role="status" aria-live="polite" className="sr-only">
          {announcement}
        </span>
        {children}
      </div>
    </FileUploadContext.Provider>
  )
}

/* -------------------------------------------------------------------------- */
/* Shared drag handlers helper                                                 */
/* -------------------------------------------------------------------------- */

function useDropHandlers() {
  const { state, actions } = useFileUpload()
  const depthRef = React.useRef(0)

  return {
    onDragEnter: (e: React.DragEvent) => {
      if (state.disabled) return
      e.preventDefault()
      depthRef.current += 1
      actions.setDragging(true)
    },
    onDragOver: (e: React.DragEvent) => {
      if (state.disabled) return
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
    },
    onDragLeave: (e: React.DragEvent) => {
      if (state.disabled) return
      e.preventDefault()
      depthRef.current = Math.max(0, depthRef.current - 1)
      if (depthRef.current === 0) actions.setDragging(false)
    },
    onDrop: (e: React.DragEvent) => {
      if (state.disabled) return
      e.preventDefault()
      depthRef.current = 0
      actions.setDragging(false)
      if (e.dataTransfer.files?.length) actions.addFiles(e.dataTransfer.files)
    },
  }
}

/* -------------------------------------------------------------------------- */
/* Trigger (Button or asChild)                                                 */
/* -------------------------------------------------------------------------- */

export interface FileUploadTriggerProps extends ButtonProps {
  asChild?: boolean
}

export const FileUploadTrigger = React.forwardRef<HTMLButtonElement, FileUploadTriggerProps>(
  ({ asChild = false, onClick, disabled, children = 'Upload file', variant = 'surface', ...props }, ref) => {
    const { state, actions } = useFileUpload()
    const handleClick: React.MouseEventHandler<HTMLButtonElement> = (e) => {
      e.stopPropagation()
      onClick?.(e)
      if (!e.defaultPrevented) actions.openPicker()
    }
    if (asChild) {
      return (
        <Slot ref={ref} onClick={handleClick} aria-disabled={disabled || state.disabled || undefined} {...props}>
          {children}
        </Slot>
      )
    }
    return (
      <Button
        ref={ref}
        type="button"
        variant={variant}
        disabled={disabled || state.disabled}
        onClick={handleClick}
        {...props}
      >
        {children}
      </Button>
    )
  }
)
FileUploadTrigger.displayName = 'FileUploadTrigger'

/* -------------------------------------------------------------------------- */
/* Dropzone — hero drag & drop surface with keyboard + click support           */
/* -------------------------------------------------------------------------- */

export interface FileUploadDropzoneProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Primary prompt line (defaults to "Drop files here, or browse"). */
  title?: React.ReactNode
  /** Constraint hint (auto-generated from accept/maxSize/maxFiles when omitted). */
  hint?: React.ReactNode
  icon?: string
}

export function FileUploadDropzone({
  title,
  hint,
  icon = 'upload_file',
  className,
  children,
  ...props
}: FileUploadDropzoneProps) {
  const { state, actions, meta } = useFileUpload()
  const drop = useDropHandlers()

  const autoHint = React.useMemo(() => {
    const bits: string[] = []
    if (meta.accept) bits.push(meta.accept.replace(/,/g, ', '))
    if (meta.maxSizeBytes) bits.push(`up to ${formatFileSize(meta.maxSizeBytes)}`)
    if (meta.multiple && meta.maxFiles) bits.push(`max ${meta.maxFiles} files`)
    return bits.join(' · ')
  }, [meta.accept, meta.maxFiles, meta.maxSizeBytes, meta.multiple])

  return (
    <div
      role="button"
      tabIndex={state.disabled ? -1 : 0}
      aria-disabled={state.disabled || undefined}
      aria-describedby={meta.describedBy}
      data-dragging={state.dragging ? '' : undefined}
      data-invalid={state.invalid ? '' : undefined}
      data-disabled={state.disabled ? '' : undefined}
      onClick={() => actions.openPicker()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          actions.openPicker()
        }
      }}
      {...drop}
      className={cn(
        'group relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-outline-variant bg-surface-container/60 px-5 py-7 text-center transition-colors duration-100 outline-none',
        'hover:border-outline hover:bg-surface-container-high/70 focus-visible:ring-2 focus-visible:ring-primary-ink',
        'data-[dragging]:border-primary-ink data-[dragging]:bg-primary-container/40',
        'data-[invalid]:border-danger',
        'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-45',
        className
      )}
      {...props}
    >
      {children ?? (
        <>
          <span
            className={cn(
              'inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-container-high text-on-surface-variant transition-colors',
              state.dragging && 'bg-primary-container text-on-primary-container inset-ring inset-ring-primary-container-edge'
            )}
          >
            <Icon name={state.dragging ? 'file_download' : icon} size={22} />
          </span>
          <div className="space-y-0.5">
            <p className="text-[13.5px] font-medium text-on-surface">
              {state.dragging
                ? 'Release to add files'
                : (title ?? (meta.multiple ? 'Drop files here, or click to browse' : 'Drop a file here, or click to browse'))}
            </p>
            {(hint ?? autoHint) && (
              <p className="font-mono text-[11px] text-on-surface-muted">{hint ?? autoHint}</p>
            )}
          </div>
        </>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* CompactBar — 1-row inline drop strip for dense forms                        */
/* -------------------------------------------------------------------------- */

export interface FileUploadCompactBarProps extends React.HTMLAttributes<HTMLDivElement> {
  placeholder?: string
  buttonLabel?: string
  /** Whether to show selected filename inline or just the count. Defaults to `'name'`. */
  display?: 'name' | 'count'
}

export function FileUploadCompactBar({
  placeholder,
  buttonLabel = 'Browse',
  display = 'name',
  className,
  ...props
}: FileUploadCompactBarProps) {
  const { state, actions, meta } = useFileUpload()
  const drop = useDropHandlers()
  const count = state.files.length
  const totalBytes = state.files.reduce((sum, e) => sum + e.file.size, 0)

  let labelText = placeholder ?? (meta.multiple ? 'Drop files or choose…' : 'Drop a file or choose…')
  if (count === 1 && display === 'name') {
    labelText = state.files[0].file.name
  } else if (count > 0) {
    labelText = `${count} file${count === 1 ? '' : 's'} selected`
  }

  return (
    <div
      data-dragging={state.dragging ? '' : undefined}
      data-invalid={state.invalid ? '' : undefined}
      {...drop}
      className={cn(
        'flex min-h-(--control-h) w-full items-center gap-2 rounded-xl bg-surface-container-high py-1 pl-3 pr-1.5 ring-1 ring-outline-variant/80 transition-colors duration-100',
        'data-[dragging]:bg-primary-container/40 data-[dragging]:ring-primary-ink',
        'data-[invalid]:ring-[1.5px] data-[invalid]:ring-danger',
        className
      )}
      {...props}
    >
      <Icon
        name={count > 0 ? getFileIcon(state.files[0].file) : 'attach_file'}
        size={17}
        className={cn('shrink-0', count > 0 ? 'text-primary-ink' : 'text-on-surface-muted')}
      />
      <button
        type="button"
        disabled={state.disabled}
        onClick={() => actions.openPicker()}
        className={cn(
          'min-w-0 flex-1 cursor-pointer truncate text-left text-[13px] outline-none',
          count > 0 ? 'font-medium text-on-surface' : 'text-on-surface-muted'
        )}
      >
        {state.dragging ? 'Release to attach…' : labelText}
      </button>
      {count > 0 && (
        <span className="hidden shrink-0 font-mono text-[11px] tabular-nums text-on-surface-muted sm:inline">
          {formatFileSize(totalBytes)}
        </span>
      )}
      {count > 0 && (
        <button
          type="button"
          onClick={() => actions.clearFiles()}
          aria-label="Clear selected files"
          className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-on-surface-muted hover:bg-surface-container-highest hover:text-on-surface"
        >
          <Icon name="close" size={14} />
        </button>
      )}
      <FileUploadTrigger size="sm" variant="neutral" className="shrink-0">
        {count > 0 ? (meta.multiple ? 'Add' : 'Replace') : buttonLabel}
      </FileUploadTrigger>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* StatusPill — "file selected / N files selected" flavor without filenames    */
/* -------------------------------------------------------------------------- */

export interface FileUploadStatusPillProps {
  emptyLabel?: string
  showSize?: boolean
  className?: string
}

/**
 * Minimal selection indicator: confirms whether 1 or N files are selected
 * (plus optional total size and clear button) without listing filenames.
 */
export function FileUploadStatusPill({
  emptyLabel = 'No file selected',
  showSize = true,
  className,
}: FileUploadStatusPillProps) {
  const { state, actions } = useFileUpload()
  const count = state.files.length
  const totalBytes = state.files.reduce((sum, e) => sum + e.file.size, 0)

  if (count === 0) {
    return (
      <span
        className={cn(
          'inline-flex h-7 items-center gap-1.5 rounded-full bg-surface-container-high px-3 text-[12px] text-on-surface-muted',
          className
        )}
      >
        <Icon name="draft" size={14} />
        <span>{emptyLabel}</span>
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex h-7 items-center gap-1.5 rounded-full bg-tertiary-container pl-2.5 pr-1.5 text-[12px] font-medium text-on-tertiary-container',
        className
      )}
    >
      <Icon name="check_circle" size={14} />
      <span className="tabular-nums">
        {count === 1 ? '1 file selected' : `${count} files selected`}
      </span>
      {showSize && (
        <span className="font-mono text-[11px] tabular-nums opacity-80">
          · {formatFileSize(totalBytes)}
        </span>
      )}
      <button
        type="button"
        onClick={() => actions.clearFiles()}
        aria-label="Clear selected files"
        className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full opacity-75 hover:bg-on-surface/10 hover:opacity-100"
      >
        <Icon name="close" size={12} />
      </button>
    </span>
  )
}

/* -------------------------------------------------------------------------- */
/* Summary — shows single filename or N-files count inline                     */
/* -------------------------------------------------------------------------- */

export function FileUploadSummary({
  emptyLabel = 'No file chosen',
  className,
}: {
  emptyLabel?: string
  className?: string
}) {
  const { state } = useFileUpload()
  if (state.files.length === 0) {
    return <span className={cn('text-[12.5px] text-on-surface-muted', className)}>{emptyLabel}</span>
  }
  if (state.files.length === 1) {
    const f = state.files[0].file
    return (
      <span className={cn('inline-flex min-w-0 items-center gap-1.5 text-[12.5px] text-on-surface', className)}>
        <Icon name={getFileIcon(f)} size={15} className="shrink-0 text-primary-ink" />
        <span className="truncate font-medium">{f.name}</span>
        <span className="shrink-0 font-mono text-[11px] tabular-nums text-on-surface-muted">
          ({formatFileSize(f.size)})
        </span>
      </span>
    )
  }
  const totalBytes = state.files.reduce((sum, e) => sum + e.file.size, 0)
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[12.5px] text-on-surface', className)}>
      <Icon name="folder_copy" size={15} className="text-primary-ink" />
      <span className="font-medium tabular-nums">{state.files.length} files</span>
      <span className="font-mono text-[11px] tabular-nums text-on-surface-muted">
        ({formatFileSize(totalBytes)})
      </span>
    </span>
  )
}

/* -------------------------------------------------------------------------- */
/* Chips — displays selected filenames as animated collapsible ChipGroup       */
/* -------------------------------------------------------------------------- */

export function FileUploadChips({
  label = 'Selected files',
  max = 3,
  className,
}: {
  label?: string
  max?: number
  className?: string
}) {
  const { state, actions } = useFileUpload()
  return (
    <ChipGroup
      label={label}
      max={max}
      className={className}
      items={state.files.map((e) => ({
        id: e.id,
        label: e.file.name,
        icon: getFileIcon(e.file),
        variant: e.status === 'error' ? 'danger' : e.status === 'done' ? 'success' : 'tonal',
      }))}
      onRemove={actions.removeFile}
    />
  )
}

/* -------------------------------------------------------------------------- */
/* List — detailed rows with thumbnail/icon, extension-safe name & progress    */
/* -------------------------------------------------------------------------- */

export interface FileUploadListProps {
  className?: string
  /** Optional custom trailing action per file (e.g. Retry button). */
  renderItemAction?: (entry: UploadEntry) => React.ReactNode
}

export function FileUploadList({ className, renderItemAction }: FileUploadListProps) {
  const { state, actions } = useFileUpload()
  if (state.files.length === 0) return null

  return (
    <ul className={cn('flex flex-col gap-1.5', className)} aria-label="Selected files">
      {state.files.map((entry) => {
        const [base, ext] = splitFileName(entry.file.name)
        return (
          <li
            key={entry.id}
            className={cn(
              'flex items-center gap-3 rounded-xl bg-surface-container-high px-3 py-2 ring-1 ring-outline-variant/60',
              entry.status === 'error' && 'ring-danger/70'
            )}
          >
            {entry.previewUrl ? (
              <img
                src={entry.previewUrl}
                alt=""
                className="h-9 w-9 shrink-0 rounded-lg object-cover ring-1 ring-outline-variant/60"
              />
            ) : (
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-container text-primary-ink">
                <Icon name={getFileIcon(entry.file)} size={18} />
              </span>
            )}

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 text-[13px] font-medium text-on-surface" title={entry.file.name}>
                  <span className="truncate">{base}</span>
                  {ext && <span className="shrink-0">{ext}</span>}
                </span>
                <span className="shrink-0 font-mono text-[11px] tabular-nums text-on-surface-muted">
                  {formatFileSize(entry.file.size)}
                </span>
              </div>

              {entry.status === 'uploading' && (
                <div className="flex items-center gap-2">
                  <Progress value={entry.progress} className="h-1 flex-1" />
                  <span className="font-mono text-[10.5px] tabular-nums text-on-surface-muted">
                    {Math.round(entry.progress)}%
                  </span>
                </div>
              )}

              {entry.status === 'done' && (
                <p className="flex items-center gap-1 text-[11px] font-medium text-tertiary">
                  <Icon name="check_circle" size={13} />
                  <span>Uploaded</span>
                </p>
              )}

              {entry.status === 'error' && (
                <p className="flex items-center gap-1 text-[11px] font-medium text-danger">
                  <Icon name="error" size={13} />
                  <span className="truncate">{entry.error}</span>
                </p>
              )}
            </div>

            {renderItemAction?.(entry)}

            <button
              type="button"
              onClick={() => actions.removeFile(entry.id)}
              aria-label={`Remove ${entry.file.name}`}
              className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-on-surface-muted transition-colors hover:bg-surface-container-highest hover:text-on-surface"
            >
              <Icon name="close" size={15} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/* -------------------------------------------------------------------------- */
/* Avatar — circular/square image preview drop & pick target                   */
/* -------------------------------------------------------------------------- */

export interface FileUploadAvatarProps {
  /** Fallback image URL when no new file is picked yet. */
  fallbackSrc?: string
  fallbackIcon?: string
  size?: number
  shape?: 'circle' | 'rounded'
  className?: string
}

export function FileUploadAvatar({
  fallbackSrc,
  fallbackIcon = 'person',
  size = 76,
  shape = 'circle',
  className,
}: FileUploadAvatarProps) {
  const { state, actions } = useFileUpload()
  const drop = useDropHandlers()
  const preview = state.files[0]?.previewUrl ?? fallbackSrc

  return (
    <button
      type="button"
      disabled={state.disabled}
      onClick={() => actions.openPicker()}
      aria-label={state.files[0] ? `Change image (${state.files[0].file.name})` : 'Upload image'}
      data-dragging={state.dragging ? '' : undefined}
      {...drop}
      style={{ width: size, height: size }}
      className={cn(
        'group relative inline-flex shrink-0 cursor-pointer items-center justify-center overflow-hidden bg-surface-container-high text-on-surface-muted ring-1 ring-outline-variant transition-all outline-none',
        'focus-visible:ring-2 focus-visible:ring-primary-ink data-[dragging]:ring-2 data-[dragging]:ring-primary-ink',
        shape === 'circle' ? 'rounded-full' : 'rounded-2xl',
        className
      )}
    >
      {preview ? (
        <img src={preview} alt="" className="h-full w-full object-cover" />
      ) : (
        <Icon name={fallbackIcon} size={Math.round(size * 0.42)} />
      )}
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-black/55 text-[10.5px] font-medium text-white opacity-0 transition-opacity duration-150',
          'group-hover:opacity-100 group-focus-visible:opacity-100',
          state.dragging && 'opacity-100'
        )}
      >
        <Icon name="photo_camera" size={18} />
        <span>{state.dragging ? 'Drop' : 'Change'}</span>
      </span>
    </button>
  )
}

/* -------------------------------------------------------------------------- */
/* Errors & Clear                                                              */
/* -------------------------------------------------------------------------- */

export function FileUploadErrors({ className }: { className?: string }) {
  const { state, actions } = useFileUpload()
  if (state.rejected.length === 0) return null

  return (
    <div
      role="alert"
      className={cn(
        'flex items-start justify-between gap-2 rounded-xl bg-danger-container/80 px-3 py-2 text-[12px] text-on-danger-container',
        className
      )}
    >
      <div className="flex items-start gap-2">
        <Icon name="error" size={16} className="mt-0.5 shrink-0" />
        <ul className="space-y-0.5">
          {state.rejected.map((r) => (
            <li key={r.id}>{r.message}</li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        onClick={() => actions.clearRejected()}
        aria-label="Dismiss file errors"
        className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full opacity-75 hover:bg-on-surface/10 hover:opacity-100"
      >
        <Icon name="close" size={13} />
      </button>
    </div>
  )
}

export function FileUploadClear({
  children = 'Clear all',
  ...props
}: Omit<ButtonProps, 'onClick'>) {
  const { state, actions } = useFileUpload()
  if (state.files.length === 0) return null
  return (
    <Button type="button" variant="ghost" size="sm" onClick={actions.clearFiles} {...props}>
      {children}
    </Button>
  )
}

export const FileUpload = {
  Root: FileUploadRoot,
  Dropzone: FileUploadDropzone,
  Trigger: FileUploadTrigger,
  CompactBar: FileUploadCompactBar,
  StatusPill: FileUploadStatusPill,
  Summary: FileUploadSummary,
  Chips: FileUploadChips,
  List: FileUploadList,
  Avatar: FileUploadAvatar,
  Errors: FileUploadErrors,
  Clear: FileUploadClear,
}
