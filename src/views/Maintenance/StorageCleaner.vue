<template>
  <div class="storage-cleaner-page">
    <el-card class="task-card">
      <template #header>
        <div class="card-header">
          <div>
            <h3>清理扫码登录二维码</h3>
            <p>删除超过 10 分钟无人使用的管理员扫码登录二维码，并清理会话记录。</p>
          </div>
          <el-button type="primary" :loading="loading.qrcode" @click="runTask('qrcode')">
            立即清理
          </el-button>
        </div>
      </template>
      <el-alert
        v-if="results.qrcode"
        class="result-alert"
        type="success"
        show-icon
        :title="results.qrcode.message || (results.qrcode.success ? '操作成功' : '操作失败')"
        :description="formatDescription(results.qrcode.data)"
        :closable="false"
      />
    </el-card>

    <el-card class="task-card" style="border: 2px dashed #e6a23c;">
      <template #header>
        <div class="card-header">
          <div>
            <h3>🔧 清理旧版登录二维码（一次性任务）</h3>
            <p>清理之前遗留的旧格式二维码文件（login_*.png）。执行一次即可，无需重复操作。</p>
          </div>
          <el-button type="warning" :loading="loading.legacy" @click="runTask('legacy')">
            执行清理
          </el-button>
        </div>
      </template>
      <el-alert
        v-if="results.legacy"
        class="result-alert"
        type="warning"
        show-icon
        :title="results.legacy.message || (results.legacy.success ? '操作成功' : '操作失败')"
        :description="formatDescription(results.legacy.data)"
        :closable="false"
      />
    </el-card>

    <el-card class="task-card">
      <template #header>
        <div class="card-header">
          <div>
            <h3>清理测试图片</h3>
            <p>移除测试上传产生的临时图片（test-images）。不影响正式数据。</p>
          </div>
          <div class="action-group">
            <span>保留天数：</span>
            <el-input-number v-model="retention.testImages" :min="0" :max="365" />
            <el-button type="primary" :loading="loading.testImages" @click="runTask('testImages')">
              执行清理
            </el-button>
          </div>
        </div>
      </template>
      <el-alert
        v-if="results.testImages"
        class="result-alert"
        type="success"
        show-icon
        :title="results.testImages.message || (results.testImages.success ? '操作成功' : '操作失败')"
        :description="formatDescription(results.testImages.data)"
        :closable="false"
      />
    </el-card>

  </div>
</template>

<script setup>
import { reactive } from 'vue'
import { ElMessage } from 'element-plus'
import {
  cleanAdminLoginQrcode,
  cleanLegacyLoginQrcode,
  cleanTestImages
} from '@/api/maintenance'

const loading = reactive({
  qrcode: false,
  legacy: false,
  testImages: false
})

const results = reactive({
  qrcode: null,
  legacy: null,
  testImages: null
})

const retention = reactive({
  testImages: 3
})

const handlers = {
  qrcode: () => cleanAdminLoginQrcode(),
  legacy: () => cleanLegacyLoginQrcode(),
  testImages: () => cleanTestImages(retention.testImages)
}

const runTask = async (task) => {
  if (loading[task]) return

  loading[task] = true
  results[task] = null
  try {
    const res = await handlers[task]()
    if (res.success) {
      results[task] = res
      ElMessage.success(res.message || '操作成功')
    } else {
      results[task] = res
      ElMessage.error(res.message || '操作失败')
    }
  } catch (err) {
    console.error('[storage-cleaner] 任务失败', task, err)
    ElMessage.error(err.message || '操作失败')
  } finally {
    loading[task] = false
  }
}

const formatDescription = (data) => {
  if (!data || typeof data !== 'object') return ''
  const pairs = Object.entries(data)
    .filter(([, value]) => value !== undefined && value !== null)
  if (!pairs.length) return ''
  return pairs
    .map(([key, value]) => `${key}: ${value}`)
    .join(' / ')
}
</script>

<style scoped>
.storage-cleaner-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.task-card {
  border-radius: 10px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.card-header h3 {
  margin: 0 0 6px;
}

.card-header p {
  margin: 0;
  color: #606266;
  font-size: 13px;
  line-height: 1.6;
}

.action-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.result-alert {
  margin-top: 12px;
}
</style>

