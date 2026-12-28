import type { SteadyStockHistory } from './stock-workspace-model'

// A fictional exchange with weekday sessions. Warm-up observations precede the dates shown.
const days: string[] = []
for (let t = Date.UTC(2026, 6, 1); t <= Date.UTC(2026, 10, 27); t += 86400000) {
  const date = new Date(t)
  if (date.getUTCDay() > 0 && date.getUTCDay() < 6) days.push(date.toISOString().slice(0, 10))
}
const round = (v: number) => Number(v.toFixed(2))

function sampleHistory(name: string, symbol: string, base: number, seed: number, sector: string, capYi: number): SteadyStockHistory {
  let previous = base, fast = base, slow = base, signal = 0, gain = 0, loss = 0
  const history = days.map((day, i) => {
    const swing = Math.sin(i*.22 + seed) * .042 + Math.sin(i*.68 + seed*.6) * .017 + Math.cos(i*1.9 + seed) * .009
    const close = round(base * (1 + i*(seed % 2 ? .0012 : .0003) + swing))
    const open = round(previous * (1 + Math.sin(i*2.1 + seed)*.005))
    const change = close - previous
    fast += (close-fast)*2/13; slow += (close-slow)*2/27
    const dif = fast-slow
    signal += (dif-signal)*2/10
    gain = (gain*13+Math.max(change,0))/14
    loss = (loss*13+Math.max(-change,0))/14
    previous = close
    return { day, open, close, high: round(Math.max(open,close) + base*.008), low: round(Math.min(open,close) - base*.006),
      volume: round(23 + seed*4 + Math.abs(change)/base*1400 + (1+Math.sin(i*.42))*12),
      dif: round(dif), dea: round(signal), rsi: gain+loss ? round(100*gain/(gain+loss)) : null }
  }).slice(-42)
  const last = history[history.length - 1]
  return { name, symbol, sector, marketCap: capYi * 1e8,
    turnover: round(last.volume * 10000 * (last.open + last.close)/2),
    earnings: [
      { disclosureDay: '2026-10-' + (20+seed), reportPeriod: '2026 Q3', estimateEps: round(.52+seed/10), actualEps: round(.55+seed/10 + Math.cos(seed)*.08) },
      { disclosureDay: '2027-02-' + (10+seed), reportPeriod: '2026 Q4', estimateEps: round(.61+seed/10), actualEps: null },
    ],
    candles: history.map(({ day, open, close, high, low, volume }) => ({ day, open, close, high, low, volume })),
    macd: history.filter((_, i) => i !== 8).map(({day, dif, dea}) => ({day, dif, dea})),
    rsi: history.filter((_, i) => i !== 13).map(({day, rsi}) => ({day, value: rsi})),
  }
}
export function stockSample(isEnglish: boolean) {
  return [
    sampleHistory((isEnglish ? 'Galaxy Tech' : '星河科技'), 'XH.TECH', 105, 1, (isEnglish ? 'Manufacturing and tech' : '制造与科技'), 860), sampleHistory((isEnglish ? 'Pine Energy' : '松岭能源'), 'SL.ENE', 46, 4, (isEnglish ? 'Energy and materials' : '能源材料'), 460),
    sampleHistory((isEnglish ? 'Cloud Manufacturing' : '云帆制造'), 'YF.IND', 73, 2, (isEnglish ? 'Manufacturing and tech' : '制造与科技'), 680), sampleHistory((isEnglish ? 'Clearwater Pharma' : '清川医药'), 'QC.MED', 61, 3, (isEnglish ? 'Consumer and health' : '消费与健康'), 305),
    sampleHistory((isEnglish ? 'Insight Consumer' : '知行消费'), 'ZX.CONS', 32, 5, (isEnglish ? 'Consumer and health' : '消费与健康'), 520), sampleHistory((isEnglish ? 'Ocean Materials' : '海岚材料'), 'HL.MAT', 26, 6, (isEnglish ? 'Energy and materials' : '能源材料'), 250),
  ]

}
export const sampleStockHistories = stockSample(false)
