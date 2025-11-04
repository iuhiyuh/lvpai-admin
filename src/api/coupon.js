/**
 * 优惠券管理 API
 */
import { callCloudFunction } from './cloudFunction'

/**
 * 获取所有优惠券（管理员）
 */
export const getAllCoupons = (page = 1, pageSize = 20, filters = {}) => {
  return callCloudFunction('adminTools', {
    action: 'getAllCoupons',
    page,
    pageSize,
    filters
  })
}

/**
 * 获取用户优惠券列表
 */
export const getUserCoupons = (openid) => {
  return callCloudFunction('couponManager', {
    action: 'getUserCoupons',
    openid
  })
}

/**
 * 创建优惠券（管理员）
 */
export const createCoupon = (couponInfo) => {
  return callCloudFunction('adminTools', {
    action: 'createCoupon',
    ...couponInfo
  })
}

/**
 * 分配优惠券给用户
 */
export const distributeCoupon = (data) => {
  return callCloudFunction('adminTools', {
    action: 'distributeCoupon',
    ...data
  })
}

/**
 * 删除优惠券
 */
export const deleteCoupon = (couponId) => {
  return callCloudFunction('adminTools', {
    action: 'deleteCoupon',
    couponId
  })
}

/**
 * 获取优惠券统计数据
 */
export const getCouponStatistics = () => {
  return callCloudFunction('adminTools', {
    action: 'getCouponStatistics'
  })
}

/**
 * 获取优惠券用户列表
 */
export const getCouponUsers = (couponId) => {
  return callCloudFunction('adminTools', {
    action: 'getCouponUsers',
    couponId
  })
}

/**
 * 清理孤立的用户优惠券
 */
export const clearOrphanedUserCoupons = () => {
  return callCloudFunction('adminTools', {
    action: 'clearOrphanedUserCoupons'
  })
}

/**
 * 删除单张用户优惠券
 */
export const deleteUserCoupon = (userCouponId) => {
  return callCloudFunction('adminTools', {
    action: 'deleteUserCoupon',
    userCouponId
  })
}

