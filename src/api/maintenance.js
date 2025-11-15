import { callCloudFunction } from './cloudFunction'

const invoke = (action, payload = {}) => {
  return callCloudFunction('adminTools', {
    action,
    ...payload
  })
}

export const cleanAdminLoginQrcode = () => invoke('cleanAdminLoginQrcode')

export const cleanLegacyLoginQrcode = () => invoke('cleanLegacyLoginQrcode')

export const cleanTestImages = (retentionDays) => invoke('cleanTestImages', { retentionDays })


