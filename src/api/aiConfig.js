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
 * 上传图片到云存储并提取元数据（优化版：使用云函数代理上传，避免CORS问题）
 * @param {File} file - 文件对象
 * @param {string} fileName - 文件名
 * @param {string} folder - 上传目录（默认 'test-images'）
 * @param {boolean} extractMetadata - 是否提取元数据（默认true）
 */
export const uploadImageToCloud = async (file, fileName, folder = 'test-images', extractMetadata = true) => {
  try {
    const { callCloudFunction } = await import('./cloudFunction')
    
    // 生成云存储路径
    const timestamp = Date.now()
    const randomStr = Math.random().toString(36).substring(2, 8)
    const ext = fileName.split('.').pop() || 'jpg'
    const cloudPath = `${folder}/${timestamp}_${randomStr}.${ext}`
    
    console.log('开始上传到云存储 (Proxy):', cloudPath)
    console.log('文件大小:', (file.size / 1024).toFixed(2), 'KB')
    
    // 转换为 Base64
    const fileToBase64 = (file) => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = error => reject(error);
      });
    };
    
    const base64 = await fileToBase64(file);
    
    // 调用云函数上传（使用 uploadWithThumbnail 代理）
    // 这避免了浏览器直接上传时的 CORS 问题
    // 注意：不再使用 callCloudFunction 封装，而是直接调用 app.callFunction
    // 因为 uploadWithThumbnail 返回格式不带 code: 0，会被 callCloudFunction 误判为失败
    
    // 初始化 SDK
    const cloudbase = (await import('@cloudbase/js-sdk')).default
    const { CLOUD_ENV_ID } = await import('@/config')
    const app = cloudbase.init({ env: CLOUD_ENV_ID })
    const auth = app.auth({ persistence: 'local' })
    if (!await auth.getLoginState()) await auth.signInAnonymously();

    const uploadRes = await app.callFunction({
      name: 'uploadWithThumbnail',
      data: {
        fileContent: base64,
        cloudPath: cloudPath,
        useBase64: true, // 标记使用 base64
        thumbnailOptions: { // 默认不生成缩略图以加快速度，除非特别需要
          width: 300, 
          height: 300,
          quality: 80
        }
      }
    });
    
    // uploadWithThumbnail 返回 { result: { success: true, ... } }
    if (!uploadRes.result || !uploadRes.result.success) {
      throw new Error(uploadRes.result?.message || '上传失败');
    }
    
    const resultData = uploadRes.result;
    
    // 获取临时链接 (用于前端预览)
    let tempFileURL = '';
    try {
       const tempRes = await app.getTempFileURL({ fileList: [resultData.fileID] });
       if (tempRes.fileList && tempRes.fileList[0]) {
         tempFileURL = tempRes.fileList[0].tempFileURL;
        }
    } catch (e) {
       console.warn('获取临时URL失败 (不影响上传):', e);
       tempFileURL = resultData.fileID; // Fallback
    }
    
    return {
      success: true,
      data: {
        fileID: resultData.fileID,
        tempFileURL: tempFileURL,
        cloudPath: cloudPath,
        // P0优化：返回图片元数据
        metadata: resultData.metadata || { width: 0, height: 0, aspectRatio: '' }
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
