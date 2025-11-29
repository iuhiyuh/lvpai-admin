/**
 * 订单管理 API
 */
import { callCloudFunction } from './cloudFunction'

/**
 * 获取订单列表（管理端）
 */
export const getOrders = (filters = {}) => {
  return callCloudFunction('adminTools', {
    action: 'getAllOrders',
    filters
  })
}

/**
 * 获取订单详情
 */
export const getOrderDetail = (orderId) => {
  return callCloudFunction('getOrders', {
    orderId
  })
}

/**
 * 更新订单状态
 */
export const updateOrderStatus = (orderId, status) => {
  return callCloudFunction('orderStatusManager', {
    action: 'updateStatus',
    orderId,
    status
  })
}

/**
 * 更新订单支付状态
 */
export const updatePaymentStatus = (orderId, paymentStatus) => {
  return callCloudFunction('orderStatusManager', {
    action: 'updatePaymentStatus',
    orderId,
    paymentStatus
  })
}

/**
 * 标记订单为已完成
 */
export const markAsCompleted = (orderId) => {
  return callCloudFunction('orderStatusManager', {
    action: 'markAsCompleted',
    orderId
  })
}

/**
 * 标记订单为已退款
 */
export const markAsRefunded = (orderId) => {
  return callCloudFunction('orderStatusManager', {
    action: 'markAsRefunded',
    orderId
  })
}

/**
 * 删除订单
 */
export const deleteOrder = (orderId) => {
  return callCloudFunction('deleteOrder', {
    orderId
  })
}

/**
 * 退款订单
 */
export const refundOrder = (orderId, refundReason) => {
  return callCloudFunction('adminTools', {
    action: 'refundOrder',
    orderId,
    refundReason
  })
}

/**
 * 真正删除订单（物理删除，不可恢复）
 * ⚠️ 危险操作：此操作会永久删除订单数据，无法恢复
 */
export const permanentlyDeleteOrder = (orderId) => {
  return callCloudFunction('adminTools', {
    action: 'permanentlyDeleteOrder',
    orderId
  })
}

