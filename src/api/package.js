/**
 * 套系管理 API
 */
import { callCloudFunction } from './cloudFunction'

/**
 * 获取套系列表
 */
export const getPackages = (params = {}) => {
  const { category, theme, sort, page = 1, pageSize = 20, cityId, noCache = false } = params
  return callCloudFunction('getPackages', {
    category,
    theme,
    sort,
    page,
    pageSize,
    cityId,
    noCache
  })
}

/**
 * 获取套系详情
 */
export const getPackageDetail = (packageId) => {
  return callCloudFunction('getPackages', {
    packageId
  })
}

/**
 * 获取主题列表
 */
export const getThemes = (cityId = null) => {
  return callCloudFunction('getPackages', {
    action: 'getThemes',
    cityId
  })
}

/**
 * 获取分类列表
 */
export const getCategories = (cityId = null) => {
  return callCloudFunction('getPackages', {
    action: 'getCategories',
    cityId
  })
}

/**
 * 更新套系信息
 */
export const updatePackage = (packageId, packageData) => {
  return callCloudFunction('adminTools', {
    action: 'updatePackage',
    packageId,
    packageData
  })
}

/**
 * 创建套系
 */
export const createPackage = (packageData) => {
  return callCloudFunction('adminTools', {
    action: 'createPackage',
    packageData
  })
}

/**
 * 删除套系
 */
export const deletePackage = (packageId) => {
  return callCloudFunction('adminTools', {
    action: 'deletePackage',
    packageId
  })
}

/**
 * 🔥 阶段3增强：更新套系统计（使用次数和缓存）
 * @param {string} packageId - 套系ID
 * @param {string} action - 操作类型：'updateUsageCount', 'clearCache', 'updateUsageAndClearCache'
 */
export const updatePackageStats = (packageId, action = 'updateUsageAndClearCache') => {
  return callCloudFunction('packageStats', {
    action,
    packageId
  })
}

/**
 * 🔥 阶段3增强：清除套系缓存
 */
export const clearPackageCache = (packageId) => {
  return updatePackageStats(packageId, 'clearCache')
}

/**
 * 🔥 阶段3增强：更新套系使用次数
 */
export const updatePackageUsageCount = (packageId) => {
  return updatePackageStats(packageId, 'updateUsageCount')
}

