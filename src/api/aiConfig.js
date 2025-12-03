/**
 * AI配置管理 API
 */
import { callCloudFunction } from './cloudFunction'

/**
 * 获取所有AI服务商配置
 */
export const getAllAIProviders = () => {
  return callCloudFunction('adminTools', {
    action: 'getAllAIProviders'
  })
}

/**
 * 获取单个AI服务商配置
 */
export const getAIProvider = (providerId) => {
  return callCloudFunction('adminTools', {
    action: 'getAIProvider',
    providerId
  })
}

/**
 * 创建AI服务商配置
 */
export const createAIProvider = (providerData) => {
  return callCloudFunction('adminTools', {
    action: 'createAIProvider',
    providerData
  })
}

/**
 * 更新AI服务商配置
 */
export const updateAIProvider = (providerId, providerData) => {
  return callCloudFunction('adminTools', {
    action: 'updateAIProvider',
    providerId,
    providerData
  })
}

/**
 * 删除AI服务商配置
 */
export const deleteAIProvider = (providerId) => {
  return callCloudFunction('adminTools', {
    action: 'deleteAIProvider',
    providerId
  })
}

/**
 * 测试AI服务商配置
 */
export const testAIProvider = (providerId, testData = {}) => {
  return callCloudFunction('adminTools', {
    action: 'testAIProvider',
    providerId,
    testData
  })
}

/**
 * 创建AI任务（异步）
 */
export const createAITask = (taskType, providerId, params, createBy) => {
  return callCloudFunction('adminTools', {
    action: 'createAITask',
    taskType,
    providerId,
    params,
    createBy
  })
}

/**
 * 查询AI任务状态
 */
export const getAITask = (taskId) => {
  return callCloudFunction('adminTools', {
    action: 'getAITask',
    taskId
  })
}

/**
 * 更新套系AI配置
 */
export const updatePackageAIConfig = (packageId, aiConfig) => {
  return callCloudFunction('adminTools', {
    action: 'updatePackageAIConfig',
    packageId,
    aiConfig
  })
}

/**
 * 发布套系AI配置
 */
export const publishPackageAIConfig = (packageId) => {
  return callCloudFunction('adminTools', {
    action: 'publishPackageAIConfig',
    packageId
  })
}

/**
 * 上传图片到云存储并提取元数据（优化版：支持返回metadata）
 * @param {File} file - 文件对象
 * @param {string} fileName - 文件名
 * @param {string} folder - 上传目录（默认 'test-images'）
 * @param {boolean} extractMetadata - 是否提取元数据（默认true）
 */
export const uploadImageToCloud = async (file, fileName, folder = 'test-images', extractMetadata = true) => {
  try {
    const cloudbase = (await import('@cloudbase/js-sdk')).default
    const { CLOUD_ENV_ID } = await import('@/config')
    const { callCloudFunction } = await import('./cloudFunction')
    
    const app = cloudbase.init({
      env: CLOUD_ENV_ID
    })
    
    // 确保已登录
    const auth = app.auth({ persistence: 'local' })
    let loginState = await auth.getLoginState()
    
    if (!loginState) {
      await auth.signInAnonymously()
    }
    
    // 生成云存储路径
    const timestamp = Date.now()
    const randomStr = Math.random().toString(36).substring(2, 8)
    const ext = fileName.split('.').pop() || 'jpg'
    const cloudPath = `${folder}/${timestamp}_${randomStr}.${ext}`
    
    console.log('开始上传到云存储:', cloudPath)
    console.log('文件大小:', (file.size / 1024).toFixed(2), 'KB')
    
    // 直接上传文件（Web SDK 返回 Promise，不支持进度监听）
    const uploadResult = await app.uploadFile({
      cloudPath: cloudPath,
      filePath: file
    })
    
    console.log('上传成功:', uploadResult)
    
    // 获取临时下载链接
    const tempUrlResult = await app.getTempFileURL({
      fileList: [uploadResult.fileID]
    })
    
    const tempFileURL = tempUrlResult.fileList[0].tempFileURL
    console.log('临时URL:', tempFileURL)
    
    // P0优化：提取图片元数据（宽高、宽高比）
    let metadata = { width: 0, height: 0, aspectRatio: '' }
    if (extractMetadata) {
      try {
        console.log('开始提取图片元数据...')
        // 调用 generateThumbnail 云函数提取元数据（不生成缩略图，只提取元数据）
        // 传入较小的尺寸，只是为了提取元数据，不会真正生成缩略图
        const metadataResult = await callCloudFunction('generateThumbnail', {
          fileID: uploadResult.fileID,
          width: 100, // 小尺寸，用于快速提取元数据
          height: 100,
          quality: 80
        }, true) // 静默模式
        
        if (metadataResult.success && metadataResult.data && metadataResult.data.metadata) {
          metadata = metadataResult.data.metadata
          console.log('✅ 图片元数据提取成功:', metadata)
        } else {
          console.warn('⚠️ 提取元数据失败，继续上传流程')
        }
      } catch (metaErr) {
        console.warn('⚠️ 提取图片元数据异常（不影响上传）:', metaErr.message)
      }
    }
    
    return {
      success: true,
      data: {
        fileID: uploadResult.fileID,
        tempFileURL: tempFileURL,
        cloudPath: cloudPath,
        // P0优化：返回图片元数据
        metadata: metadata
      }
    }
  } catch (err) {
    console.error('上传图片失败:', err)
    return {
      success: false,
      message: err.message || '上传失败',
      error: err
    }
  }
}

/**
 * 上传测试图片到云存储（兼容旧代码）
 */
export const uploadTestImage = async (file, fileName) => {
  return uploadImageToCloud(file, fileName, 'test-images')
}
