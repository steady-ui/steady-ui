import { useState } from 'react'
import { AsyncBoundary } from '../primitives/business'
import { SteadyExampleStage } from './demo-stage'

export function AsyncBoundaryExample() {
  return <SteadyExampleStage id="async-boundary"><Example /></SteadyExampleStage>
}

function Example() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('error')
  return <AsyncBoundary status={status} onRetry={() => {
    setStatus('loading')
    setTimeout(() => setStatus('ready'), 400)
  }}><output>已同步 12 条记录</output></AsyncBoundary>
}
