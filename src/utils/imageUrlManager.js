/**
 * 后台图片URL管理工具
 * 
 * 核心策略：
 * 1. 数据库存储：cloud:// fileID（永久有效）
 * 2. 后台显示：动态转换为临时URL（2小时有效）
 * 3. 自动缓存：避免频繁请求
 */

import cloudbase from '@cloudbase/js-sdk'
import { CLOUD_ENV_ID } from '@/config'

// 初始化云开发
const app = cloudbase.init({
  env: CLOUD_ENV_ID
})

// 获取认证实例
const auth = app.auth({ persistence: 'local' })

// URL缓存：{ fileID: { url, expireTime } }
const urlCache = new Map()

// 登录状态缓存
let loginPromise = null

// 临时URL有效期（微信云存储的临时URL有效期为2小时）
// 我们设置为1.5小时后过期，留出缓冲时间
const TEMP_URL_DURATION = 90 * 60 * 1000 // 1.5小时

/**
 * 判断是否为有效的fileID
 * @param {string} fileID 
 * @returns {boolean}
 */
export function isValidFileID(fileID) {
  if (!fileID || typeof fileID !== 'string') return false
  return fileID.startsWith('cloud://') || fileID.startsWith('http')
}

/**
 * 判断是否为fileID格式（需要转换）
 * @param {string} url 
 * @returns {boolean}
 */
export function isFileID(url) {
  return url && url.startsWith('cloud://')
}

/**
 * 判断是否为HTTP URL（无需转换）
 * @param {string} url 
 * @returns {boolean}
 */
export function isHttpURL(url) {
  return url && (url.startsWith('http://') || url.startsWith('https://'))
}

/**
 * 确保已登录（带缓存，避免重复登录）
 * @returns {Promise<void>}
 */
async function ensureLogin() {
  // 如果已有登录进行中的 Promise，直接返回
  if (loginPromise) {
    return loginPromise
  }
  
  loginPromise = (async () => {
    try {
      // 检查是否已登录
      const loginState = await auth.getLoginState()
      if (loginState) {
        console.log('✅ 已登录，无需重新登录')
        return
      }
      
      // 未登录，进行匿名登录
      console.log('🔄 开始匿名登录...')
      try {
        // 优先使用新版本 SDK 的匿名登录方法
        await auth.anonymousAuthProvider().signIn()
        console.log('✅ 匿名登录成功（新方法）')
      } catch (loginErr) {
        console.warn('⚠️ 新方法登录失败，尝试旧方法:', loginErr)
        // 降级到旧方法
        await auth.signInAnonymously()
        console.log('✅ 匿名登录成功（旧方法）')
      }
    } catch (err) {
      console.error('❌ 匿名登录失败:', err)
      loginPromise = null // 重置以便下次重试
      throw new Error(`身份验证失败: ${err.message || '未知错误'}`)
    }
  })()
  
  return loginPromise
}

/**
 * 检查缓存是否有效
 * @param {string} fileID 
 * @returns {string|null} 返回有效的URL，如果过期则返回null
 */
function getCachedURL(fileID) {
  const cached = urlCache.get(fileID)
  if (!cached) return null
  
  const now = Date.now()
  if (now < cached.expireTime) {
    return cached.url
  }
  
  // 过期，清除缓存
  urlCache.delete(fileID)
  return null
}

/**
 * 保存到缓存
 * @param {string} fileID 
 * @param {string} url 
 */
function setCachedURL(fileID, url) {
  urlCache.set(fileID, {
    url,
    expireTime: Date.now() + TEMP_URL_DURATION
  })
}

/**
 * 获取单个图片的显示URL
 * - 如果是 cloud:// 格式，转换为临时HTTP URL
 * - 如果已经是 HTTP URL，直接返回
 * 
 * @param {string} fileID - cloud:// fileID 或 HTTP URL
 * @returns {Promise<string>} 临时HTTP URL
 */
export async function getDisplayURL(fileID) {
  try {
    // 1. 验证输入
    if (!fileID) {
      console.warn('getDisplayURL: fileID为空')
      return ''
    }
    
    // 2. 如果已经是HTTP URL，直接返回
    if (isHttpURL(fileID)) {
      return fileID
    }
    
    // 3. 如果不是fileID格式，返回空
    if (!isFileID(fileID)) {
      console.warn('getDisplayURL: 无效的fileID格式:', fileID)
      return fileID // 降级处理
    }
    
    // 4. 检查缓存
    const cached = getCachedURL(fileID)
    if (cached) {
      console.log('✅ 使用缓存的URL:', fileID.substring(0, 30) + '...')
      return cached
    }
    
    // 5. 调用云存储API获取临时URL
    console.log('🔄 获取临时URL:', fileID.substring(0, 30) + '...')
    
    // 确保已登录
    await ensureLogin()
    
    const result = await app.getTempFileURL({
      fileList: [fileID]
    })
    
    if (result.fileList && result.fileList[0]) {
      const tempURL = result.fileList[0].tempFileURL
      
      // 6. 保存到缓存
      setCachedURL(fileID, tempURL)
      
      console.log('✅ 临时URL获取成功')
      return tempURL
    }
    
    throw new Error('获取临时URL失败')
    
  } catch (err) {
    console.error('获取图片显示URL失败:', err)
    // 降级处理：返回原始fileID
    return fileID
  }
}

