/**
 * 分类管理 API
 */
import { callCloudFunction } from './cloudFunction'

/**
 * 获取分类配置
 */
export const getCategoriesConfig = () => {
  return callCloudFunction('adminTools', {
    action: 'getCategoriesConfig'
  })
}

/**
 * 更新分类配置
 */
export const updateCategories = (categories) => {
  return callCloudFunction('adminTools', {
    action: 'updateCategories',
    categories
  })
}

