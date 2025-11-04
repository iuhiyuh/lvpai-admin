/**
 * 景区管理 API
 */
import { callCloudFunction } from './cloudFunction'

/**
 * 获取景区列表
 */
export const getScenicAreas = () => {
  return callCloudFunction('getScenicAreas', {})
}

/**
 * 获取景区详情
 */
export const getScenicAreaDetail = (scenicAreaId) => {
  return callCloudFunction('getScenicAreas', {
    scenicAreaId
  })
}

/**
 * 创建景区
 */
export const createScenicArea = (scenicAreaData) => {
  return callCloudFunction('adminTools', {
    action: 'createScenicArea',
    scenicAreaData
  })
}

/**
 * 更新景区
 */
export const updateScenicArea = (scenicAreaId, scenicAreaData) => {
  return callCloudFunction('adminTools', {
    action: 'updateScenicArea',
    scenicAreaId,
    scenicAreaData
  })
}

/**
 * 删除景区
 */
export const deleteScenicArea = (scenicAreaId) => {
  return callCloudFunction('adminTools', {
    action: 'deleteScenicArea',
    scenicAreaId
  })
}

