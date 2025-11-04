/**
 * 全局配置文件
 */

// 微信云开发环境 ID
export const CLOUD_ENV_ID = 'cloud1-5g85ndiq8179fa8d'

// API 基础配置
export const API_CONFIG = {
  timeout: 30000,
  retryTimes: 3
}

// 分页配置
export const PAGE_CONFIG = {
  pageSize: 20,
  pageSizes: [10, 20, 50, 100]
}

// 订单状态映射
export const ORDER_STATUS = {
  pending: { text: '待处理', type: 'warning' },
  processing: { text: '制作中', type: 'primary' },
  completed: { text: '已完成', type: 'success' }
}

// 支付状态映射
export const PAYMENT_STATUS = {
  unpaid: { text: '未支付', type: 'info' },
  paid: { text: '已支付', type: 'success' },
  refunding: { text: '退款中', type: 'warning' },
  refunded: { text: '已退款', type: 'danger' }
}

// 优惠券状态映射
export const COUPON_STATUS = {
  unused: { text: '未使用', type: 'success' },
  used: { text: '已使用', type: 'info' },
  expired: { text: '已过期', type: 'danger' }
}

// 用户状态映射
export const USER_STATUS = {
  active: { text: '正常', type: 'success' },
  inactive: { text: '禁用', type: 'danger' }
}

