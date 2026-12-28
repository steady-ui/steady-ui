import { useState } from 'react'
import { Form, FormField, useForm, Button } from '../core-entry'
import { SteadyExampleStage } from './demo-stage'

export function FormFieldExample() {
  return <SteadyExampleStage id="form-field"><Example /></SteadyExampleStage>
}

function Example() {
  const form = useForm({ mode: 'onChange', defaultValues: { code: 'ABC', confirm: '' } })
  const [result, setResult] = useState('')
  return <Form form={form} onSubmit={values => setResult(values.code)}>
    <FormField control={form.control} name="code" label="项目代号" required rules={{ deps: ['confirm'] }} />
    <FormField control={form.control} name="confirm" label="再次确认" required
      rules={{ validate: (v, values) => v === values.code || '两次输入不一致' }} />
    <div className="cx-form-actions"><output>{result}</output><Button type="submit">确认</Button></div>
  </Form>
}
