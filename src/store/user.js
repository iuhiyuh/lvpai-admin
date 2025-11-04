/**
 * 用户状态管理
 */
import { defineStore } from 'pinia'

export const useUserStore = defineStore('user', {
  state: () => ({
    userInfo: null,
    isAdmin: false,
    token: null
  }),

  getters: {
    isLoggedIn: (state) => !!state.token
  },

  actions: {
    setUserInfo(userInfo) {
      this.userInfo = userInfo
    },

    setAdmin(isAdmin) {
      this.isAdmin = isAdmin
    },

    setToken(token) {
      this.token = token
      if (token) {
        localStorage.setItem('admin_token', token)
      } else {
        localStorage.removeItem('admin_token')
      }
    },

    logout() {
      this.userInfo = null
      this.isAdmin = false
      this.token = null
      localStorage.removeItem('admin_token')
      localStorage.removeItem('userInfo')  // ✅ 清除用户信息
    }
  }
})

