import { useSteadyText } from '../tokens/locale'
import {useEffect,useRef} from 'react'
import {FileTree,useFileTree} from '@pierre/trees/react'
import {steadyFileTreeCSS,steadyFileTreeIcons} from './file-tree-theme'
import './file-tree.css'

export interface SteadyFileTreeProps {
  paths:readonly string[];active?:string;onSelect:(path:string)=>void
  height?:number|string;initialExpandedPaths?:readonly string[]
}

/** File tree wrapper with path-list and single-file selection callback API. */
export function SteadyFileTree({paths,active,onSelect,height=320,initialExpandedPaths}:SteadyFileTreeProps){
  const translate = useSteadyText()
  const current=useRef({paths,active,onSelect}),synchronizing=useRef(false),selected=useRef(active),pathsKey=JSON.stringify(paths)
  current.current={paths,active,onSelect}
  const {model}=useFileTree({
    paths,flattenEmptyDirectories:false,initialExpansion:initialExpandedPaths===undefined?'open':'closed',initialExpandedPaths,
    initialSelectedPaths:active?[active]:[],itemHeight:28,icons:steadyFileTreeIcons,unsafeCSS:steadyFileTreeCSS(),search:false,stickyFolders:true,fileTreeSearchMode:'hide-non-matches',
    onSelectionChange:selection=>{
      if(synchronizing.current)return
      const file=selection.find(path=>current.current.paths.includes(path))
      if(file){selected.current=file;current.current.onSelect(file)}
    },
  })
  const previousPaths=useRef(pathsKey)
  useEffect(()=>{
    if(previousPaths.current===pathsKey)return
    synchronizing.current=true
    model.resetPaths(current.current.paths)
    selected.current=undefined
    previousPaths.current=pathsKey
    synchronizing.current=false
  },[model,pathsKey])
  useEffect(()=>{
    if(selected.current===active)return
    synchronizing.current=true
    selected.current=active
    for(const selected of model.getSelectedPaths())if(selected!==active)model.getItem(selected)?.deselect()
    if(active&&!model.getSelectedPaths().includes(active))model.getItem(active)?.select()
    synchronizing.current=false
  },[model,active,pathsKey])
  return <nav className="cx-file-tree" aria-label={translate('File tree', "文件树")} style={{height}}><FileTree model={model}/></nav>
}
