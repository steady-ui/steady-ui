export const portfolioBreakdown = {
  title: '持仓按资产类别与标的分布', valueLabel: '市值（万元）',
  data: [
    { label: '权益类', children: [{ label: '沪深300ETF', value: 36 }, { label: '中证500ETF', value: 24 }] },
    { label: '固定收益类', children: [{ label: '国债ETF', value: 21 }, { label: '信用债ETF', value: 9 }] },
    { label: '现金类', children: [{ label: '货币基金', value: 10 }] },
  ],
} as const

export const featureBreakdown = {
  title: '产品功能按模块使用分布', valueLabel: '使用次数',
  data: [
    { label: '分析', children: [{ label: '仪表盘', value: 350 }, { label: '自定义报表', value: 250 }] },
    { label: '协作', children: [{ label: '团队空间', value: 140 }, { label: '评论', value: 100 }] },
    { label: '自动化', children: [{ label: '规则触发', value: 112 }, { label: '定时任务', value: 48 }] },
  ],
} as const
