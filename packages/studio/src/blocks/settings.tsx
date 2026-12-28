import { useSteadyText } from '../tokens/locale'
import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Bell, ChevronDown, Monitor, Search, Settings2 } from 'lucide-react'
import { SteadySegmented, SteadySwitch } from '../primitives/controls'
import { SteadyButton, SteadyCheckbox, SteadyOptionMenu } from '../primitives/forms'
import {MenuChevron} from '../primitives/menu-primitives'
import type { Choice } from '../primitives/forms'
import { SteadyThemeEditor } from './settings-theme-editor'
import { SteadyFontSize, SteadySettingsRow } from './settings-primitives'
import { SteadySidebarItem } from './sidebar-item'
import type { SteadyChromeTheme, SteadyThemeVariant, SteadyFontFamily } from '../tokens/theme-model'
import { normalizeSteadyTheme, resetSteadyAdvancedTheme } from '../tokens/theme-model'
import { useSteadyPortalTheme } from '../tokens/theme'
import previews from '../generated/settings-previews.generated.json'
import './workflow.css'
import './settings.css'
export { SteadySettingsRow, SteadyFontSize, SteadySettingsValueRow, SteadySettingsHint, SteadySettingsPlaceholder, SteadySettingsActionRow, SteadySettingsRadio } from './settings-primitives'
export type { SteadySettingsControlAttributes, SteadySettingsActionRowProps, SteadySettingsRadioProps } from './settings-primitives'
export { SteadyThemeEditor, SteadyThemeColor } from './settings-theme-editor'
export * from '../tokens/theme-model'
export type SettingsPage = 'general' | 'appearance' | 'notifications'
export type Appearance = 'system' | 'light' | 'dark'
export type SteadyPreferences = {
  theme: Appearance; language: string; alerts: boolean; sounds: boolean
  openTarget?: string; terminalShell?: string; sendShortcut?: string; followUp?: string; preventSleep?: boolean
  uiFontSize?: string; codeFontSize?: string; diffMarkers?: string; pointerCursors?: boolean; fontSmoothing?: boolean
  reducedMotion?: 'system' | 'on' | 'off'; themes?: Partial<Record<SteadyThemeVariant, Partial<SteadyChromeTheme>>>
  codeThemes?: Partial<Record<SteadyThemeVariant, string>>; separateThemeModes?: boolean
  workspaceDirectory?: string; macMenuBar?: boolean; confirmBeforeClose?: 'never' | 'keyboardOnly' | 'always'
  defaultView?: 'full' | 'sidebar'; defaultFullView?: boolean; terminalLocation?: 'bottom' | 'right'; bottomPanel?: boolean
  autoArchive?: boolean; autoArchiveDays?: number; compressHistory?: boolean; showPredictions?: boolean; showEducationalTips?: boolean
  plainTextComposer?: boolean; contextWindowUsage?: boolean; reasoningEfforts?: readonly string[]; serviceTier?: string
  turnNotification?: 'off' | 'unfocused' | 'always'; permissionNotifications?: boolean; questionNotifications?: boolean
  notificationSound?: string
}
export type SteadySettingsHost = {
  fonts?: readonly SteadyFontFamily[]; codeThemes?: readonly Choice[]; backdropSupported?: boolean
  onChooseDirectory?: () => Promise<string | undefined>; onOpenLicenses?: () => void
  onPreviewSound?: (id: string) => void; onImportSound?: () => Promise<Choice | undefined>; sounds?: readonly Choice[]
  onCommit?: (value: SteadyPreferences) => Promise<void>
  serviceTiers?: readonly Choice[]; reasoningEfforts?: readonly Choice[]; cloudWorkspace?: boolean; educationalTips?: boolean; predictions?: boolean; historyCompression?: boolean
}
export type SteadySettingsSection = { id: string; title: string; icon?: ReactNode; group?: string; content: ReactNode }
const zhSettings = [{ id: 'general', title: '通用', icon: Settings2 }, { id: 'appearance', title: '外观', icon: Monitor }, { id: 'notifications', title: '通知', icon: Bell }] as const
const enSettings = [{ id: 'general', title: 'General', icon: Settings2 }, { id: 'appearance', title: 'Appearance', icon: Monitor }, { id: 'notifications', title: 'Notifications', icon: Bell }] as const
const zhAppearances = [{ value: 'system', label: '系统' }, { value: 'light', label: '浅色' }, { value: 'dark', label: '深色' }] as const
const enAppearances = [{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }] as const
const options = (entries: readonly (readonly [string, string])[]): Choice[] => entries.map(([value, label]) => ({ value, label }))
function ThemePreview({ mode }: { mode: Appearance }) {
  const prefix = useId().replaceAll(':', '')
  const fragment = (key: keyof typeof previews.fragments) => <span dangerouslySetInnerHTML={{ __html: previews.fragments[key].replaceAll('id="', `id="${prefix}-`).replaceAll('url(#', `url(#${prefix}-`) }} />
  return <span className="cx-theme-preview" aria-hidden>{mode === 'system' ? <span className="cx-theme-halves">{fragment('systemLight')}{fragment('systemDark')}</span> : fragment(mode)}</span>
}
/** Settings pages within a navigation/content boundary. Native services are host inputs. */
export function SteadySettings({ page, onPage, value, onChange, platform = 'macOS', openTargets = [], terminalShells = [], host = {}, sections = [], activeSection, onSection }: {
  page: SettingsPage; onPage: (page: SettingsPage) => void; value: SteadyPreferences; onChange: (value: SteadyPreferences) => void
  platform?: 'macOS' | 'windows' | 'linux'; openTargets?: readonly Choice[]; terminalShells?: readonly Choice[]
  host?: SteadySettingsHost; sections?: readonly SteadySettingsSection[]; activeSection?: string; onSection?: (id: string) => void
}) {
  const translate = useSteadyText()
  const isEnglish = translate.english
  const settings = isEnglish ? enSettings : zhSettings
  const appearances = isEnglish ? enAppearances : zhAppearances
  const [advanced, setAdvanced] = useState(false), [query, setQuery] = useState(''), [error, setError] = useState('')
  const [systemDark, setSystemDark] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches)
  const confirmed = useRef(value), revision = useRef(0), queue = useRef(Promise.resolve())
  const content = useRef<HTMLElement>(null), advancedId = useId(), modeName = useId(), portal = useSteadyPortalTheme()
  useEffect(() => { const media = matchMedia('(prefers-color-scheme: dark)'), sync = () => setSystemDark(media.matches); media.addEventListener('change', sync); return () => media.removeEventListener('change', sync) }, [])
  useEffect(() => { if (!host.onCommit) confirmed.current = value }, [host.onCommit, value])
  useEffect(() => { content.current?.querySelectorAll<HTMLElement>('[data-setting-title]').forEach(row => { row.hidden = !!query && !row.textContent?.toLocaleLowerCase().includes(query.toLocaleLowerCase()) }) }, [query, value, page, advanced])
  function change(next: SteadyPreferences) {
    setError(''); onChange(next)
    if (!host.onCommit) return
    const current = ++revision.current, commit = host.onCommit
    queue.current = queue.current.then(async () => { try { await commit(next); confirmed.current = next; if (current === revision.current) setError('') } catch (cause) { if (current === revision.current) { onChange(confirmed.current); setError(cause instanceof Error ? cause.message : translate('Unable to save settings', '保存设置失败')) } } })
  }
  const set = <K extends keyof SteadyPreferences>(key: K, next: SteadyPreferences[K]) => change({ ...value, [key]: next })
  const toggle = (key: keyof SteadyPreferences, title: string, description: string, fallback: boolean) => <SteadySettingsRow title={title} description={description}><SteadySwitch label={title} checked={(value[key] as boolean | undefined) ?? fallback} onChange={checked => set(key, checked)} /></SteadySettingsRow>
  const select = (key: keyof SteadyPreferences, title: string, description: string, choices: readonly Choice[], fallback: string) => <SteadySettingsRow title={title} description={description}><SteadyOptionMenu label={title} value={(value[key] as string | undefined) ?? fallback} options={choices} onChange={selected => key === 'turnNotification' ? change({ ...value, turnNotification: selected as SteadyPreferences['turnNotification'], alerts: selected !== 'off' }) : set(key, selected as never)} /></SteadySettingsRow>
  const variant: SteadyThemeVariant = value.theme === 'system' ? (portal['data-theme'] ?? (systemDark ? 'dark' : 'light')) : value.theme
  const variants: SteadyThemeVariant[] = value.separateThemeModes ? ['light', 'dark'] : [variant]
  const advancedChanged = value.separateThemeModes || value.uiFontSize != null && value.uiFontSize !== '14' || value.codeFontSize != null && value.codeFontSize !== '12' || value.reducedMotion != null && value.reducedMotion !== 'system' || value.diffMarkers === 'symbols' || value.pointerCursors || value.fontSmoothing === false || (['light', 'dark'] as const).some(mode => { const theme = normalizeSteadyTheme(value.themes?.[mode], mode), base = normalizeSteadyTheme(undefined, mode); return theme.contrast !== base.contrast || host.backdropSupported !== false && theme.opaqueWindows !== base.opaqueWindows || theme.fonts.code != null || theme.fonts.content != null || theme.fonts.uiFace != null || theme.fonts.codeFace != null || theme.fonts.contentFace != null })
  const extension = sections.find(section => section.id === activeSection)
  const soundChoices = [{ value: 'default', label: translate('Default', '默认') }, { value: 'classic', label: translate('Classic', '经典') }, { value: 'none', label: translate('None', '无') }, ...['Basso', 'Glass', 'Ping', 'Pop', 'Purr', 'Tink'].map(value => ({ value, label: value })), ...host.sounds ?? []]
  const notificationRows = <div className="cx-settings-group">
    {select('turnNotification', translate('Task completion', '任务完成通知'), translate('Choose when to get notified about completed tasks.', '选择何时接收任务完成通知。'), options([['off', translate('Close', '关闭')], ['unfocused', translate('Only when the app is in the background', '仅在应用不在前台时')], ['always', translate('Always', '始终')]]), value.alerts ? 'unfocused' : 'off')}
    {toggle('permissionNotifications', translate('Permission requests', '权限请求'), translate('Get notified when Codex needs approval.', 'Codex 需要批准时发送通知。'), true)}{toggle('questionNotifications', translate('Questions', '问题'), translate('Get notified when Codex needs your input.', 'Codex 需要你的回答时发送通知。'), true)}
    <SteadySettingsRow title={translate('Notification sound', "通知声音")} description={translate('Sound for all task notifications.', "所有任务通知使用的声音。")}><SteadyOptionMenu label={translate('Notification sound', "通知声音")} value={value.notificationSound ?? (value.sounds ? 'default' : 'none')} options={soundChoices} onChange={sound => { change({ ...value, notificationSound: sound, sounds: sound !== 'none' }); host.onPreviewSound?.(sound) }} />{host.onImportSound && <button className="cx-btn" type="button" onClick={async () => { const sound = await host.onImportSound?.(); if (sound) set('notificationSound', sound.value) }}>{translate('Import sound', '导入声音')}</button>}</SteadySettingsRow>
  </div>
  return <div className="cx-settings">
    <nav aria-label={translate('Settings categories', "设置分类")}><h2>{translate('Settings', '设置')}</h2><div className="cx-settings-search"><Search aria-hidden /><input aria-label={translate('Search settings', "搜索设置")} placeholder={translate('Search settings', "搜索设置")} value={query} onChange={event => setQuery(event.currentTarget.value)} /></div>
      {settings.map(({ id, title, icon: Icon }) => <SteadySidebarItem key={id} label={title} icon={<Icon aria-hidden />} active={!extension && page === id} onClick={() => { onSection?.(''); onPage(id) }} />)}
      {sections.map((section, index) => <div key={section.id}>{section.group && section.group !== sections[index - 1]?.group && <h3>{section.group}</h3>}<SteadySidebarItem label={section.title} icon={section.icon} active={activeSection === section.id} onClick={() => onSection?.(section.id)} /></div>)}
    </nav>
    <section ref={content} aria-label={extension?.title ?? settings.find(({ id }) => id === page)?.title} data-settings-panel-slug={extension?.id ?? { general: 'general-settings', appearance: 'appearance', notifications: 'notifications' }[page]}>
      <h2>{extension?.title ?? settings.find(({ id }) => id === page)?.title}</h2>{error && <p role="alert" className="cx-settings-error">{error}</p>}
      {extension ? extension.content : page === 'general' ? <>
        <h3 className="cx-settings-section-title">{translate('General', '通用')}</h3><div className="cx-settings-group">
          {host.onChooseDirectory && <SteadySettingsRow title={translate('Workspace directory', "工作区目录")} description={translate('Default directory for new projects.', "新项目默认使用的目录。")}><button className="cx-btn" type="button" onClick={async () => { const directory = await host.onChooseDirectory?.(); if (directory) set('workspaceDirectory', directory) }}>{value.workspaceDirectory || translate('Choose directory', '选择目录')}</button></SteadySettingsRow>}
          <SteadySettingsRow title={translate('Open with', "默认打开方式")} description={translate('Default app for files and folders.', "文件和文件夹默认打开的位置。")}>{openTargets.length ? <SteadyOptionMenu label={translate('Open with', "默认打开方式")} value={value.openTarget ?? openTargets[0].value} onChange={next => set('openTarget', next)} options={openTargets} /> : <SteadyButton className="cx-option-trigger" data-size="toolbar" disabled><span className="cx-option-trigger-copy">{translate('No apps available', '未找到可用目标')}</span><MenuChevron/></SteadyButton>}</SteadySettingsRow>
          {platform === 'windows' && select('terminalShell', translate('Integrated terminal shell', '集成终端 Shell'), translate('Choose the shell for the integrated terminal.', '选择集成终端使用的 Shell。'), terminalShells.length ? terminalShells : options([['powershell', 'PowerShell'], ['commandPrompt', translate('Command Prompt', '命令提示符')]]), 'powershell')}
          {select('language', translate('Language', '界面语言'), translate('Language for the app interface.', '应用界面使用的语言。'), options([['简体中文', translate('Simplified Chinese', '简体中文')], ['English', 'English']]), '简体中文')}
          {platform === 'macOS' && toggle('macMenuBar', translate('Show Codex in the menu bar', '在菜单栏显示 Codex'), translate('Access Codex from the macOS menu bar.', '从 macOS 菜单栏快速访问 Codex。'), true)}
          {select('confirmBeforeClose', translate('Confirm before closing', '关闭窗口前确认'), translate('Choose when to confirm closing a desktop window.', '选择关闭桌面窗口时何时要求确认。'), options([['never', translate('Never', '从不')], ['keyboardOnly', translate('Only when closing with the keyboard', '仅通过键盘关闭时')], ['always', translate('Always', '始终')]]), 'keyboardOnly')}
          {toggle('defaultFullView', translate('Full view by default', '默认使用完整视图'), translate('Open content tabs in full view in new chats.', '在新聊天中以完整视图打开内容标签页。'), value.defaultView === 'full')}
          {host.cloudWorkspace && <>{toggle('bottomPanel', translate('Bottom panel', '底部面板'), translate('Show bottom panel controls in the title bar.', '在应用标题栏中显示底部面板控件。'), true)}<SteadySettingsRow title={translate('Default terminal location', "默认终端位置")} description={translate('Choose where shortcuts and environment actions open terminal tabs.', "选择终端快捷键和环境操作在何处打开终端标签页。")}><SteadySegmented label={translate('Default terminal location', "默认终端位置")} value={value.terminalLocation ?? 'bottom'} options={options([['bottom', translate('Bottom', '底部')], ['right', translate('Right', '右侧')]])} onChange={next => set('terminalLocation', next as 'bottom' | 'right')} /></SteadySettingsRow></>}
          {platform !== 'windows' && toggle('preventSleep', translate('Prevent sleep while running', '运行时防止休眠'), translate('Keep your computer awake while Codex runs tasks.', 'Codex 运行任务时保持电脑唤醒。'), false)}
          <SteadySettingsRow title={translate('Auto-archive inactive chats', "自动归档不活跃的聊天")} description={translate('Archive local chats after a period of inactivity.', "将一段时间未活动的本地聊天归档。")}><SteadyOptionMenu label={translate('Auto-archive inactive chats', "自动归档不活跃的聊天")} value={String(value.autoArchiveDays ?? (value.autoArchive ? 30 : 0))} options={[0, 1, 7, 14, 30, 90].map(days => ({ value: String(days), label: days ? translate("{days} days", "{days} 天", { days }) : translate('Never', '永不') }))} onChange={days => set('autoArchiveDays', Number(days))} /></SteadySettingsRow>
          {host.historyCompression && toggle('compressHistory', translate('Compress local history', '压缩本地历史记录'), translate('Compress older local chats to save disk space. Takes effect after restarting Codex.', '压缩较早的本地聊天记录以节省磁盘空间。重启 Codex 后生效。'), false)}
          {!!host.serviceTiers?.length && select('serviceTier', translate('Service tier', '服务层级'), translate('Default service tier for new chats.', '新会话默认使用的服务层级。'), host.serviceTiers, host.serviceTiers[0].value)}
          {!!host.reasoningEfforts?.length && <SteadySettingsRow title={translate('Reasoning effort', "推理强度")} description={translate('Reasoning levels available in the model picker.', "模型选择器中可用的推理强度。")}><div className="cx-settings-efforts">{host.reasoningEfforts.map(choice => <SteadyCheckbox key={choice.value} label={choice.label}
            checked={value.reasoningEfforts?.includes(choice.value) ?? true} onChange={checked => {
              const current = value.reasoningEfforts ?? host.reasoningEfforts!.map(item => item.value)
              set('reasoningEfforts', checked ? [...current, choice.value] : current.filter(id => id !== choice.value))
            }} />)}</div></SteadySettingsRow>}
          {host.onOpenLicenses && <SteadySettingsRow title={translate('Open-source licenses', "开源许可")}><button className="cx-btn" type="button" onClick={host.onOpenLicenses}>{translate('View licenses', '查看许可')}</button></SteadySettingsRow>}
        </div><h3 className="cx-settings-section-title">{translate('Composer', '输入框')}</h3><div className="cx-settings-group">
          {host.predictions && toggle('showPredictions', translate('Show predictions', '显示预测'), translate('Predict your next message from the conversation.', '根据对话预测你的下一条消息。'), true)}{host.educationalTips && toggle('showEducationalTips', translate('Show tips', '显示使用提示'), translate('Show feature tips in the composer.', '在输入框中显示功能提示。'), true)}
          {toggle('plainTextComposer', translate('Plain text composer', '纯文本输入框'), translate('Keep Markdown and links as plain text while editing.', '在编辑时保留 Markdown 和链接的原始文本。'), false)}{toggle('contextWindowUsage', translate('Context window usage', '上下文窗口用量'), translate('Show current context usage in the composer.', '在输入框中显示当前上下文窗口用量。'), false)}
          {select('sendShortcut', translate('Send message', '发送消息'), translate('Choose the keyboard shortcut for sending messages.', '选择在输入框中发送消息的快捷键。'), options([['enter', 'Enter'], ['cmdAlways', platform === 'macOS' ? '⌘ Enter' : 'Ctrl Enter']]), 'enter')}
          {select('followUp', translate('Follow-ups', '后续消息'), translate('Queue follow-ups or steer the current task while it runs.', '运行任务时，将后续消息加入队列或用于调整当前任务。'), options([['queue', translate('Queue', '加入队列')], ['steer', translate('Steer', '调整当前任务')]]), 'queue')}
        </div><h3 className="cx-settings-section-title">{translate('Notifications', '通知')}</h3>{notificationRows}
      </> : page === 'appearance' ? <>
        <h3 className="cx-settings-section-title">{translate('Appearance', '视觉风格')}</h3><div className="cx-settings-group"><SteadySettingsRow title={translate('Mode', "模式")} variant="nested"><div className="cx-theme-samples" role="radiogroup" aria-label={translate('Color mode', "颜色模式")}>{appearances.map(({ value: mode, label }) => <label key={mode} title={label}><input type="radio" name={modeName} aria-label={label} checked={value.theme === mode} onChange={() => set('theme', mode)} /><ThemePreview mode={mode} /></label>)}</div></SteadySettingsRow></div>
        {variants.map(mode => <SteadyThemeEditor key={mode} variant={mode} value={value.themes?.[mode]} codeThemeId={value.codeThemes?.[mode]} fonts={host.fonts} codeThemes={host.codeThemes} showTitle={variants.length > 1} onChange={(next, codeThemeId) => change({ ...value, themes: { ...value.themes, [mode]: next }, ...(codeThemeId ? { codeThemes: { ...value.codeThemes, [mode]: codeThemeId } } : {}) })} />)}
        <button className="cx-settings-advanced cx-btn" type="button" aria-expanded={advanced} aria-controls={advancedId} onClick={() => setAdvanced(!advanced)}>{translate('Advanced', '高级')}<ChevronDown aria-hidden /></button>
        {advanced && <div id={advancedId} className="cx-settings-advanced-content"><div className="cx-settings-group">
          <SteadySettingsRow title={translate('Interface font size', "界面字号")} description={translate('Set the base font size for the interface.', "调整应用界面使用的基础字号。")}><SteadyFontSize label={translate('Interface font size', "界面字号")} value={value.uiFontSize ?? '14'} min={11} max={16} onSave={next => set('uiFontSize', next)} /></SteadySettingsRow>
          <SteadySettingsRow title={translate('Code font size', "代码字号")} description={translate('Set the code font size in chats and diffs.', "调整会话和差异视图中的代码字号。")}><SteadyFontSize label={translate('Code font size', "代码字号")} value={value.codeFontSize ?? '12'} min={8} max={24} onSave={next => set('codeFontSize', next)} /></SteadySettingsRow>
        </div><div className="cx-settings-group"><SteadySettingsRow title={translate('Reduce motion', "减少动态效果")} description={translate('Reduce animations or follow system settings.', "减少动画或跟随系统设置。")}><SteadySegmented label={translate('Reduce motion', "减少动态效果")} value={value.reducedMotion ?? 'system'} options={options([['system', translate('System', '系统')], ['on', translate('On', '开启')], ['off', translate('Close', '关闭')]])} onChange={next => set('reducedMotion', next as SteadyPreferences['reducedMotion'])} /></SteadySettingsRow>{toggle('separateThemeModes', translate('Separate light and dark themes', '分别设置浅色和深色主题'), translate('Show settings for both themes.', '同时显示两个模式的主题设置。'), false)}</div>
          {variants.map(mode => <SteadyThemeEditor key={mode} variant={mode} value={value.themes?.[mode]} advanced showTitle={variants.length > 1} backdropSupported={host.backdropSupported} onChange={next => change({ ...value, themes: { ...value.themes, [mode]: next } })} />)}
          <div className="cx-settings-group"><SteadySettingsRow title={translate('Diff markers', "差异标记")} description={translate('Use color or +/− signs to identify changes.', "使用颜色或 +/− 标记显示更改。")}><SteadySegmented label={translate('Diff markers', "差异标记")} value={value.diffMarkers ?? 'color'} onChange={next => set('diffMarkers', next)} options={options([['color', translate('Color', '颜色')], ['symbols', '+/−']])} /></SteadySettingsRow>{toggle('pointerCursors', translate('Pointer cursor', '指针光标'), translate('Show a pointer over interactive elements.', '悬停在可交互元素上时显示指针。'), false)}{platform === 'macOS' && toggle('fontSmoothing', translate('Font smoothing', '字体平滑'), translate('Use native macOS font antialiasing.', '使用原生 macOS 字体抗锯齿。'), true)}</div>
          {advancedChanged && <button className="cx-btn cx-settings-reset" type="button" onClick={() => change({ ...value, themes: { light: resetSteadyAdvancedTheme(value.themes?.light, 'light', host.backdropSupported), dark: resetSteadyAdvancedTheme(value.themes?.dark, 'dark', host.backdropSupported) }, separateThemeModes: false, uiFontSize: '14', codeFontSize: '12', reducedMotion: 'system', diffMarkers: 'color', pointerCursors: false, fontSmoothing: true })}>{translate('Reset appearance', '重置外观设置')}</button>}
        </div>}
      </> : notificationRows}
    </section>
  </div>
}
