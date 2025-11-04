/**
 * 认证 API - 微信扫码登录
 */
import { callCloudFunction } from './cloudFunction'

/**
 * 生成登录会话和二维码
 * @returns {Promise} 返回会话ID和二维码路径
 */
export const createLoginSession = async () => {
  try {
    // 生成唯一会话ID
    const sessionId = `login_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    // 调用云函数创建会话
    const result = await callCloudFunction('adminTools', {
      action: 'createLoginSession',
      sessionId
    })
    
    if (result.success) {
      return {
        success: true,
        data: {
          sessionId,
          qrCodePath: result.data.qrCodeUrl
        }
      }
    } else {
      return {
        success: false,
        message: result.message || '创建登录会话失败'
      }
    }
  } catch (err) {
    console.error('创建登录会话失败:', err)
    return {
      success: false,
      message: '创建登录会话失败'
    }
  }
}

/**
 * 检查登录状态（轮询）
 * @param {string} sessionId - 会话ID
 * @returns {Promise} 返回登录状态
 */
export const checkLoginStatus = async (sessionId) => {
  try {
    // 轮询时使用静默模式，不输出日志
    const result = await callCloudFunction('adminTools', {
      action: 'checkLoginStatus',
      sessionId
    }, true)  // 👈 静默模式
    
    if (result.success) {
      // 已确认登录
      if (result.data.status === 'confirmed') {
        return {
          success: true,
          data: {
            status: 'confirmed',
            token: result.data.token,
            userInfo: {
              openid: result.data.openid,
              isAdmin: true,
              ...result.data.userInfo
            }
          }
        }
      } 
      // 会话已过期
      else if (result.data.status === 'expired' || result.data.expired) {
        return {
          success: false,
          expired: true,
          message: result.message || '登录会话已过期，请刷新重试'
        }
      } 
      // 等待扫码中（静默，不输出日志）
      else if (result.data.status === 'pending') {
        return {
          success: true,
          data: {
            status: 'pending'
          }
        }
      }
      // 其他未知状态
      else {
        return {
          success: false,
          message: '未知的会话状态'
        }
      }
    } else {
      // 云函数调用失败
      return {
        success: false,
        message: result.message || '检查登录状态失败',
        error: result.error
      }
    }
  } catch (err) {
    return {
      success: false,
      message: '网络请求失败',
      error: err
    }
  }
}

/**
 * 验证管理员权限
 */
export const verifyAdmin = (openid) => {
  return callCloudFunction('adminTools', {
    action: 'verifyAdmin',
    openid
  })
}

