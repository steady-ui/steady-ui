import { useState } from 'react'
import { Button, FormField, useForm } from '../core-entry'
import { ModalForm } from '../primitives/business'
import { SteadyExampleStage } from './demo-stage'

export function ModalFormExample() {
  return <SteadyExampleStage id="modal-form"><Example /></SteadyExampleStage>
}

function Example() {
  const [name, setName] = useState('每周报告')
  const form = useForm({ defaultValues: { name } })
  return <>
    <output>{name}</output>
    <ModalForm form={form} title="修改名称" trigger={<Button>编辑</Button>} onSubmit={values => setName(values.name)}>
      <FormField name="name" label="名称" required />
    </ModalForm>
  </>
}
