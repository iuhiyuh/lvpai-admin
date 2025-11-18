<template>
  <div class="login-container">
    <div class="login-box">
      <div class="login-header">
        <h1>🎨 宠爱时刻 · 宠物AI写真馆</h1>
        <p>后台管理系统</p>
      </div>
      
      <!-- 扫码登录 -->
      <div v-if="loginMode === 'qrcode'" class="qrcode-login">
        <div class="qrcode-container">
          <div v-if="qrcodeLoading" class="qrcode-loading">
            <el-icon class="is-loading"><Loading /></el-icon>
            <p>二维码生成中...</p>
          </div>
          
          <div v-else-if="qrcodeExpired" class="qrcode-expired">
            <el-icon><Close /></el-icon>
            <p>二维码已过期</p>
            <el-button type="primary" @click="refreshQrcode">刷新二维码</el-button>
          </div>
          
          <div v-else class="qrcode-display">
            <!-- 如果是图片URL，直接显示图片 -->
            <img v-if="isImageUrl" :src="qrcodeImageUrl" class="qrcode-image" alt="扫码登录" />
            <!-- 否则显示Canvas生成的二维码 -->
            <canvas v-else ref="qrcodeCanvas"></canvas>
            <p class="qrcode-tip">请使用小程序扫码登录</p>
            <div class="qrcode-status">
              <el-icon class="is-loading"><Loading /></el-icon>
              <span>等待扫码...</span>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 密码登录（保留作为备用） -->
      <el-form v-else :model="loginForm" class="login-form">
        <el-form-item>
          <el-input
            v-model="loginForm.username"
            placeholder="请输入用户名"
            prefix-icon="User"
            size="large"
          />
        </el-form-item>
        
        <el-form-item>
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="请输入密码"
            prefix-icon="Lock"
            size="large"
            @keyup.enter="handlePasswordLogin"
          />
        </el-form-item>
        
        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :loading="loading"
            class="login-button"
            @click="handlePasswordLogin"
          >
            登录
          </el-button>
        </el-form-item>
      </el-form>
      
      <div class="login-tips">
        <el-alert
          title="提示：本系统仅供管理员使用"
          type="info"
          :closable="false"
          show-icon
        />
        
        <div class="switch-mode" @click="switchMode">
          <el-button text type="primary">
            {{ loginMode === 'password' ? '使用扫码登录' : '使用密码登录' }}
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Loading, Close } from '@element-plus/icons-vue'
import { createLoginSession, checkLoginStatus } from '@/api/auth'
import { useUserStore } from '@/store/user'
import QRCode from 'qrcode'

const router = useRouter()
const userStore = useUserStore()

const loginForm = ref({
  username: '',
  password: ''
})

const loading = ref(false)
const loginMode = ref('qrcode') // 默认使用扫码登录
const qrcodeLoading = ref(false)
const qrcodeExpired = ref(false)
const qrcodeCanvas = ref(null)
const sessionId = ref('')
const pollTimer = ref(null)
const isImageUrl = ref(false) // 是否是图片URL
const qrcodeImageUrl = ref('') // 图片URL

// 生成二维码
const generateQrcode = async () => {
  qrcodeLoading.value = true
  qrcodeExpired.value = false
  
  try {
    console.log('[扫码登录] 开始生成二维码...')
    
    // 创建登录会话
    const res = await createLoginSession()
    
    console.log('[扫码登录] 创建会话结果:', res)
    
    if (res.success) {
      sessionId.value = res.data.sessionId
      const qrcodePath = res.data.qrCodePath
      
      // 如果是纯文本路径，提示用户
      if (res.data.qrCodeType === 'plaintext') {
        ElMessage.warning('二维码生成异常，请联系管理员')
      }
      
      // 判断返回的是图片URL还是文本路径
      // 云存储的URL通常包含 cloud:// 或 https://
      // URL Scheme 格式：weixin://dl/business/?t=xxx
      if (qrcodePath.startsWith('cloud://') || 
          qrcodePath.startsWith('https://') || 
          qrcodePath.startsWith('http://') ||
          qrcodePath.startsWith('weixin://')) {
        // 是URL，直接显示
        isImageUrl.value = true
        qrcodeImageUrl.value = qrcodePath
        qrcodeLoading.value = false
        
        
        // 开始轮询登录状态
        startPolling()
      } else {
        // 是文本路径，使用QRCode生成二维码
        isImageUrl.value = false
        
        // 先结束 loading，让 canvas 元素渲染出来
        qrcodeLoading.value = false
        
        // 等待 DOM 更新
        await nextTick()
        
        if (qrcodeCanvas.value) {
          // 绘制二维码
          await QRCode.toCanvas(qrcodeCanvas.value, qrcodePath, {
            width: 200,
            margin: 2,
            color: {
              dark: '#000000',
              light: '#FFFFFF'
            }
          })
          
          // 开始轮询登录状态
          startPolling()
        } else {
          console.error('[扫码登录] Canvas 元素未找到')
          ElMessage.error('二维码容器未找到')
        }
      }
    } else {
      console.error('[扫码登录] 创建会话失败:', res.message)
      ElMessage.error(res.message || '生成二维码失败')
      qrcodeLoading.value = false
    }
  } catch (err) {
    console.error('[扫码登录] 生成二维码异常:', err)
    ElMessage.error(`生成二维码失败: ${err.message}`)
    qrcodeLoading.value = false
  }
}

