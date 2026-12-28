export const strategyRiskGauge = {
  title: '策略风险评分', value: 68, min: 0, max: 100, unit: '分',
  ticks: [0, 25, 50, 75, 100],
  sections: [
    { value: 35, label: '低风险', color: '#3b9c89' },
    { value: 60, label: '中风险', color: '#6899ca' },
    { value: 80, label: '偏高', color: '#c88c3f' },
    { value: 100, label: '高风险', color: '#cb6964' },
  ],
} as const

export const serviceHealthGauge = {
  title: '产品服务健康度', value: 99.3, min: 90, max: 100, unit: '%',
  ticks: [90, 95, 98, 100],
  sections: [
    { value: 95, label: '异常', color: '#cb6964' },
    { value: 98, label: '需关注', color: '#c88c3f' },
    { value: 100, label: '健康', color: '#3b9c89' },
  ],
} as const
