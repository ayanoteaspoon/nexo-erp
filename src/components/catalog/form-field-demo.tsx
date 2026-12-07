import * as React from 'react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field } from '@/components/ui/field'

export function FieldDemo() {
  const [email, setEmail] = React.useState('ops@valley-iv')
  const [notes, setNotes] = React.useState('')
  const emailError =
    email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)
      ? 'Enter a full email address, like name@company.com.'
      : undefined
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Purchase order" description="Assigned automatically when saved.">
        <Input value="PO-2026-01482" readOnly />
      </Field>
      <Field label="Approver email" required error={emailError}>
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field
        label="Delivery notes"
        hint={`${notes.length}/240`}
        description="Visible to the receiving warehouse."
        className="sm:col-span-2"
      >
        <Textarea
          value={notes}
          maxLength={240}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Dock 3, after 14:00…"
          className="min-h-[72px]"
        />
      </Field>
    </div>
  )
}
