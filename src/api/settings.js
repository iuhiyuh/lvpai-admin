/**
 * 系统设置 API
 */
import { callCloudFunction } from './cloudFunction'

/**
 * 获取系统配置
 */
export const getSystemConfig = () => {
  return callCloudFunction('adminTools', {
    action: 'getSystemConfig'
  })
}

/**
 * 更新系统配置
 */
export const updateSystemConfig = (config) => {
  return callCloudFunction('adminTools', {
    action: 'updateSystemConfig',
    config
  })
}

/**
 * 清理过期优惠券
 */
export const clearExpiredCoupons = () => {
  return callCloudFunction('adminTools', {
    action: 'clearExpiredCoupons'
  })
}

/**
 * 清理已删除订单
 */
export const clearDeletedOrders = () => {
  return callCloudFunction('adminTools', {
    action: 'clearDeletedOrders'
  })
}

