/**
 * 价格配置 API
 */
import { callCloudFunction } from './cloudFunction'

/**
 * 获取价格配置
 */
export const getPriceConfig = () => {
  return callCloudFunction('getPriceConfig', {})
}

/**
 * 更新价格配置
 */
export const updatePriceConfig = (priceConfig) => {
  return callCloudFunction('adminTools', {
    action: 'updatePriceConfig',
    priceConfig
  })
}

