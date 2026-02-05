/**
 * 统计分析 API
 * 统一调用 adminStatistics 云函数
 */
import { callCloudFunction } from './cloudFunction'

/**
 * ==================== 数据概览相关 ====================
 */

/**
 * 获取数据概览统计
 */
export const getDashboardStats = () => {
  return callCloudFunction('adminStatistics', {
    action: 'getDashboardStats'
  })
}

/**
 * 获取订单趋势
 * @param {string} period - 'week' 或 'month'
 */
export const getOrderTrend = (period = 'week') => {
  return callCloudFunction('adminStatistics', {
    action: 'getOrderTrend',
    period
  })
}

/**
 * 获取收入趋势
 * @param {string} period - 'week' 或 'month'
 */
export const getRevenueTrend = (period = 'week') => {
  return callCloudFunction('adminStatistics', {
    action: 'getRevenueTrend',
    period
  })
}

/**
 * 获取套系使用排行
 */
export const getPackageRank = () => {
  return callCloudFunction('adminStatistics', {
    action: 'getPackageRank'
  })
}

/**
 * 获取场景热度
 */
export const getScenicHeat = () => {
  return callCloudFunction('adminStatistics', {
    action: 'getScenicHeat'
  })
}

/**
 * 获取支付方式分布
 */
export const getPaymentMethodDistribution = () => {
  return callCloudFunction('adminStatistics', {
    action: 'getPaymentMethodDistribution'
  })
}

/**
 * 获取最近订单
 * @param {number} limit - 返回数量
 */
export const getRecentOrders = (limit = 10) => {
  return callCloudFunction('adminStatistics', {
    action: 'getRecentOrders',
    limit
  })
}

/**
 * ==================== 财务统计相关 ====================
 */

/**
 * 获取财务统计
 */
export const getFinanceStats = () => {
  return callCloudFunction('adminStatistics', {
    action: 'getFinanceStats'
  })
}

/**
 * 获取充值记录
 * @param {object} filters - 筛选条件 { startDate, endDate }
 */
export const getRechargeRecords = (filters = {}) => {
  return callCloudFunction('adminStatistics', {
    action: 'getRechargeRecords',
    filters
  })
}

/**
 * 获取消费记录（已支付订单）
 * @param {object} filters - 筛选条件 { startDate, endDate }
 */
export const getConsumeRecords = (filters = {}) => {
  return callCloudFunction('adminStatistics', {
    action: 'getConsumeRecords',
    filters
  })
}

/**
 * ==================== 生成照片相关 ====================
 */

/**
 * 获取生成照片列表
 * @param {object} filters - 筛选条件 { orderId, status }
 * @param {number} page - 页码
 * @param {number} pageSize - 每页数量
 */
export const getGeneratedPhotos = (filters = {}, page = 1, pageSize = 12) => {
  return callCloudFunction('adminStatistics', {
    action: 'getGeneratedPhotos',
    filters,
    page,
    pageSize
  })
}

/**
 * 删除生成的照片
 * @param {string} orderId - 订单ID
 */
export const deleteGeneratedPhotos = (orderId) => {
  return callCloudFunction('adminStatistics', {
    action: 'deleteGeneratedPhotos',
    orderId
  })
}

/**
 * 获取「去逛逛」点击统计
 */
export const getShopLinkClickStats = () => {
  return callCloudFunction('adminStatistics', {
    action: 'getShopLinkClickStats'
  })
}


