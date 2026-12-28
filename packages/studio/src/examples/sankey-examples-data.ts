export const portfolioFlow = {
  title: '组合资金流向', valueLabel: '金额/万元',
  data: {
    nodes: [
      { id: 'new', label: '新增资金' }, { id: 'returned', label: '回笼资金' },
      { id: 'equity', label: '股票' }, { id: 'bond', label: '债券' }, { id: 'cash', label: '现金' },
      { id: 'long', label: '长期配置' }, { id: 'reserve', label: '短期备用' },
    ],
    links: [
      { source: 'new', target: 'equity', value: 50 },
      { source: 'new', target: 'bond', value: 20 },
      { source: 'new', target: 'cash', value: 10 },
      { source: 'returned', target: 'equity', value: 10 },
      { source: 'returned', target: 'bond', value: 20 },
      { source: 'returned', target: 'cash', value: 10 },
      { source: 'equity', target: 'long', value: 60 },
      { source: 'bond', target: 'long', value: 30 },
      { source: 'bond', target: 'reserve', value: 10 },
      { source: 'cash', target: 'reserve', value: 20 },
    ],
  },
} as const

export const conversionFlow = {
  title: '产品用户转化路径', valueLabel: '用户数',
  data: {
    nodes: [
      { id: 'visit', label: '访问', color: '#547ac5' },
      { id: 'signup', label: '注册', color: '#399b9a' }, { id: 'no-signup', label: '未注册', color: '#83909f' },
      { id: 'trial', label: '试用', color: '#947ac5' }, { id: 'no-trial', label: '未试用', color: '#83909f' },
      { id: 'paid', label: '付费', color: '#399b9a' }, { id: 'no-pay', label: '未付费', color: '#83909f' },
    ],
    links: [
      { source: 'visit', target: 'signup', value: 400 },
      { source: 'visit', target: 'no-signup', value: 600 },
      { source: 'signup', target: 'trial', value: 240 },
      { source: 'signup', target: 'no-trial', value: 160 },
      { source: 'trial', target: 'paid', value: 96 },
      { source: 'trial', target: 'no-pay', value: 144 },
    ],
  },
} as const
