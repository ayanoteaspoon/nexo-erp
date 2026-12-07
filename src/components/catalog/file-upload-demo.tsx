import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import {
  FileUpload,
  useFileUpload,
  type FileUploadActions,
  type UploadEntry,
} from '@/components/ui/file-upload'
import { Icon } from '@/components/ui/icon'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { ToastItem } from '@/components/ui/toast'
import { PROFILE } from '@/data/profile'

function makeSampleFile(name: string, type: string, sizeBytes: number): File {
  const bytes = new Uint8Array(Math.min(sizeBytes, 2048))
  const f = new File([bytes], name, { type })
  // Preserve realistic reported size for UI demos without allocating megabytes in RAM.
  if (sizeBytes > bytes.byteLength) {
    Object.defineProperty(f, 'size', { value: sizeBytes })
  }
  return f
}

function makeSampleSvgImage(name: string, accent: string): File {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
    <rect width="160" height="160" rx="24" fill="#1d1d1a"/>
    <circle cx="80" cy="64" r="28" fill="${accent}"/>
    <path d="M32 140c8-26 26-38 48-38s40 12 48 38" fill="${accent}" opacity="0.85"/>
  </svg>`
  return new File([svg], name, { type: 'image/svg+xml' })
}

/** Simulates progressive uploads on newly accepted files using `actions.updateFile`. */
function simulateUpload(accepted: UploadEntry[], actions: FileUploadActions) {
  accepted.forEach((entry, idx) => {
    actions.updateFile(entry.id, { status: 'uploading', progress: 12 })
    let pct = 12
    const timer = window.setInterval(() => {
      pct = Math.min(100, pct + 22 + idx * 7)
      if (pct >= 100) {
        window.clearInterval(timer)
        actions.updateFile(entry.id, { status: 'done' })
      } else {
        actions.updateFile(entry.id, { status: 'uploading', progress: pct })
      }
    }, 180)
  })
}

/* -------------------------------------------------------------------------- */
/* 1. Dropzone + Detailed File List (with progress & partial-batch errors)     */
/* -------------------------------------------------------------------------- */

function DropzoneToolbar({ onSubmit }: { onSubmit: (count: number) => void }) {
  const { state, actions } = useFileUpload()
  const addMixedSample = () => {
    actions.addFiles([
      makeSampleFile('q4-valley-iv-telemetry-export.csv', 'text/csv', 842_000),
      makeSampleSvgImage('site-map-preview.svg', '#F8F546'),
      makeSampleFile('oversized-archive.zip', 'application/zip', 12 * 1024 * 1024),
    ])
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
      <div className="flex flex-wrap items-center gap-1.5">
        <Button type="button" variant="surface" size="sm" onClick={addMixedSample}>
          <Icon name="science" size={15} />
          Test mixed batch (2 valid + 1 invalid)
        </Button>
        <FileUpload.Clear />
      </div>
      <Button
        type="button"
        variant="filled"
        size="sm"
        disabled={state.files.length === 0}
        onClick={() => onSubmit(state.files.length)}
      >
        <Icon name="cloud_upload" size={15} />
        Submit {state.files.length > 0 ? `(${state.files.length})` : ''}
      </Button>
    </div>
  )
}

function DropzoneListDemo({ notify }: { notify: (t: Omit<ToastItem, 'id'>) => void }) {
  return (
    <div className="space-y-2.5">
      <p className="text-xs text-on-surface-variant">
        Full drag-and-drop surface + detailed file rows with image thumbnails, extension-preserving names, upload progress, and partial-batch validation (valid files are kept even when an invalid one is dropped alongside them).
      </p>
      <FileUpload.Root
        multiple
        maxFiles={5}
        maxSizeBytes={5 * 1024 * 1024}
        accept=".pdf,.csv,.json,.tsx,image/*"
        defaultFiles={[makeSampleFile('quarterly-procurement-summary.pdf', 'application/pdf', 1_240_000)]}
        onFilesAccept={simulateUpload}
      >
        <FileUpload.Dropzone />
        <FileUpload.Errors />
        <FileUpload.List />
        <DropzoneToolbar
          onSubmit={(count) =>
            notify({ title: `Queued ${count} file${count === 1 ? '' : 's'} for processing`, variant: 'success' })
          }
        />
      </FileUpload.Root>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. Minimal Trigger + Selection Indicator (status/count only, no filenames)  */
/* -------------------------------------------------------------------------- */

function SampleInjectButton({ files, label }: { files: File[]; label: string }) {
  const { actions } = useFileUpload()
  return (
    <Button type="button" variant="ghost" size="sm" onClick={() => actions.addFiles(files)}>
      {label}
    </Button>
  )
}

function StatusOnlyDemo() {
  return (
    <div className="space-y-4">
      <p className="text-xs text-on-surface-variant">
        When a toolbar or dense form only needs to confirm that a file (or multiple files) is attached without listing filenames — compose <code className="font-mono text-on-surface">FileUpload.Trigger</code> + <code className="font-mono text-on-surface">FileUpload.StatusPill</code>.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 rounded-2xl bg-surface-container/60 p-3.5 ring-1 ring-outline-variant/60">
          <p className="type-label text-on-surface-muted">Single file indicator</p>
          <FileUpload.Root accept=".pdf,.docx">
            <div className="flex flex-wrap items-center gap-2">
              <FileUpload.Trigger size="sm" variant="surface">
                <Icon name="upload" size={16} />
                Upload file
              </FileUpload.Trigger>
              <FileUpload.StatusPill />
            </div>
            <div className="flex items-center gap-1">
              <SampleInjectButton
                label="Simulate pick"
                files={[makeSampleFile('signed-nda.pdf', 'application/pdf', 318_000)]}
              />
            </div>
          </FileUpload.Root>
        </div>

        <div className="space-y-2 rounded-2xl bg-surface-container/60 p-3.5 ring-1 ring-outline-variant/60">
          <p className="type-label text-on-surface-muted">Multi-file count indicator</p>
          <FileUpload.Root
            multiple
            defaultFiles={[
              makeSampleFile('receipt-01.jpg', 'image/jpeg', 410_000),
              makeSampleFile('receipt-02.jpg', 'image/jpeg', 525_000),
              makeSampleFile('manifest.csv', 'text/csv', 92_000),
            ]}
          >
            <div className="flex flex-wrap items-center gap-2">
              <FileUpload.Trigger size="sm" variant="filled">
                <Icon name="add_circle" size={16} />
                Add files
              </FileUpload.Trigger>
              <FileUpload.StatusPill emptyLabel="No files selected" />
            </div>
            <div className="flex items-center gap-1">
              <SampleInjectButton
                label="+ Add 2 more"
                files={[
                  makeSampleFile('receipt-03.jpg', 'image/jpeg', 390_000),
                  makeSampleFile('notes.txt', 'text/plain', 18_000),
                ]}
              />
            </div>
          </FileUpload.Root>
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. Compact Inline Bar + Filename / Animated Chips Display                   */
/* -------------------------------------------------------------------------- */

function CompactAndChipsDemo() {
  return (
    <div className="space-y-4">
      <p className="text-xs text-on-surface-variant">
        Form-friendly 1-row drop strips wired directly to <code className="font-mono text-on-surface">Field</code> — show a single filename inline, or combine with <code className="font-mono text-on-surface">FileUpload.Chips</code> for animated collapsible <code className="font-mono text-on-surface">+M</code> / <code className="font-mono text-on-surface">‹</code> filename pills.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Single document (shows filename)" description="PDF or CSV up to 10 MB.">
          <FileUpload.Root
            accept=".pdf,.csv"
            maxSizeBytes={10 * 1024 * 1024}
            defaultFiles={[makeSampleFile('invoice-2026-11.pdf', 'application/pdf', 248_000)]}
          >
            <FileUpload.CompactBar placeholder="Drop invoice or browse…" />
            <FileUpload.Errors />
          </FileUpload.Root>
        </Field>

        <Field label="Multiple attachments (collapsible filename chips)" description="Shows first 2 names, collapses overflow into +M.">
          <FileUpload.Root
            multiple
            defaultFiles={[
              makeSampleFile('schema.json', 'application/json', 44_000),
              makeSampleFile('routes.tsx', 'text/typescript', 19_000),
              makeSampleFile('audit-log.csv', 'text/csv', 612_000),
              makeSampleFile('architecture.pdf', 'application/pdf', 1_850_000),
            ]}
          >
            <FileUpload.CompactBar display="count" placeholder="Drop attachments…" />
            <FileUpload.Chips max={2} />
          </FileUpload.Root>
        </Field>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. Avatar / Image Picker                                                    */
/* -------------------------------------------------------------------------- */

function AvatarActions() {
  const { state, actions } = useFileUpload()
  return (
    <div className="flex flex-wrap items-center gap-2">
      <FileUpload.Trigger size="sm" variant="surface">
        <Icon name="photo_camera" size={15} />
        {state.files.length > 0 ? 'Replace photo' : 'Choose photo'}
      </FileUpload.Trigger>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => actions.addFiles([makeSampleSvgImage('operator-badge.svg', '#38bdf8')])}
      >
        Try sample image
      </Button>
      <FileUpload.Clear>Revert</FileUpload.Clear>
    </div>
  )
}

function AvatarPickerDemo() {
  return (
    <div className="space-y-3">
      <p className="text-xs text-on-surface-variant">
        Drop or click directly on the circular preview; object URLs are created for instant local previews and automatically revoked on replace/unmount.
      </p>
      <FileUpload.Root accept="image/*" maxSizeBytes={4 * 1024 * 1024}>
        <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-surface-container/60 p-4 ring-1 ring-outline-variant/60">
          <FileUpload.Avatar fallbackSrc={PROFILE.avatarUrl} size={76} />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="space-y-0.5">
              <p className="text-[13.5px] font-semibold text-on-surface">Profile avatar</p>
              <FileUpload.Summary emptyLabel="PNG, JPG, WebP or SVG · up to 4 MB" />
            </div>
            <AvatarActions />
          </div>
        </div>
        <FileUpload.Errors />
      </FileUpload.Root>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Catalog Demo wrapper                                                        */
/* -------------------------------------------------------------------------- */

export function FileUploadCatalogDemo({ notify }: { notify: (t: Omit<ToastItem, 'id'>) => void }) {
  return (
    <Tabs defaultValue="dropzone" className="space-y-3.5">
      <TabsList className="flex-wrap rounded-2xl sm:rounded-full">
        <TabsTrigger value="dropzone">Dropzone + List</TabsTrigger>
        <TabsTrigger value="status">Selected indicator</TabsTrigger>
        <TabsTrigger value="compact">Inline & Chips</TabsTrigger>
        <TabsTrigger value="avatar">Avatar picker</TabsTrigger>
      </TabsList>

      <TabsContent value="dropzone">
        <DropzoneListDemo notify={notify} />
      </TabsContent>
      <TabsContent value="status">
        <StatusOnlyDemo />
      </TabsContent>
      <TabsContent value="compact">
        <CompactAndChipsDemo />
      </TabsContent>
      <TabsContent value="avatar">
        <AvatarPickerDemo />
      </TabsContent>
    </Tabs>
  )
}
