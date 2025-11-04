/**
 * Banner 管理 API
 */
import { callCloudFunction } from './cloudFunction'

/**
 * 获取所有 Banner
 * @param {number} page - 页码
 * @param {number} pageSize - 每页数量
 */
export const getAllBanners = (page = 1, pageSize = 20) => {
  return callCloudFunction('adminTools', {
    action: 'getAllBanners',
    page,
    pageSize
  })
}

/**
 * 创建 Banner
 * @param {object} bannerData - Banner 数据
 */
export const createBanner = (bannerData) => {
  return callCloudFunction('adminTools', {
    action: 'createBanner',
    bannerData
  })
}

/**
 * 更新 Banner
 * @param {string} bannerId - Banner ID
 * @param {object} bannerData - Banner 数据
 */
export const updateBanner = (bannerId, bannerData) => {
  return callCloudFunction('adminTools', {
    action: 'updateBanner',
    bannerId,
    bannerData
  })
}

/**
 * 删除 Banner
 * @param {string} bannerId - Banner ID
 */
export const deleteBanner = (bannerId) => {
  return callCloudFunction('adminTools', {
    action: 'deleteBanner',
    bannerId
  })
}

/**
 * 更新 Banner 状态
 * @param {string} bannerId - Banner ID
 * @param {string} status - 状态 (active/inactive)
 */
export const updateBannerStatus = (bannerId, status) => {
  return callCloudFunction('adminTools', {
    action: 'updateBannerStatus',
    bannerId,
    status
  })
}

/**
 * 批量更新 Banner 排序
 * @param {array} bannerIds - Banner ID 数组（按新顺序排列）
 */
export const updateBannerSort = (bannerIds) => {
  return callCloudFunction('adminTools', {
    action: 'updateBannerSort',
    bannerIds
  })
}

