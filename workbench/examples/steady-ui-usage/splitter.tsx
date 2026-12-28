import { Splitter, Theme } from '@steady-ui/studio'
import '@steady-ui/studio/styles.css'

export default function Example() {
  return <Theme windowType="browser">
    <div style={{ height: 180 }}>
      <Splitter label="标的列表宽度" min={25} max={70} defaultValue={38}
        first={<section><h2>自选标的</h2><p>星河软件</p></section>}
        second={<section><h2>研究记录</h2><p>跟踪成交量和行业涨幅。</p></section>} />
    </div>
  </Theme>
}
