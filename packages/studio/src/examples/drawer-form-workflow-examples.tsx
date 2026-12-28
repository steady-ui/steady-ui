import { useState } from 'react'
import { Button, FormField, useForm } from '../core-entry'
import { DrawerForm } from '../primitives/business'
import { SteadyExampleStage } from './demo-stage'

export function DrawerFormExample() {
  return <SteadyExampleStage id="drawer-form"><Example /></SteadyExampleStage>
}

function Example() {
  const [name, setName] = useState('每周报告')
  const form = useForm({ defaultValues: { name } })
  return <>
    <output>{name}</output>
    <DrawerForm form={form} title="修改名称" trigger={<Button>编辑</Button>} onSubmit={values => setName(values.name)}>
      <FormField name="name" label="名称" required />
    </DrawerForm>
  </>
}
