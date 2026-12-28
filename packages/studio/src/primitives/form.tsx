import { useEffect, useId, useRef, type FormHTMLAttributes, type ReactNode } from 'react'
import {
  FormProvider, useController, useFieldArray,
  type Control, type ControllerRenderProps, type FieldArrayPath, type FieldPath, type FieldValues,
  type SubmitHandler, type UseControllerProps, type UseFieldArrayReturn, type UseFormReturn,
} from 'react-hook-form'
import { SteadyInput, SteadySelect, SteadyCheckbox, type Choice } from './forms'
import { useSteadyConfig } from '../tokens/provider'
import './business-line.css'
import './form.css'

export {
  useForm, useForm as useSteadyForm, useFormContext, useFormContext as useSteadyFormContext,
  useWatch as useFormWatch, useWatch as useSteadyFormWatch,
} from 'react-hook-form'

export type SteadyFormProps<T extends FieldValues> = Omit<FormHTMLAttributes<HTMLFormElement>, 'onSubmit'> & {
  form: UseFormReturn<T>
  onSubmit: SubmitHandler<T>
  /** Warn when leaving the page with unsaved changes. */
  warnOnExit?: boolean
}

export function SteadyForm<T extends FieldValues>({ form, onSubmit, warnOnExit, onReset, className, children, ...props }: SteadyFormProps<T>) {
  const { messages } = useSteadyConfig()
  const { isDirty, isSubmitting, errors } = form.formState
  const busy = useRef(false)
  useEffect(() => {
    if (!warnOnExit || !isDirty) return
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [warnOnExit, isDirty])

  return <FormProvider {...form}>
    <form {...props} noValidate className={['cx-form', className].filter(Boolean).join(' ')}
      aria-busy={isSubmitting} data-dirty={isDirty || undefined}
      onReset={event => {
        onReset?.(event)
        if (event.defaultPrevented) return
        event.preventDefault()
        if (!busy.current) form.reset((form.formState.defaultValues ?? {}) as T)
      }}
      onSubmit={async event => {
        event.preventDefault()
        if (busy.current) return
        busy.current = true
        try {
          await form.handleSubmit(onSubmit)(event)
        } catch (error) {
          form.setError('root.submit', { message: error instanceof Error && error.message || messages.submitError })
        } finally {
          busy.current = false
        }
      }}>
      {children}
      {errors.root?.submit?.message && <div className="cx-form-error" role="alert">{errors.root.submit.message}</div>}
    </form>
  </FormProvider>
}

type FieldBinding<T extends FieldValues, K extends FieldPath<T>> = ControllerRenderProps<T, K> & {
  id: string
  'aria-invalid': boolean
  'aria-required'?: boolean
  'aria-describedby'?: string
}

export type SteadyFormFieldProps<T extends FieldValues, K extends FieldPath<T>> =
  Pick<UseControllerProps<T, K>, 'name' | 'control' | 'rules' | 'defaultValue' | 'disabled' | 'shouldUnregister'> & {
    label: string
    required?: boolean
    help?: ReactNode
    placeholder?: string
  } & (
    | { kind?: 'text' | 'checkbox'; children?: never; options?: never }
    | { kind: 'select'; options: readonly Choice[]; children?: never }
    | { children: (binding: FieldBinding<T, K>) => ReactNode; kind?: never; options?: never }
  )

export function SteadyFormField<T extends FieldValues, K extends FieldPath<T>>({
  label, required, help, placeholder, kind, options, children, rules, ...props
}: SteadyFormFieldProps<T, K>) {
  const { messages } = useSteadyConfig()
  const id = useId()
  const { field, fieldState } = useController<T, K>({
    ...props, rules: { ...rules, required: rules?.required ?? (required ? messages.required : undefined) },
  })
  const error = fieldState.error
  const hint = error ? error.message || messages.required : help
  const mandatory = required ?? Boolean(rules?.required)
  const binding = { ...field, id, 'aria-invalid': !!error, 'aria-required': mandatory || undefined,
    'aria-describedby': hint ? id + '-hint' : undefined }
  const { value, ...control } = binding
  const title = mandatory ? label + ' *' : label
  return <div className="cx-field cx-form-field" data-invalid={!!error || undefined}>
    {(children || !kind || kind === 'text') && <label htmlFor={id}>{title}</label>}
    {children ? children(binding) : kind === 'checkbox' ?
      <SteadyCheckbox {...control} label={title} checked={!!value} /> :
      kind === 'select' ? <SteadySelect {...control} label={title} options={options} value={value ?? ''} /> :
      <SteadyInput {...control} value={value ?? ''} placeholder={placeholder} />}
    {hint && <small id={id + '-hint'} data-error={!!error || undefined} role={error ? 'alert' : undefined}>{hint}</small>}
  </div>
}

export type SteadyFormListProps<T extends FieldValues, K extends FieldArrayPath<T>> = {
  name: K
  control?: Control<T>
  children: (list: UseFieldArrayReturn<T, K>) => ReactNode
}
export function SteadyFormList<T extends FieldValues, K extends FieldArrayPath<T>>({ name, control, children }: SteadyFormListProps<T, K>) {
  const list = useFieldArray<T, K>({ name, control })
  return <div className="cx-form-list">{children(list)}</div>
}

export { SteadyForm as Form, SteadyFormField as FormField, SteadyFormList as FormList }
export type { SteadyFormProps as FormProps, SteadyFormFieldProps as FormFieldProps, SteadyFormListProps as FormListProps }
