import * as React from 'react'
import {
  Controller,
  type Control,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
} from 'react-hook-form'
import { Field, type FieldProps } from './field'

export interface FormFieldProps<TValues extends FieldValues, TName extends FieldPath<TValues>>
  extends Omit<FieldProps, 'error' | 'children'> {
  control: Control<TValues>
  name: TName
  /** Render the control; spread `field` onto inputs, or map value/onChange for pickers. */
  render: (field: ControllerRenderProps<TValues, TName>) => React.ReactNode
}

/**
 * react-hook-form Controller + Signal Field in one: label, description,
 * required mark and the validation message (from any resolver, e.g. zod)
 * are wired to the control automatically.
 *
 *   <FormField control={form.control} name="email" label="Email" required
 *     render={(field) => <Input type="email" {...field} />} />
 */
export function FormField<TValues extends FieldValues, TName extends FieldPath<TValues>>({
  control,
  name,
  render,
  ...fieldProps
}: FormFieldProps<TValues, TName>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field {...fieldProps} error={fieldState.error?.message}>
          {render(field)}
        </Field>
      )}
    />
  )
}
