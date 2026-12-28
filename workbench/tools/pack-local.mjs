import path from 'node:path'
import { workbench } from './source-utils.mjs'
import { packArtifact } from './package-artifact.mjs'

const key = process.argv[2]
if (!['studio', 'notes'].includes(key)) throw new Error('Expected studio or notes')
const pkg = path.resolve(workbench, '../packages', key)
packArtifact(pkg, pkg)
