export const strategyReturn = {
  title: '策略收益达标', value: 11.4, target: 10, min: -5, unit: '%',
  ranges: [
    { value: 0, label: '亏损' },
    { value: 10, label: '未达标' },
    { value: 15, label: '达标' },
  ],
} as const

export const conversionGoal = {
  title: '产品转化目标', value: 4.2, target: 5, min: 0, unit: '%',
  ranges: [
    { value: 3, label: '偏低' },
    { value: 5, label: '接近目标' },
    { value: 8, label: '达标' },
  ],
} as const
