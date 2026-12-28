import { useId, useRef, useState } from 'react'
import { SteadyCodeBlock, SteadyMarkdown } from '../primitives/content'
import { SteadyAttachmentBar, SteadyCopy, SteadyModelSelect, SteadySendButton, SteadySwitch } from '../primitives/controls'
import { SteadyButton } from '../primitives/forms'
import { SteadySettingsRow } from '../blocks/settings'
import { SteadyFileTree, SteadyInlineComment, SteadyMessageBubble, SteadyRunLog, SteadyTerminal } from '../blocks/workflow'
import { files, initialEffort, initialModel, messages, models, sampleOutput } from './fixtures'
import { SteadyExampleStage as Stage } from './demo-stage'
import { SteadyAskUserQuestion, createAskUserAnswer, normalizeAskUserQuestions } from '../blocks/ask-user-question'
import type { AskUserSubmission } from '../blocks/ask-user-question'

const questionImage = (color: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><rect width="240" height="240" fill="${color}"/><circle cx="120" cy="120" r="64" fill="white" fill-opacity=".35"/></svg>`)}`
const demoQuestions = normalizeAskUserQuestions([
  { type: 'single_select', question: '先从哪个方向开始？', options: ['完善交互流程', '整理视觉细节'], free_text_placeholder: '或填写其他方向' },
  { type: 'multi_select', question: '需要覆盖哪些内容？', options: ['键盘操作', '浅色和深色主题', '禁用与选中状态'], free_text_placeholder: '补充其他内容' },
  { type: 'free_text', question: '还有什么需要注意？', free_text_placeholder: '填写你的要求' },
  { type: 'single_select', question: '选择一个参考色调', visual_options: [{ asset_id: 'blue', label: '蓝色', image_url: questionImage('#316795') }, { asset_id: 'green', label: '绿色', image_url: questionImage('#47765d') }], allow_custom_text: false },
  { type: 'image_upload', question: '添加一张参考图片', image_upload: { required: true, sources: ['gallery'] } },
])

export function AskUserQuestionExample() {
  const [answers, setAnswers] = useState(() => demoQuestions.map(() => createAskUserAnswer()))
  const [active, setActive] = useState(0)
  const [submission, setSubmission] = useState<AskUserSubmission | null>(null)
  const [status, setStatus] = useState('')
  return <Stage id="ask-user-question">
    <div className="cx-demo-actions">{demoQuestions.map((question, index) => <SteadyButton key={index} aria-pressed={active === index} onClick={() => setActive(index)}>{question.inputKind === 'text' ? question.type === 'single_select' ? '单选' : '多选' : question.inputKind === 'free_text' ? '自由文本' : question.inputKind === 'visual' ? '图片选项' : '图片上传'}</SteadyButton>)}</div>
    <SteadyAskUserQuestion questions={demoQuestions} value={answers} onChange={setAnswers} activeQuestion={active} onActiveQuestionChange={setActive} sourceMessageId="example-question"
      onSubmit={(payload, detail) => { setSubmission(payload); setStatus(detail.dismiss ? '已关闭，保留已有回答' : '已提交回答') }} onSkip={index => setStatus(`已跳过第 ${index + 1} 题`)}
      onInvalidFiles={items => setStatus(`请选择支持的图片：${items.map(item => item.name).join('、')}`)} />
    <p className="cx-demo-note" role="status">{status || `第 ${active + 1} 题，共 ${demoQuestions.length} 题`}</p>
    {submission && <details><summary>查看提交结果</summary><pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{JSON.stringify(submission, null, 2)}</pre></details>}
  </Stage>
}

export function AttachmentsExample() {
  const initial = ['theme.css', { id: 'notes', name: 'notes.md', status: 'error' as const, error: '网络连接中断' }]
  const [items, setItems] = useState(initial)
  const [retry, setRetry] = useState('')
  return <Stage id="attachments"><SteadyAttachmentBar attachments={items}
    onRetry={item => setRetry(`已请求重试 ${item.name}`)} onRemove={(index) => setItems(items.filter((_, i) => i !== index))} />
    {retry && <output>{retry}</output>}
    <div className="cx-demo-actions"><SteadyButton disabled={items.length === initial.length} onClick={() => setItems(initial)}>恢复附件</SteadyButton></div>
  </Stage>
}

export function ModelExample() {
  const [model, setModel] = useState(initialModel)
  return <Stage id="model-select"><div className="cx-demo-actions"><SteadyModelSelect model={model} models={models} onModelChange={setModel} />
    <span className="cx-demo-note" role="status">已选：{models.find((item) => item.id === model)?.label}</span></div></Stage>
}

export function ReasoningEffortExample() {
  const [model, setModel] = useState(initialModel)
  const [effort, setEffort] = useState(initialEffort)
  return <Stage id="reasoning-effort"><div className="cx-demo-actions">
    <SteadyModelSelect model={model} models={models} onModelChange={setModel} effort={{ value: effort, onChange: setEffort }} />
  </div></Stage>
}

export function SendExample() {
  const [running, setRunning] = useState(false)
  return <Stage id="send-button"><div className="cx-demo-actions">
    <SteadySendButton running={running} onSend={() => setRunning(true)} onStop={() => setRunning(false)} />
    <span role="status">{running ? '正在生成 · 可停止' : '任务已就绪'}</span>
  </div></Stage>
}

export function MessageExample() {
  return <Stage id="message-bubble">{messages.slice(0, 2).map((message) => <SteadyMessageBubble key={message.id} message={message} />)}</Stage>
}

const sampleCode = 'export const appearance = "system"\nexport const fontSize = 13'
export function CodeBlockExample() {
  return <Stage id="code-block"><SteadyCodeBlock language="typescript" filename="preferences.ts" text={sampleCode} /></Stage>
}

export function MarkdownExample() {
  const noteId = useId()
  const noteRef = useRef<HTMLLIElement>(null)
  const noteReferenceRef = useRef<HTMLAnchorElement>(null)
  return <Stage id="markdown"><SteadyMarkdown>
    <h1>界面迭代记录</h1>
    <p>一次清楚的交付，需要说明改了什么，也需要让读者顺着内容找到依据。这篇示例记录把图片、正文、列表、引用、表格和代码放在同一条阅读路径里，用来观察长内容的排版。</p>
    <p>以下内容均为演示。可以切换浅色与深色主题，或缩窄窗口，比较中文、English、数字 0123456789 和标点在连续段落中的表现。</p>

    <h2>图片与图注</h2>
    <p>先用一张界面截图交代上下文，再用文字说明需要关注的位置。横向截图沿正文宽度展示，图注紧跟图片。</p>
    <figure>
      <img src="/template-previews/codex-session.jpg" alt="Codex 会话界面：左侧是项目导航，正文展示工具记录与命令确认，下方是消息输入框。" width={680} height={425} decoding="async" />
      <figcaption>图 1 · 会话模板中的导航、正文和输入区域。</figcaption>
    </figure>
    <p>小尺寸插图保留自己的比例，不必铺满整行。图片也可以作为链接，打开后查看原图。</p>
    <figure className="cx-markdown-figure-compact">
      <a href="/carousel/floral.webp" target="_blank" rel="noreferrer" aria-label="在新标签页查看花卉插图原图">
        <img src="/carousel/floral.webp" alt="白色背景上，明黄色花朵与深蓝色枝叶交错的方形版画插图。" width={640} height={640} loading="lazy" decoding="async" />
      </a>
      <figcaption>图 2 · 方形插图；点击可查看原图。</figcaption>
    </figure>

    <h2>阅读层级与行内格式</h2>
    <p><strong>重要结论用粗体突出</strong>，<em>补充语气用斜体表达</em>，<del>已经取消的安排保留删除线</del>。文件名 <code>preferences.ts</code>、命令 <code>npm run check</code> 和变量 <code>--cx-surface</code> 使用行内代码；需要追溯样式时，可以打开<a href="#steady-ui/reference">发布版出处</a>。</p>
    <p><mark>需要再次确认的内容可以高亮标记</mark>。快捷键用 <kbd>⌘</kbd> + <kbd>K</kbd> 表示；上下标适合写 H<sub>2</sub>O、m<sup>2</sup>，缩写 <abbr title="User Interface，用户界面">UI</abbr> 则保留完整释义。</p>
    <h3>把结论写在前面</h3>
    <p>先交代这次迭代解决的问题，再解释具体选择。对于一段较长的说明，读者应当能通过标题快速定位，也能连续阅读而不被过多的强调打断。单个段落承载一个主要意思，细节留在紧随其后的段落里。</p>
    <h4>补充上下文</h4>
    <p>同一个组件可能出现在侧栏、弹窗和会话正文里。描述问题时，把使用位置、触发动作和期望结果写在一起，比单独罗列样式数值更容易理解。</p>
    <h5>记录约束</h5>
    <p>已有组件继续使用相同的语义变量；演示中的代码和数据可以替换为调用方自己的内容。</p>
    <h6>附注</h6>
    <p>较低层级的标题仍保留独立语义，适合放置局部说明。六级标题在这里完整展示，便于对照各层的字号、字重与间距。</p>

    <hr />
    <h2>列表与任务</h2>
    <p>无序列表用于归类，有序列表表达先后顺序。嵌套项应当保持清楚的缩进，换行后的文字也应与所属条目的正文对齐。</p>
    <ul>
      <li>内容与排版
        <ul><li>标题、段落与中英文混排。</li><li>长链接、行内代码以及跨行后的阅读节奏。
          <ul><li>三级列表继续保留独立的缩进和标记。</li></ul>
        </li></ul>
      </li>
      <li>交互与状态
        <ul><li>用键盘聚焦链接和复制按钮。</li><li>在浅色、深色和窄窗口中查看同一份内容。</li></ul>
      </li>
      <li>一条较长的列表项：当说明需要换行时，保持条目内部的连续性，不让下一行退回列表标记的位置，也不让文字超出正文边界。</li>
    </ul>
    <ol>
      <li>先确认当前页面和要观察的内容。</li>
      <li>逐项比较不同状态。
        <ol><li>查看默认排版。</li><li>缩窄窗口，检查表格和代码的滚动区域。</li></ol>
      </li>
      <li>把结果整理成可复查的记录，再交给下一位使用者。</li>
    </ol>
    <h3>发布前清单</h3>
    <ul className="cx-markdown-tasks">
      <li><label><input type="checkbox" checked disabled readOnly />补齐标题、段落与行内格式示例</label></li>
      <li><label><input type="checkbox" checked disabled readOnly />为表格与代码保留独立的横向滚动</label></li>
      <li><label><input type="checkbox" disabled readOnly />将示例内容替换为实际项目记录</label></li>
    </ul>
    <p>任务项展示文档中的完成状态，为只读示例。</p>

    <h2>引用与说明</h2>
    <blockquote>
      <p><strong>先让信息容易理解，再让细节经得起检查。</strong></p>
      <p>引用可以包含多个段落，也可以放入 <code>inline code</code> 和<a href="#steady-ui/components/steady-code-block">相关组件链接</a>，用来区分原话、补充说明与正文。</p>
      <blockquote><p>嵌套引用保留自己的层级，用于引用中的进一步说明。</p></blockquote>
    </blockquote>
    <p>回到正文后，文字恢复正常颜色。分隔线可以把已经结束的讨论与下一组内容分开。</p>

    <h3>术语与补充材料</h3>
    <dl>
      <dt>语义变量</dt>
      <dd>用名称表达文字、背景和边框的用途，让同一个元素自然适应浅色与深色主题。</dd>
      <dt>图注</dt>
      <dd>紧随图片的简短说明，用来解释画面中的重点或补充来源。</dd>
    </dl>
    <details>
      <summary>展开查看图片使用建议</summary>
      <p>优先选择能支撑正文的图片，并给出准确的替代文本。截图保留足够的文字细节；装饰性插图保持适当尺寸，让读者能继续阅读。</p>
      <ul><li>图片加载前预留比例，减少页面跳动。</li><li>长图保持原始比例，窄屏按正文宽度缩放。</li><li>深色主题保留图片本身的颜色。</li></ul>
    </details>
    <p>不影响主线的补充说明可以放到文末脚注中<sup><a id={`${noteId}-ref`} ref={noteReferenceRef} href={`#${noteId}`} aria-label="阅读脚注 1" onClick={event => { event.preventDefault(); noteRef.current?.focus() }}>[1]</a></sup>，阅读结束后也能回到引用处。</p>
    <hr />

    <h2>表格对照</h2>
    <p>下面的记录是示例数据。文字列靠左、分类列居中、数量列靠右；窗口较窄时，只在表格区域内横向滚动。</p>
    <div className="cx-markdown-table" role="region" aria-label="内容覆盖示例表，可横向滚动" tabIndex={0}>
      <table>
        <thead><tr><th scope="col">内容</th><th scope="col">示例</th><th scope="col" align="center">类别</th><th scope="col" align="right">数量</th><th scope="col">观察重点</th></tr></thead>
        <tbody>
          <tr><td>标题层级</td><td><code>h1–h6</code></td><td align="center">正文</td><td align="right">6</td><td>字号、字重与段前间距</td></tr>
          <tr><td>列表</td><td>无序、有序、任务项</td><td align="center">结构</td><td align="right">3</td><td>嵌套缩进与多行对齐</td></tr>
          <tr><td>图片</td><td>横向截图、方形插图</td><td align="center">媒体</td><td align="right">2</td><td>比例、图注与链接</td></tr>
          <tr><td>代码块</td><td>TypeScript、JSON</td><td align="center">代码</td><td align="right">2</td><td>等宽字体、复制与横向滚动</td></tr>
          <tr><td>主题</td><td>浅色、深色</td><td align="center">外观</td><td align="right">2</td><td>正文、边框与行内代码对比</td></tr>
        </tbody>
      </table>
    </div>

    <h2>代码与长文本</h2>
    <p>短命令直接放在行内，如 <code>npm run dev</code>；多行内容使用独立代码块。工具栏显示文件名，复制按钮会复制完整代码。</p>
    <SteadyCodeBlock language="typescript" filename="preferences.ts" text={'type Appearance = "light" | "dark" | "system"\n\nexport const preferences = {\n  appearance: "system" as Appearance,\n  fontSize: 13,\n  notifications: true,\n}\n\nexport function updateAppearance(appearance: Appearance) {\n  return { ...preferences, appearance }\n}'} />
    <p>结构化数据同样使用等宽排版。下面保留了一行较长的内容，可以用来检查代码区的横向滚动。</p>
    <SteadyCodeBlock language="json" filename="example.json" text={'{\n  "title": "Markdown 排版示例",\n  "themes": ["light", "dark"],\n  "sections": ["headings", "paragraphs", "inline-formatting", "nested-lists", "task-lists", "blockquotes", "tables", "code-blocks"],\n  "readOnly": true\n}'} />
    <p>长标识符也应保持在内容区域内：<code>workspace_preferences_appearance_follow_system_with_accessible_keyboard_navigation</code>。普通段落可以换行，代码块保留原始缩进和换行。</p>
    <h3>读完之后</h3>
    <p>一篇长文会反复切换叙述、列举和举例。检查时既要看单个元素，也要从头向下阅读，确认标题与段落之间有清楚的停顿，引用和表格结束后仍能自然接回正文。</p>

    <section className="cx-markdown-footnotes" aria-label="脚注">
      <h2>脚注</h2>
      <ol>
        <li id={noteId} ref={noteRef} tabIndex={-1}>本文图片复用组件库中的本地素材，示例内容不代表实际项目的交付记录。<a href={`#${noteId}-ref`} aria-label="返回脚注 1 的引用处" onClick={event => { event.preventDefault(); noteReferenceRef.current?.focus() }}>返回正文 ↩</a></li>
      </ol>
    </section>
  </SteadyMarkdown></Stage>
}

export function RunLogExample() {
  return <Stage id="run-log"><SteadyRunLog status="示例检查通过" output={sampleOutput} /></Stage>
}

export function FileTreeExample() {
  const [active, setActive] = useState(files[0].path)
  return <Stage id="file-tree"><div className="cx-demo-mini"><SteadyFileTree paths={files.map(({ path }) => path)} active={active} onSelect={setActive} />
    <p className="cx-demo-note" role="status">{active}</p></div></Stage>
}

export function TerminalExample() {
  return <Stage id="terminal"><SteadyTerminal output={sampleOutput} />
    <div className="cx-demo-actions"><SteadyCopy text={sampleOutput} /></div></Stage>
}

export function CommentExample() {
  const [open, setOpen] = useState(true)
  const [comment, setComment] = useState('')
  return <Stage id="inline-comment">
    {open ? <SteadyInlineComment onSubmit={(text) => { setComment(text); setOpen(false) }} onCancel={() => setOpen(false)} /> :
      <div className="cx-demo-actions"><SteadyButton onClick={() => setOpen(true)}>添加评论</SteadyButton></div>}
    <p className="cx-demo-note" role="status">{comment && `已评论：${comment}`}</p>
  </Stage>
}

export function SettingsRowExample() {
  const [checked, setChecked] = useState(true)
  return <Stage id="settings-row"><SteadySettingsRow title="任务完成通知" description="任务完成时显示一条提示。">
    <SteadySwitch tone="accent" label="任务完成通知" checked={checked} onChange={setChecked} />
  </SteadySettingsRow></Stage>
}
