/**
 * 文件上传工具
 */
import cloud from 'wx-server-sdk'
import { CLOUD_ENV_ID } from '@/config'

cloud.init({
  env: CLOUD_ENV_ID
})

/**
 * 上传文件到云存储
 * @param {File} file - 文件对象
 * @param {string} folder - 文件夹名称
 * @returns {Promise<string>} 文件URL
 */
export const uploadToCloud = async (file, folder = 'admin') => {
  try {
    const ext = file.name.split('.').pop()
    const fileName = `${folder}/${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${ext}`
    
    const result = await cloud.uploadFile({
      cloudPath: fileName,
      filePath: file
    })
    
    if (result.fileID) {
      // 获取临时链接
      const tempUrl = await getTempFileURL(result.fileID)
      return tempUrl
    }
    
    throw new Error('上传失败')
  } catch (err) {
    console.error('上传文件失败:', err)
    throw err
  }
}

/**
 * 获取临时文件链接
 * @param {string} fileID - 文件ID
 * @returns {Promise<string>} 临时URL
 */
export const getTempFileURL = async (fileID) => {
  try {
    const result = await cloud.getTempFileURL({
      fileList: [fileID]
    })
    
    if (result.fileList && result.fileList.length > 0) {
      return result.fileList[0].tempFileURL
    }
    
    throw new Error('获取文件链接失败')
  } catch (err) {
    console.error('获取文件链接失败:', err)
    throw err
  }
}

/**
 * 删除云存储文件
 * @param {string} fileID - 文件ID
 */
export const deleteCloudFile = async (fileID) => {
  try {
    await cloud.deleteFile({
      fileList: [fileID]
    })
    return true
  } catch (err) {
    console.error('删除文件失败:', err)
    return false
  }
}

/**
 * 批量上传文件
 * @param {File[]} files - 文件数组
 * @param {string} folder - 文件夹名称
 * @returns {Promise<string[]>} 文件URL数组
 */
export const uploadMultipleFiles = async (files, folder = 'admin') => {
  const promises = files.map(file => uploadToCloud(file, folder))
  return await Promise.all(promises)
}

