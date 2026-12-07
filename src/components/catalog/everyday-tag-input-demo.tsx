import * as React from 'react'
import type { CatalogItemContext } from '@/components/catalog/tier1-items'
import { Field } from '@/components/ui/field'
import { TagInput } from '@/components/ui/tag-input'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function TagInputDemo({ notify }: CatalogItemContext) {
  const [labels, setLabels] = React.useState(['urgent', 'reactor', 'valley-iv'])
  const [emails, setEmails] = React.useState<string[]>([])
  const [emailError, setEmailError] = React.useState<string | null>(null)

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Field label="Labels" description="Enter, comma or Tab adds. Backspace twice removes the last." hint={`${labels.length}/8`}>
        <TagInput
          value={labels}
          onValueChange={setLabels}
          max={8}
          normalize={(raw) => raw.trim().toLowerCase().replace(/\s+/g, '-')}
          onReject={(tag, reason) => notify({ title: `“${tag}”: ${reason}` })}
          placeholder="Add a label…"
        />
      </Field>
      <Field
        label="Invite by email"
        required
        description="Paste a comma- or newline-separated list."
        error={emailError ?? undefined}
      >
        <TagInput
          value={emails}
          onValueChange={(next) => {
            setEmails(next)
            setEmailError(null)
          }}
          validate={(tag) => (EMAIL.test(tag) ? null : 'Not an email address')}
          onReject={(tag, reason) => setEmailError(`${tag}: ${reason}`)}
          chipVariant="outlined"
          placeholder="name@company.com"
        />
      </Field>
    </div>
  )
}
