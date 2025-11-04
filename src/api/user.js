/**
 * 用户管理 API
 */
import { callCloudFunction } from './cloudFunction'

/**
 * 获取所有用户列表
 */
export const getAllUsers = (page = 1, pageSize = 20) => {
  return callCloudFunction('adminTools', {
    action: 'getAllUsers',
    page,
    pageSize
  })
}

/**
 * 获取用户账户信息
 */
export const getUserAccount = (targetOpenid) => {
  return callCloudFunction('adminTools', {
    action: 'getUserAccount',
    targetOpenid
  })
}

/**
 * 为用户充值
 */
export const rechargeUser = (targetOpenid, amount, description = '管理员充值') => {
  return callCloudFunction('adminTools', {
    action: 'rechargeUser',
    targetOpenid,
    amount,
    description
  })
}

/**
 * 更新用户 VIP 等级
 */
export const updateUserVip = (targetOpenid, vipLevel, vipPoints = 0) => {
  return callCloudFunction('adminTools', {
    action: 'updateUserVip',
    targetOpenid,
    vipLevel,
    vipPoints
  })
}

/**
 * 获取用户所有记录（订单、充值、优惠券等）
 */
export const getUserAllRecords = (openid) => {
  return callCloudFunction('adminTools', {
    action: 'getUserAllRecords',
    openid
  })
}

/**
 * 创建用户优惠券
 */
export const createCouponForUser = (targetOpenid, couponInfo) => {
  return callCloudFunction('adminTools', {
    action: 'createCouponForUser',
    targetOpenid,
    couponInfo
  })
}

