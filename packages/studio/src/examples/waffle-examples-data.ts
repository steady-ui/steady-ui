export const strategyOutcomes = {
  title: '策略交易结果分布', valueLabel: '交易笔数',
  data: [
    { label: '盈利', value: 137, color: '#c56861' },
    { label: '持平', value: 18, color: '#8c94a2' },
    { label: '亏损', value: 95, color: '#399789' },
  ],
} as const

export const planMix = {
  title: '产品套餐用户占比', valueLabel: '用户数',
  data: [
    { label: '免费版', value: 637, color: '#547ac5' },
    { label: '专业版', value: 271, color: '#399b9a' },
    { label: '团队版', value: 92, color: '#947ac5' },
  ],
} as const
