import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { sha256, workbench } from './source-utils.mjs'

const { modules, components } = JSON.parse(await readFile(path.resolve(workbench, '../packages/studio/dist/components.json')))
const baseline = path.join(workbench, 'quality/studio-api.json')
const current = { modules, props: {}, messageKeys: components['codex-provider'].props.messages.keys }
// TypeScript may reorder literal unions as other files are added to the program.
const canonical = type => /^("[^"]+"|undefined|null|true|false)( \| ("[^"]+"|undefined|null|true|false))+$/.test(type)
  ? type.split(' | ').sort().join(' | ') : type
for (const {name, props} of Object.values(components)) {
  const fields = Object.keys(props).sort().map(key => [key, props[key].required, props[key].types.map(canonical).sort()])
  current.props[name] = sha256(JSON.stringify(fields))
}

if (process.argv.includes('--write')) {
  await mkdir(path.dirname(baseline), { recursive: true })
  await writeFile(baseline, JSON.stringify(current, null, 2) + '\n')
  console.log('Updated ' + baseline)
} else {
  const previous = JSON.parse(await readFile(baseline))
  const changes = []
  for (const key of previous.messageKeys ?? []) if (!current.messageKeys.includes(key)) changes.push('- Provider.messages.' + key)
  for (const key of current.messageKeys) if (!previous.messageKeys?.includes(key)) changes.push('+ Provider.messages.' + key)
  for (const entry of new Set([...Object.keys(previous.modules), ...Object.keys(modules)])) {
    const before = new Set(previous.modules[entry])
    const after = new Set(modules[entry])
    for (const name of before) if (!after.has(name)) changes.push('- ' + entry + ' ' + name)
    for (const name of after) if (!before.has(name)) changes.push('+ ' + entry + ' ' + name)
  }
  for (const name of new Set([...Object.keys(previous.props), ...Object.keys(current.props)])) {
    if (previous.props[name] !== current.props[name]) changes.push('Props changed for ' + name)
  }
  if (changes.length) throw Error('Review public changes before running update:studio-api\n' + changes.join('\n'))
  console.log(Object.keys(modules).length + ' entries and ' + Object.keys(current.props).length + ' component signatures checked')
}
