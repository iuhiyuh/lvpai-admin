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

/**
 * 获取管理员列表
 */
export const getAdminList = () => {
  return callCloudFunction('adminTools', {
    action: 'getAdminList'
  })
}

/**
 * 添加管理员
 */
export const addAdmin = (openid, username) => {
  return callCloudFunction('adminTools', {
    action: 'addAdmin',
    openid,
    username
  })
}

/**
 * 删除管理员
 */
export const removeAdmin = (openid) => {
  return callCloudFunction('adminTools', {
    action: 'removeAdmin',
    openid
  })
}

