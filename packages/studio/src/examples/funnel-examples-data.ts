// Fictional counts, in the order candidates or users pass through each stage.
export const stockScreen = {
  label: '选股策略筛选', valueLabel: '股票数', color: 'light-dark(#4378af, #74a2d3)',
  data: [
    { label: '初始股票池', value: 1200 },
    { label: '流动性达标', value: 900 },
    { label: '估值达标', value: 540 },
    { label: '盈利增长', value: 216 },
    { label: '最终入选', value: 54 },
  ],
}
export const userConversion = {
  label: '用户转化', valueLabel: '用户数', color: 'light-dark(#34877f, #66b1a5)',
  data: [
    { label: '访问首页', value: 10000 },
    { label: '浏览商品', value: 6400 },
    { label: '加入购物车', value: 3200 },
    { label: '提交订单', value: 1920 },
    { label: '完成支付', value: 864 },
  ],
}
