/**
 * 服饰管理 API
 */
import { callCloudFunction } from './cloudFunction'

/**
 * 获取服饰列表
 */
export const getClothingItems = () => {
  return callCloudFunction('adminTools', {
    action: 'getClothingItems'
  })
}

/**
 * 创建服饰
 */
export const createClothingItem = (clothingItemData) => {
  return callCloudFunction('adminTools', {
    action: 'createClothingItem',
    clothingItemData
  })
}

/**
 * 更新服饰
 */
export const updateClothingItem = (clothingItemId, clothingItemData) => {
  return callCloudFunction('adminTools', {
    action: 'updateClothingItem',
    clothingItemId,
    clothingItemData
  })
}

/**
 * 删除服饰
 */
export const deleteClothingItem = (clothingItemId) => {
  return callCloudFunction('adminTools', {
    action: 'deleteClothingItem',
    clothingItemId
  })
}
