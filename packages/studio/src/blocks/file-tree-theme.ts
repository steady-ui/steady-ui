import source from '../generated/file-tree-styles.generated.json'

/** File tree skin and base CSS rules. The independently
 * installed @pierre/trees engine supplies behavior, virtualization and Shadow DOM. */
export function steadyFileTreeCSS({surface='main',sectioned=false,decorationAlignment='inline',unsafeCSS=''}:{surface?:'main'|'dropdown';sectioned?:boolean;decorationAlignment?:'inline'|'end';unsafeCSS?:string}={}){
  const values:Record<string,string>={
    background:surface==='dropdown'?'var(--color-surface-elevated-secondary)':'var(--color-surface)',
    modifiedColor:sectioned?'var(--color-blue)':'var(--color-codex-git-modified)',
    gitTextColor:sectioned?'var(--trees-item-git-status-color)':'inherit',
    sectionRule:sectioned?"[role='treeitem'][aria-level='1'][aria-posinset='2'] { border-top:1px solid var(--color-border); }":'',
    decorationRule:decorationAlignment==='end'?"[data-item-section='decoration'] { flex:1 0 auto; justify-content:flex-end; }":'',
    ...source.assets,unsafeCSS,
  }
  return source.baseCSS+'\n'+source.skin.replace(/\{\{(\w+)\}\}/g,(_match,key:string)=>values[key]??'')
}
export const steadyFileTreeIcons={set:'complete' as const,spriteSheet:`<svg data-icon-sprite aria-hidden="true" width="0" height="0" xmlns="http://www.w3.org/2000/svg"><symbol id="${source.chevron.name}" viewBox="0 0 12 12">${source.chevron.body}</symbol></svg>`,remap:{'file-tree-icon-chevron':{name:source.chevron.name,width:12,height:12}}}