/**
 * 批量获取图片显示URL
 * @param {string[]} fileIDs - fileID数组
 * @returns {Promise<string[]>} 临时URL数组
 */
export async function getDisplayURLs(fileIDs) {
  try {
    if (!fileIDs || fileIDs.length === 0) {
      return []
    }
    
    // 过滤出需要转换的fileID
    const needConvert = []
    const result = []
    
    for (let i = 0; i < fileIDs.length; i++) {
      const fileID = fileIDs[i]
      
      // 已经是HTTP URL
      if (isHttpURL(fileID)) {
        result[i] = fileID
        continue
      }
      
      // 不是有效的fileID
      if (!isFileID(fileID)) {
        result[i] = fileID
        continue
      }
      
      // 检查缓存
      const cached = getCachedURL(fileID)
      if (cached) {
        result[i] = cached
        continue
      }
      
      // 需要转换
      needConvert.push({ index: i, fileID })
    }
    
    // 批量转换
    if (needConvert.length > 0) {
      console.log(`🔄 批量获取 ${needConvert.length} 个临时URL`)
      
      // 确保已登录
      await ensureLogin()
      
      const convertResult = await app.getTempFileURL({
        fileList: needConvert.map(item => item.fileID)
      })
      
      // 处理结果
      convertResult.fileList.forEach((item, idx) => {
        const { index, fileID } = needConvert[idx]
        const tempURL = item.tempFileURL
        
        result[index] = tempURL
        setCachedURL(fileID, tempURL)
      })
      
      console.log(`✅ 批量获取成功`)
    }
    
    return result
    
  } catch (err) {
    console.error('批量获取图片URL失败:', err)
    // 降级处理：返回原始数组
    return fileIDs
  }
}

/**
 * 清除所有缓存
 */
export function clearCache() {
  urlCache.clear()
  console.log('✅ 图片URL缓存已清空')
}

/**
 * 清除过期缓存
 */
export function clearExpiredCache() {
  const now = Date.now()
  let count = 0
  
  for (const [fileID, cached] of urlCache.entries()) {
    if (now >= cached.expireTime) {
      urlCache.delete(fileID)
      count++
    }
  }
  
  if (count > 0) {
    console.log(`✅ 已清除 ${count} 个过期缓存`)
  }
}

/**
 * 获取缓存统计
 */
export function getCacheStats() {
  const now = Date.now()
  let valid = 0
  let expired = 0
  
  for (const cached of urlCache.values()) {
    if (now < cached.expireTime) {
      valid++
    } else {
      expired++
    }
  }
  
  return {
    total: urlCache.size,
    valid,
    expired
  }
}

// 定期清理过期缓存（每10分钟）
setInterval(() => {
  clearExpiredCache()
}, 10 * 60 * 1000)

/**
 * Vue组合式API辅助函数：响应式图片URL
 * 用于Vue 3组件中
 * 
 * @example
 * import { useImageURL } from '@/utils/imageUrlManager'
 * 
 * const coverImage = ref('cloud://xxx')
 * const displayURL = useImageURL(coverImage)
 */
export function useImageURL(fileID) {
  const { ref, watch } = require('vue')
  const displayURL = ref('')
  
  watch(
    fileID,
    async (newFileID) => {
      if (newFileID) {
        displayURL.value = await getDisplayURL(newFileID)
      } else {
        displayURL.value = ''
      }
    },
    { immediate: true }
  )
  
  return displayURL
}

/**
 * Vue组合式API辅助函数：批量响应式图片URL
 * 
 * @example
 * const images = ref(['cloud://xxx', 'cloud://yyy'])
 * const displayURLs = useImageURLs(images)
 */
export function useImageURLs(fileIDs) {
  const { ref, watch } = require('vue')
  const displayURLs = ref([])
  
  watch(
    fileIDs,
    async (newFileIDs) => {
      if (newFileIDs && newFileIDs.length > 0) {
        displayURLs.value = await getDisplayURLs(newFileIDs)
      } else {
        displayURLs.value = []
      }
    },
    { immediate: true }
  )
  
  return displayURLs
}

