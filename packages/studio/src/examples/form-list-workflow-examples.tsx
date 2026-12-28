import { useState } from 'react'
import { Form, FormList, FormField, Button, useForm } from '../core-entry'
import { SteadyExampleStage } from './demo-stage'

export function FormListExample() {
  return <SteadyExampleStage id="form-list"><Example /></SteadyExampleStage>
}

function Example() {
  const form = useForm({ defaultValues: { recipients: [{ name: '林岚' }] } })
  const [total, setTotal] = useState(0)
  return <Form form={form} onSubmit={values => setTotal(values.recipients.length)}>
    <FormList name="recipients" control={form.control}>
      {({ fields, append, remove }) => <>
        {fields.map((field, i) => <div className="cx-business-line" key={field.id}>
          <FormField control={form.control} name={`recipients.${i}.name`} label={'收件人 ' + (i + 1)} required />
          <Button tone="ghost" disabled={fields.length === 1} onClick={() => remove(i)}>移除</Button>
        </div>)}
        <div className="cx-form-actions">
          <output>{total ? '已保存 ' + total + ' 人' : ''}</output>
          <Button onClick={() => append({ name: '' })}>添加收件人</Button>
          <Button type="submit" tone="solid">保存</Button>
        </div>
      </>}
    </FormList>
  </Form>
}
