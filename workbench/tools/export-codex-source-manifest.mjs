import fs from 'node:fs/promises'
import path from 'node:path'
import {parse} from '@babel/parser'
import postcss from 'postcss'
import {workbench,sha256,walk} from './source-utils.mjs'

const folder=path.resolve(workbench,'../packages/studio/src'),output='source-files.generated.json'
async function collect(dir,prefix=''){
 const entries=await fs.readdir(dir,{withFileTypes:true}),found=[]
 for(const entry of entries){
  const rel=prefix?prefix+'/'+entry.name:entry.name
  if(entry.isDirectory())found.push(...await collect(path.join(dir,entry.name),rel))
  else if(entry.isFile()&&/\.(tsx?|css|json)$/.test(entry.name)&&!['gallery/catalog.ts',output].includes(rel))found.push(rel)
 }
 return found
}
const names=(await collect(folder)).sort()
const known=new Set(names),files={},lock=JSON.parse(await fs.readFile(path.join(workbench,'package-lock.json')))
const packageName=specifier=>specifier.startsWith('@')?specifier.split('/').slice(0,2).join('/'):specifier.split('/')[0]
function localFile(from,specifier){
 const resolved=path.posix.normalize(path.posix.join(path.posix.dirname(from),specifier)).split('?')[0]
 return [resolved,resolved+'.ts',resolved+'.tsx',resolved+'.json',resolved+'.css',resolved+'/index.ts',resolved+'/index.tsx'].find(file=>known.has(file))
}
for(const name of names){
 const bytes=await fs.readFile(path.join(folder,name)),text=bytes.toString(),imports=new Set()
 if(/\.tsx?$/.test(name))walk(parse(text,{sourceType:'module',plugins:['typescript','jsx']}),node=>{
  if(['ImportDeclaration','ExportNamedDeclaration','ExportAllDeclaration','ImportExpression'].includes(node.type)&&node.source?.type==='StringLiteral')imports.add(node.source.value)
  if(node.type==='CallExpression'&&node.callee.type==='Import'&&node.arguments[0]?.type==='StringLiteral')imports.add(node.arguments[0].value)
 })
 if(name.endsWith('.css')){
  postcss.parse(text).walkAtRules('import',rule=>{const match=rule.params.match(/^(?:url\(\s*)?["']([^"']+)["']/);if(match)imports.add(match[1])})
  for(const match of text.matchAll(/url\(\s*(['"]?)([^)]+?)\1\s*\)/g))if(!/^(?:data:|https?:|#)/.test(match[2]))imports.add(match[2])
 }
 const local=[],packages=[],outside=[]
 for(const specifier of imports){
  if(/^(?:data:|https?:|#)/.test(specifier))continue
  if(specifier.startsWith('.')||specifier.startsWith('/')){
   const normalized=path.posix.normalize(path.posix.join(path.posix.dirname(name),specifier)).split('?')[0]
   if(normalized===output)continue
   const target=localFile(name,specifier)
   if(target)local.push(target);else outside.push(specifier)
  }else{
   const dependency=packageName(specifier),version=lock.packages['node_modules/'+dependency]?.version
   if(!version)throw Error('Imported package has no locked version: '+name+' -> '+specifier)
   packages.push(dependency+'@'+version)
  }
 }
 files[name]={sha256:sha256(bytes),imports:[...new Set(local)].sort(),directDependencies:[...new Set(packages)].sort(),outsideImports:outside.sort()}
}
for(const name of names){
 const visited=new Set(),dependencies=new Set(),outside=new Set()
 function visit(current){if(visited.has(current))return;visited.add(current);for(const dependency of files[current].directDependencies)dependencies.add(dependency);for(const specifier of files[current].outsideImports)outside.add(current+' -> '+specifier);for(const child of files[current].imports)visit(child)}
 visit(name)
 files[name].closure=[...visited].sort();files[name].dependencies=[...dependencies].sort();files[name].outsideClosure=[...outside].sort()
}
const report={schemaVersion:1,method:'Canonical TS/TSX import/export/dynamic-import graph plus CSS imports and local URL assets. Runtime and type imports are retained. Versions come from package-lock.json.',packageLockSha256:sha256(await fs.readFile(path.join(workbench,'package-lock.json'))),files}
const rendered=JSON.stringify(report,null,2)+'\n'
if(await fs.readFile(path.join(folder,output),'utf8').catch(()=>null)!==rendered)await fs.writeFile(path.join(folder,output),rendered)
console.log(JSON.stringify({output:'packages/studio/src/'+output,files:names.length,publicEntryFiles:files['index.ts'].closure.length,publicEntryOutside:files['index.ts'].outsideClosure,templateOutside:files['templates.tsx'].outsideClosure}))
if(files['index.ts'].outsideClosure.length||files['templates.tsx'].outsideClosure.length)process.exitCode=1
