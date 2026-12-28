import { useSteadyText } from '../tokens/locale'
import { useId, useRef, useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { HexColorPicker } from 'react-colorful'
import { ChevronDown, Copy, Download } from 'lucide-react'
import { SteadyDialog, SteadySwitch } from '../primitives/controls'
import { SteadyOptionMenu } from '../primitives/forms'
import type { Choice } from '../primitives/forms'
import { SteadySettingsRow } from './settings-primitives'
import {SourceRange} from '../primitives/range'
import {SourceSettingsPopoverContent} from '../primitives/overlay-primitives'
import '../generated/settings-color-styles.generated.css'
import { steadyThemePresets, exportSteadyTheme, getSteadyThemePreset, importSteadyTheme, normalizeSteadyTheme } from '../tokens/theme-model'
import type { SteadyChromeTheme, SteadyThemeVariant, SteadyFontFamily } from '../tokens/theme-model'

/** Swatch popover and partial hex draft are independent controls. */
export function SteadyThemeColor({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const [open,setOpen] = useState(false), trigger=useRef<HTMLButtonElement>(null)
  return <Popover.Root open={open} onOpenChange={open => { setOpen(open); if (!open) setDraft(null) }}><div className="cx-theme-color">
    <Popover.Trigger asChild><button ref={trigger} type="button" className="cx-theme-swatch" style={{ backgroundColor: value }}><span className="cx-theme-color-label">{label}</span></button></Popover.Trigger>
    <input aria-label={label} spellCheck={false} type="text" value={(draft ?? value).toUpperCase()} onBlur={() => setDraft(null)}
      onClick={event => event.stopPropagation()} onPointerDown={event => event.stopPropagation()}
      onChange={event => { const text = '#' + event.currentTarget.value.replace(/[^0-9a-f]/gi, '').slice(0, 6); setDraft(text); if (/^#[0-9a-f]{6}$/i.test(text)) { setDraft(null); onChange(text.toLowerCase()) } }} />
  </div><SourceSettingsPopoverContent trigger={trigger} align="end" className="w-auto rounded-xl p-3"><HexColorPicker className="cx-theme-color-picker" color={value} onChange={onChange} /></SourceSettingsPopoverContent></Popover.Root>
}

export function SteadyThemeEditor({ variant, value, onChange, codeThemeId = 'codex', onCodeTheme, fonts = [], codeThemes, advanced = false, showTitle = false, backdropSupported = true }: {
  variant: SteadyThemeVariant; value?: Partial<SteadyChromeTheme>; onChange: (theme: SteadyChromeTheme, codeThemeId?: string) => void
  codeThemeId?: string; onCodeTheme?: (id: string) => void; fonts?: readonly SteadyFontFamily[]; codeThemes?: readonly Choice[]
  advanced?: boolean; showTitle?: boolean; backdropSupported?: boolean
}) {
  const translate = useSteadyText()
  const theme = normalizeSteadyTheme(value, variant), title = variant === 'light' ? translate('Light', '浅色') : translate('Dark', '深色')
  const [importing, setImporting] = useState(false), [text, setText] = useState(''), [message, setMessage] = useState('')
  const status = useId()
  const patch = (next: Partial<SteadyChromeTheme>) => onChange(normalizeSteadyTheme({ ...theme, ...next }, variant))
  const availableThemes = codeThemes ?? [{ value: 'codex', label: 'Codex' }, ...Object.entries(steadyThemePresets).filter(([, modes]) => variant in modes).map(([id]) => ({ value: id, label: id.replaceAll('-', ' ') }))]
  const families = [{ value: '', label: translate('System default', '系统默认') }, ...fonts]
  function fontFace(role: 'ui' | 'content' | 'code') {
    const family = fonts.find(font => font.value === theme.fonts[role]), faces = family?.faces ?? [], key = `${role}Face` as const
    if (faces.length < 2) return <button className="cx-option-trigger" type="button" disabled>{translate('Regular', '常规')}<ChevronDown aria-hidden /></button>
    return <SteadyOptionMenu label={translate('{title} {role} font style', '{title}{role}字体样式', { title, role: role === 'ui' ? translate('interface', '界面') : role === 'code' ? translate('code', '代码') : translate('content', '内容') })} value={theme.fonts[key]?.postscriptName ?? faces[0].postscriptName} options={faces.map(face => ({ value: face.postscriptName, label: face.fullName }))} onChange={name => patch({ fonts: { ...theme.fonts, [key]: name === faces[0].postscriptName ? undefined : faces.find(face => face.postscriptName === name) } })} />
  }
  return <div className="cx-theme-editor" data-variant={variant}>
    {showTitle && <h4>{title}</h4>}
    <div className="cx-settings-group">
      {!advanced && <SteadySettingsRow title={translate('Theme', "主题")} variant="nested"><div className="cx-theme-share">
      <button type="button" className="cx-icon" aria-label={translate("Import {title} theme", "导入{title}主题", { title })} onClick={() => { setImporting(true); setMessage('') }}><Download aria-hidden /></button>
      <button type="button" className="cx-icon" aria-label={translate("Copy {title} theme", "复制{title}主题", { title })} onClick={async () => { try { await navigator.clipboard.writeText(exportSteadyTheme(theme, variant, codeThemeId)); setMessage(translate('Theme copied', '已复制主题')) } catch { setMessage(translate('Clipboard unavailable', '无法访问剪贴板')) } }}><Copy aria-hidden /></button>
      <SteadyOptionMenu label={translate("{title} theme", "{title}主题", { title })} value={codeThemeId} options={availableThemes} onChange={id => { onCodeTheme?.(id); onChange(id in steadyThemePresets || id === 'codex' ? getSteadyThemePreset(id, variant) : theme, id) }} />
    </div></SteadySettingsRow>}

      {!advanced && <>{([{ role: 'accent', label: translate('Accent', '强调色') }, { role: 'surface', label: translate('Background', '背景色') }, { role: 'ink', label: translate('Foreground', '前景色') }] as const).map(({ role, label }) => <SteadySettingsRow size="compact" key={role} title={label}><SteadyThemeColor label={`${title}${label}`} value={theme[role]} onChange={color => patch({ [role]: color, ...(role === 'accent' ? { accentSource: 'custom' as const } : {}) })} /></SteadySettingsRow>)}
        <SteadySettingsRow size="compact" title={translate('Font', "字体")}><SteadyOptionMenu label={translate("{title} interface font", "{title}界面字体", { title })} value={theme.fonts.ui ?? ''} options={families} onChange={ui => patch({ fonts: { ...theme.fonts, ui: ui || null, uiFace: undefined } })} /></SteadySettingsRow>
</>}
      {advanced && <><SteadySettingsRow size="compact" title={translate('Interface font style', "界面字体样式")}>{fontFace('ui')}</SteadySettingsRow>
        <SteadySettingsRow size="compact" title={translate('Content font', "内容字体")}><SteadyOptionMenu label={translate("{title} content font", "{title}内容字体", { title })} value={theme.fonts.content ?? ''} options={[{ value: '', label: translate('Match interface font', '与界面字体相同') }, ...fonts]} onChange={content => patch({ fonts: { ...theme.fonts, content: content || null, contentFace: undefined } })} />{fontFace('content')}</SteadySettingsRow>
        <SteadySettingsRow size="compact" title={translate('Code font', "代码字体")}><SteadyOptionMenu label={translate("{title} code font", "{title}代码字体", { title })} value={theme.fonts.code ?? ''} options={families} onChange={code => patch({ fonts: { ...theme.fonts, code: code || null, codeFace: undefined } })} />{fontFace('code')}</SteadySettingsRow>
        {backdropSupported && <SteadySettingsRow size="compact" title={translate('Translucent sidebar', "半透明侧栏")}><SteadySwitch label={translate("{title} translucent sidebar", "{title}半透明侧栏", { title })} checked={!theme.opaqueWindows} onChange={opaque => patch({ opaqueWindows: !opaque })} /></SteadySettingsRow>}
        <SteadySettingsRow size="compact" title={translate('Contrast', "对比度")}><div className="cx-theme-contrast"><SourceRange min="0" max="100" step="1" aria-label={translate("{title} contrast", "{title}对比度", { title })} style={{background:`linear-gradient(90deg, color-mix(in srgb, ${theme.accent} 35%, ${theme.surface}) 0%, ${theme.accent} 32%, ${theme.accent} 100%)`,color:'var(--color-text)'}} value={theme.contrast} onChange={event => patch({ contrast: Number(event.currentTarget.value) })} /><output>{theme.contrast}</output></div></SteadySettingsRow></>}
    </div>
    <span className="cx-theme-status" id={status} role="status">{message}</span>
    <SteadyDialog title={translate("Import {title} theme", "导入{title}主题", { title })} open={importing} onOpenChange={setImporting}>
      <form className="cx-theme-import" onSubmit={event => { event.preventDefault(); try { const imported = importSteadyTheme(text, variant); onChange(imported.theme, imported.codeThemeId); onCodeTheme?.(imported.codeThemeId); setImporting(false); setText(''); setMessage(translate('Theme imported', '已导入主题')) } catch (error) { setMessage(error instanceof Error ? error.message : translate('Unable to import theme', '无法导入主题')) } }}>
        <label>{translate('Theme string', '主题字符串')}<textarea autoFocus aria-label={translate('Theme string', "主题字符串")} aria-describedby={status} value={text} onChange={event => setText(event.currentTarget.value)} placeholder="codex-theme-v1:…" /></label>
        {message && <p role="alert">{message}</p>}<footer><button className="cx-btn" type="button" onClick={() => setImporting(false)}>{translate('Cancel', '取消')}</button><button className="cx-btn" data-tone="solid" type="submit">{translate('Import theme', '导入主题')}</button></footer>
      </form>
    </SteadyDialog>
  </div>
}