// 开始轮询登录状态
const startPolling = () => {
  stopPolling() // 先清除之前的定时器
  
  let errorCount = 0 // 连续错误计数
  const MAX_ERROR_COUNT = 5 // 最大连续错误次数
  
  pollTimer.value = setInterval(async () => {
    
    try {
      const res = await checkLoginStatus(sessionId.value)
      
      if (res.success) {
        // 重置错误计数
        errorCount = 0
        
        if (res.data.status === 'confirmed') {
          // 登录成功
          stopPolling()
          
          // 保存用户信息到 store
          userStore.setUserInfo(res.data.userInfo)
          userStore.setToken(res.data.token)
          userStore.setAdmin(true)
          
          // ✅ 保存用户信息到 localStorage（供云函数调用时使用）
          localStorage.setItem('userInfo', JSON.stringify(res.data.userInfo))
          
          ElMessage.success('登录成功')
          
          // 稍微延迟跳转，让用户看到成功提示
          setTimeout(() => {
            router.push('/dashboard')
          }, 500)
        }
        // pending 状态不输出日志，静默等待
      } else {
        // 请求失败
        if (res.expired) {
          // 会话过期
          stopPolling()
          qrcodeExpired.value = true
          ElMessage.warning(res.message || '登录会话已过期')
        } else {
          // 其他错误（网络错误等）
          errorCount++
          
          // 连续错误超过阈值，停止轮询
          if (errorCount >= MAX_ERROR_COUNT) {
            stopPolling()
            ElMessage.error('登录状态检查失败，请刷新页面重试')
          }
        }
      }
    } catch (err) {
      errorCount++
      
      // 连续错误超过阈值，停止轮询
      if (errorCount >= MAX_ERROR_COUNT) {
        stopPolling()
        ElMessage.error('网络异常，请检查网络后刷新页面')
      }
    }
  }, 2000) // 每2秒轮询一次
}

// 停止轮询
const stopPolling = () => {
  if (pollTimer.value) {
    clearInterval(pollTimer.value)
    pollTimer.value = null
  }
}

// 刷新二维码
const refreshQrcode = () => {
  generateQrcode()
}

// 密码登录（备用）
const handlePasswordLogin = async () => {
  ElMessage.warning('密码登录功能暂未开放，请使用扫码登录')
}

// 切换登录方式
const switchMode = () => {
  loginMode.value = loginMode.value === 'password' ? 'qrcode' : 'password'
  
  if (loginMode.value === 'qrcode') {
    // 切换到扫码登录时生成二维码
    generateQrcode()
  } else {
    // 切换到密码登录时停止轮询
    stopPolling()
  }
}

// 页面加载时生成二维码
onMounted(() => {
  if (loginMode.value === 'qrcode') {
    generateQrcode()
  }
})

// 页面卸载时清理定时器
onUnmounted(() => {
  stopPolling()
})
</script>

<style scoped>
.login-container {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.login-box {
  width: 400px;
  padding: 40px;
  background: white;
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
}

.login-header {
  text-align: center;
  margin-bottom: 30px;
}

.login-header h1 {
  font-size: 28px;
  color: #303133;
  margin-bottom: 8px;
}

.login-header p {
  font-size: 14px;
  color: #909399;
}

.login-form {
  margin-top: 30px;
}

.login-button {
  width: 100%;
}

.login-tips {
  margin-top: 20px;
}

.switch-mode {
  text-align: center;
  margin-top: 16px;
}

/* 扫码登录样式 */
.qrcode-login {
  padding: 20px 0;
}

.qrcode-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 300px;
}

.qrcode-loading,
.qrcode-expired,
.qrcode-display {
  text-align: center;
}

.qrcode-loading .el-icon,
.qrcode-expired .el-icon {
  font-size: 48px;
  color: #909399;
  margin-bottom: 16px;
}

.qrcode-loading p,
.qrcode-expired p {
  font-size: 14px;
  color: #606266;
  margin-bottom: 16px;
}

.qrcode-display canvas,
.qrcode-display .qrcode-image {
  border: 1px solid #DCDFE6;
  border-radius: 8px;
  padding: 10px;
  background: white;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.qrcode-image {
  width: 200px;
  height: 200px;
  object-fit: contain;
}

.qrcode-tip {
  margin-top: 16px;
  font-size: 14px;
  color: #606266;
}

.qrcode-status {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 12px;
  color: #409EFF;
  font-size: 14px;
}

.qrcode-status .el-icon {
  margin-right: 8px;
  font-size: 16px;
}
</style>

