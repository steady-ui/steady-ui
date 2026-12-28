export const strategyScores = {
  title: '策略评分', dimensionKey: 'metric', max: 100, unit: '分',
  series: [
    { key: 'momentum', label: '趋势动量' },
    { key: 'quality', label: '质量低波' },
  ],
  data: [
    { metric: '收益潜力', momentum: 92, quality: 68 },
    { metric: '抗回撤', momentum: 55, quality: 88 },
    { metric: '收益稳定', momentum: 63, quality: 91 },
    { metric: '换手效率', momentum: 52, quality: 85 },
    { metric: '容量', momentum: 86, quality: 72 },
  ],
} as const

export const productCapabilities = {
  title: '产品能力', dimensionKey: 'capability', max: 5, unit: '分',
  series: [
    { key: 'starter', label: '基础版' },
    { key: 'team', label: '团队版' },
    { key: 'enterprise', label: '企业版' },
  ],
  data: [
    { capability: '上手体验', starter: 5, team: 4.5, enterprise: 3.5 },
    { capability: '报表分析', starter: 2, team: 4.5, enterprise: 5 },
    { capability: '协作', starter: 1.5, team: 4.5, enterprise: 4 },
    { capability: '权限管理', starter: 1, team: 3, enterprise: 5 },
    { capability: '集成扩展', starter: 2, team: 3.5, enterprise: 4.5 },
    { capability: '配置灵活性', starter: 2.5, team: 3.5, enterprise: 5 },
  ],
} as const
