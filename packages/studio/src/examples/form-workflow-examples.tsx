import { useState } from 'react'
import { Button, useForm, Form, FormField, useFormWatch } from '../core-entry'
import { SteadyExampleStage } from './demo-stage'

export function FormExample() {
  return <SteadyExampleStage id="form"><Example /></SteadyExampleStage>
}

function Example() {
  const [saved, setSaved] = useState('')
  const form = useForm({ mode: 'onBlur', defaultValues: { title: '', period: 'week', notify: false, email: '' } })
  const notify = useFormWatch({ control: form.control, name: 'notify' })
  const { isDirty, isSubmitting } = form.formState
  return <Form form={form} warnOnExit onSubmit={values => {
    setSaved(values.title)
    form.reset(values)
  }}>
    <FormField control={form.control} name="title" label="报告名称" required placeholder="输入报告名称"
      rules={{ validate: async value => {
        await new Promise(resolve => setTimeout(resolve, 100))
        return value.trim() !== '重复' || '名称已存在'
      } }} />
    <FormField name="period" kind="select" label="发送周期"
      options={[{ value: 'week', label: '每周' }, { value: 'month', label: '每月' }]} />
    <FormField name="notify" kind="checkbox" label="完成后邮件通知" />
    {notify && <FormField name="email" label="收件人" required shouldUnregister
      rules={{ pattern: { value: /.+@.+[.].+/, message: '请输入邮箱地址' } }} />}
    <div className="cx-form-actions">
      <output>{isDirty ? '尚未保存' : saved && '已保存 ' + saved}</output>
      <Button type="reset">重置</Button>
      <Button type="submit" tone="solid" disabled={isSubmitting}>保存</Button>
    </div>
  </Form>
}
