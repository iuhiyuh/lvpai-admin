/**
 * 场景管理 API
 */
import { callCloudFunction } from './cloudFunction'

/**
 * 获取场景列表
 */
export const getScenicAreas = () => {
  return callCloudFunction('getScenicAreas', {})
}

/**
 * 获取场景详情
 */
export const getScenicAreaDetail = (scenicAreaId) => {
  return callCloudFunction('getScenicAreas', {
    scenicAreaId
  })
}

/**
 * 创建场景
 */
export const createScenicArea = (scenicAreaData) => {
  return callCloudFunction('adminTools', {
    action: 'createScenicArea',
    scenicAreaData
  })
}

/**
 * 更新场景
 */
export const updateScenicArea = (scenicAreaId, scenicAreaData) => {
  return callCloudFunction('adminTools', {
    action: 'updateScenicArea',
    scenicAreaId,
    scenicAreaData
  })
}

/**
 * 删除场景
 */
export const deleteScenicArea = (scenicAreaId) => {
  return callCloudFunction('adminTools', {
    action: 'deleteScenicArea',
    scenicAreaId
  })
}

