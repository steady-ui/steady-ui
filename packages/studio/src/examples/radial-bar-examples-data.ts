export const strategyAttainment = {
  title: '策略目标达成率', max: 100, unit: '%', valueLabel: '达成率',
  data: [
    { label: '趋势动量', value: 92.5 },
    { label: '质量低波', value: 81 },
    { label: '行业轮动', value: 67.5 },
    { label: '均衡配置', value: 100 },
  ],
} as const

export const featureUsage = {
  title: '产品功能使用率', max: 100, unit: '%', valueLabel: '使用率',
  data: [
    { label: '数据看板', value: 76 },
    { label: '团队协作', value: 59 },
    { label: '自定义报表', value: 43 },
    { label: '自动化', value: 28 },
  ],
} as const
