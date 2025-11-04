/**
 * 云函数调用封装
 * 使用腾讯云开发 Web SDK (@cloudbase/js-sdk)
 */
import cloudbase from '@cloudbase/js-sdk'
import { CLOUD_ENV_ID } from '@/config'

// 初始化云开发（Web SDK）
const app = cloudbase.init({
  env: CLOUD_ENV_ID
})

// 获取认证实例
const auth = app.auth({
  persistence: 'local'
})

// 获取数据库实例
const db = app.database()

// 自动进行匿名登录
let loginPromise = null
const ensureLogin = async () => {
  if (!loginPromise) {
    loginPromise = (async () => {
      try {
        // 检查是否已登录
        const loginState = await auth.getLoginState()
        if (loginState) {
          console.log('[云开发] 已登录')
          return true
        }
        
        // 进行匿名登录（SDK 2.0 新 API）
        console.log('[云开发] 开始匿名登录...')
        await auth.signInAnonymously()
        console.log('[云开发] 匿名登录成功')
        return true
      } catch (err) {
        console.error('[云开发] 登录失败:', err)
        loginPromise = null // 重置以便下次重试
        throw err
      }
    })()
  }
  return loginPromise
}

/**
 * 调用云函数的统一方法
 * @param {string} name - 云函数名称
 * @param {object} data - 传递的参数
 * @param {boolean} silent - 是否静默模式（不输出日志）
 * @returns {Promise} 返回云函数结果
 */
export const callCloudFunction = async (name, data = {}, silent = false) => {
  try {
    // 确保已登录
    await ensureLogin()
    
    // 从本地存储获取管理员 openid（扫码登录后保存的）
    const userInfo = localStorage.getItem('userInfo')
    if (userInfo) {
      try {
        const user = JSON.parse(userInfo)
        if (user.openid) {
          // 将管理员 openid 附加到请求参数中
          data._adminOpenid = user.openid
        }
      } catch (e) {
        console.warn('[云函数调用] 解析用户信息失败', e)
      }
    }
    
    if (!silent) {
      console.log(`[云函数调用] ${name}`, data)
    }
    
    const res = await app.callFunction({
      name,
      data
    })
    
    // 只在非静默模式或有错误时输出日志
    if (!silent || res.result.code !== 0) {
      console.log(`[云函数返回] ${name}`, res.result)
    }
    
    if (res.result.code === 0) {
      return {
        success: true,
        data: res.result.data,
        message: res.result.message
      }
    } else {
      return {
        success: false,
        message: res.result.message || '操作失败',
        error: res.result.error
      }
    }
  } catch (err) {
    console.error(`[云函数错误] ${name}`, err)
    return {
      success: false,
      message: err.message || '网络请求失败',
      error: err
    }
  }
}

/**
 * 直接查询数据库（需要配置好权限）
 */
export const queryDatabase = {
  /**
   * 查询集合
   */
  async get(collectionName, where = {}, options = {}) {
    try {
      const { limit = 20, skip = 0, orderBy, order = 'desc' } = options
      
      let query = db.collection(collectionName).where(where)
      
      if (orderBy) {
        query = query.orderBy(orderBy, order)
      }
      
      const res = await query.skip(skip).limit(limit).get()
      
      return {
        success: true,
        data: res.data,
        total: res.data.length
      }
    } catch (err) {
      console.error('[数据库查询错误]', err)
      return {
        success: false,
        message: err.message,
        error: err
      }
    }
  },

  /**
   * 统计数量
   */
  async count(collectionName, where = {}) {
    try {
      const res = await db.collection(collectionName).where(where).count()
      return {
        success: true,
        total: res.total
      }
    } catch (err) {
      console.error('[数据库统计错误]', err)
      return {
        success: false,
        message: err.message,
        error: err
      }
    }
  }
}

/**
 * 认证相关方法
 */
export const authAPI = {
  // 匿名登录（用于管理后台）
  async signInAnonymously() {
    try {
      await auth.anonymousAuthProvider().signIn()
      return { success: true }
    } catch (err) {
      console.error('[匿名登录失败]', err)
      return { success: false, message: err.message }
    }
  },

  // 获取登录状态
  async getLoginState() {
    try {
      const loginState = await auth.getLoginState()
      return { success: true, data: loginState }
    } catch (err) {
      return { success: false, message: err.message }
    }
  }
}

export default {
  callCloudFunction,
  queryDatabase,
  authAPI
}

