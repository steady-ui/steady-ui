import { partColors, sharesOf } from './chart-proportions'

export type SankeyNode = { id: string; label: string; color?: string }
export type SankeyLink = { source: string; target: string; value: number | null; color?: string }
export type SankeyChartData = { nodes: readonly SankeyNode[]; links: readonly SankeyLink[] }

type StageNode = SankeyNode & {
  color: string; order: number; stage: number
  x: number; y: number; height: number
  inbound: Flow[]; outbound: Flow[]
}
type Flow = {
  key: string; source: StageNode; target: StageNode; value: number | null; color: string
  share: number | null; weight: number; start: number; end: number
}
export const plotHeight = 188
export const nodeWidth = 9

export function buildSankey(data: SankeyChartData, width: number) {
  const nodes = new Map<string, StageNode>()
  for (const node of data.nodes) {
    if (nodes.has(node.id)) continue
    const order = nodes.size
    nodes.set(node.id, { ...node, color: node.color ?? partColors[order % partColors.length],
      order, stage: 0, x: 0, y: 0, height: 0, inbound: [], outbound: [] })
  }
  const flows = data.links.flatMap((link, index): Flow[] => {
    const source = nodes.get(link.source), target = nodes.get(link.target)
    if (!source || !target) return []
    const value = link.value !== null && Number.isFinite(link.value) && link.value >= 0 ? link.value : null
    const flow = { key: JSON.stringify([link.source, link.target, index]), source, target, value,
      color: link.color ?? source.color, share: null, weight: 0, start: 0, end: 0 }
    source.outbound.push(flow)
    return [flow]
  })
  for (const { outbound } of nodes.values()) {
    const values = outbound.map(flow => flow.value ?? 0)
    const shares = sharesOf(values)
    if (values.some(value => value > 0)) outbound.forEach((flow, i) => { if (flow.value !== null) flow.share = shares[i] })
  }

  // Scale all positive flows together so the graph uses one unit of thickness.
  const peak = flows.reduce((max, flow) => Math.max(max, flow.value ?? 0), 0)
  if (!peak) return { flows, points: [], ribbons: [], cyclic: false, labelWidth: 0, canvasWidth: width }
  for (const node of nodes.values()) node.outbound = []
  for (const flow of flows) {
    flow.weight = (flow.value ?? 0) / peak
    if (!flow.weight) continue
    flow.source.outbound.push(flow)
    flow.target.inbound.push(flow)
  }
  const points = [...nodes.values()].filter(node => node.inbound.length || node.outbound.length)
  const pending = new Map(points.map(node => [node, node.inbound.length]))
  const queue = points.filter(node => !node.inbound.length)
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i]
    for (const { target } of node.outbound) {
      target.stage = Math.max(target.stage, node.stage + 1)
      const count = pending.get(target)! - 1
      pending.set(target, count)
      if (!count) queue.push(target)
    }
  }
  if (queue.length !== points.length) return { flows, points: [], ribbons: [], cyclic: true, labelWidth: 0, canvasWidth: width }

  const lanes: StageNode[][] = []
  for (const node of points) (lanes[node.stage] ??= []).push(node)
  const inset = Math.min(37, width / 6)
  const canvasWidth = Math.max(width, 2 * inset + nodeWidth + (lanes.length - 1) * 38)
  const step = (canvasWidth - 2 * inset - nodeWidth) / (lanes.length - 1)
  const usableHeight = plotHeight - 25
  const gap = Math.min(18, usableHeight / (2 * lanes.reduce((max, lane) => Math.max(max, lane.length), 1)))
  const weights = (links: readonly Flow[]) => links.reduce((sum, flow) => sum + flow.weight, 0)
  const size = new Map(points.map(node => [node, Math.max(weights(node.inbound), weights(node.outbound))]))
  const totals = lanes.map(lane => lane.reduce((sum, node) => sum + size.get(node)!, 0))
  const scale = lanes.reduce((smallest, lane, i) => Math.min(smallest, (usableHeight - gap * (lane.length - 1)) / totals[i]), Infinity)
  lanes.forEach((lane, i) => {
    let y = 17 + (usableHeight - totals[i] * scale - gap * (lane.length - 1)) / 2
    for (const node of lane) {
      node.x = inset + i * step
      node.y = y
      node.height = size.get(node)! * scale
      y += node.height + gap
    }
  })
  for (const node of points) {
    let outgoing = node.y + (node.height - weights(node.outbound) * scale) / 2
    let incoming = node.y + (node.height - weights(node.inbound) * scale) / 2
    for (const flow of [...node.outbound].sort((a, b) => a.target.order - b.target.order)) {
      flow.start = outgoing
      outgoing += flow.weight * scale
    }
    for (const flow of [...node.inbound].sort((a, b) => a.source.order - b.source.order)) {
      flow.end = incoming
      incoming += flow.weight * scale
    }
  }

  const ribbons = flows.filter(flow => flow.weight > 0).map(flow => {
    const x = flow.source.x + nodeWidth, end = flow.target.x, mid = (x + end) / 2
    const thickness = flow.weight * scale, a = flow.start, b = flow.end
    const path = `M ${x} ${a} C ${mid} ${a}, ${mid} ${b}, ${end} ${b} L ${end} ${b + thickness} C ${mid} ${b + thickness}, ${mid} ${a + thickness}, ${x} ${a + thickness} Z`
    return { ...flow, path, thickness }
  })
  return { flows, points, ribbons, cyclic: false, labelWidth: Math.min(2 * inset, step - 4), canvasWidth }
}
