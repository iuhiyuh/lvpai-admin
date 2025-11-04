<template>
  <div class="image-upload">
    <el-upload
      :action="uploadUrl"
      :headers="uploadHeaders"
      :data="uploadData"
      :file-list="fileList"
      :on-success="handleSuccess"
      :on-error="handleError"
      :on-remove="handleRemove"
      :on-preview="handlePreview"
      :before-upload="beforeUpload"
      :http-request="handleUpload"
      :limit="limit"
      :multiple="multiple"
      :list-type="listType"
      :accept="accept"
      :disabled="disabled"
    >
      <template v-if="listType === 'picture-card'">
        <el-icon><Plus /></el-icon>
      </template>
      <template v-else>
        <el-button type="primary" :disabled="disabled">
          <el-icon><Upload /></el-icon> 选择图片
        </el-button>
      </template>
      
      <template #tip>
        <div class="el-upload__tip" v-if="tip">
          {{ tip }}
        </div>
      </template>
    </el-upload>

    <!-- 图片预览对话框 -->
    <el-dialog v-model="previewVisible" title="图片预览" width="800px">
      <el-image :src="previewUrl" style="width: 100%;" fit="contain" />
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { uploadImageToCloud } from '@/api/aiConfig'

const props = defineProps({
  // 已上传的图片列表
  modelValue: {
    type: Array,
    default: () => []
  },
  // 上传目录（云存储文件夹）
  folder: {
    type: String,
    default: 'packages'  // 默认上传到 packages 文件夹
  },
  // 上传地址（使用云存储，此参数已废弃但保留兼容性）
  uploadUrl: {
    type: String,
    default: '/api/upload'
  },
  // 最大上传数量
  limit: {
    type: Number,
    default: 1
  },
  // 是否支持多选
  multiple: {
    type: Boolean,
    default: false
  },
  // 列表类型
  listType: {
    type: String,
    default: 'picture-card' // 'picture-card' | 'picture' | 'text'
  },
  // 文件大小限制（MB）
  maxSize: {
    type: Number,
    default: 50  // 提高到50MB
  },
  // 接受的文件类型
  accept: {
    type: String,
    default: 'image/jpeg,image/jpg,image/png,image/gif,image/webp'
  },
  // 提示文本
  tip: {
    type: String,
    default: '支持 jpg/png/gif/webp 格式，建议单个文件不超过50MB'
  },
  // 是否禁用
  disabled: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'change'])

const fileList = ref([])
const previewVisible = ref(false)
const previewUrl = ref('')

// 上传请求头
const uploadHeaders = computed(() => {
  const token = localStorage.getItem('admin_token')
  return {
    Authorization: `Bearer ${token}`
  }
})

// 上传额外数据
const uploadData = {
  folder: 'admin' // 上传到admin文件夹
}

// 监听外部值变化，将fileID转换为临时URL用于显示
watch(() => props.modelValue, async (newVal) => {
  if (!newVal || newVal.length === 0) {
    fileList.value = []
    return
  }
  
  // 导入图片URL管理工具
  const { getDisplayURLs } = await import('@/utils/imageUrlManager')
  
  // 批量转换为显示URL
  const displayURLs = await getDisplayURLs(newVal)
  
  fileList.value = newVal.map((fileID, index) => ({
    uid: index,
    name: fileID.split('/').pop(),
    url: displayURLs[index] || fileID,  // 显示URL（临时）
    fileID: fileID,  // 保存原始fileID
    status: 'success'
  }))
  
  console.log('✅ 图片列表已更新，fileID已转换为显示URL')
}, { immediate: true })

// 自定义上传方法
const handleUpload = async (options) => {
  const { file, onSuccess, onError, onProgress } = options
  
  try {
    console.log('开始上传图片到云存储:', file.name, (file.size / 1024).toFixed(2) + 'KB')
    console.log('上传目录:', props.folder)
    
    // 显示上传进度
    if (onProgress) {
      onProgress({ percent: 10 })
    }
    
    // 上传到云存储（指定文件夹）
    const uploadRes = await uploadImageToCloud(file, file.name, props.folder)
    
    if (uploadRes.success && uploadRes.data) {
      console.log('图片上传成功:', uploadRes.data.tempFileURL)
      
      if (onProgress) {
        onProgress({ percent: 100 })
      }
      
      ElMessage.success('图片上传成功')
      
      onSuccess({
        fileID: uploadRes.data.fileID,      // ✅ 主要使用：永久fileID（cloud://）
        url: uploadRes.data.tempFileURL,    // ⚠️ 仅用于后台预览（2小时有效）
        cloudPath: uploadRes.data.cloudPath,
        name: file.name
      })
    } else {
      throw new Error(uploadRes.message || '上传失败')
    }
  } catch (err) {
    console.error('上传图片失败:', err)
    ElMessage.error('上传失败: ' + err.message)
    onError(err)
  }
}

// 上传前检查
const beforeUpload = (file) => {
  const isImage = file.type.startsWith('image/')
  if (!isImage) {
    ElMessage.error('只能上传图片文件！')
    return false
  }
  
  // 如果maxSize为0，则不限制大小
  if (props.maxSize > 0) {
  const isLtMaxSize = file.size / 1024 / 1024 < props.maxSize
  if (!isLtMaxSize) {
    ElMessage.error(`图片大小不能超过 ${props.maxSize}MB！`)
    return false
    }
  }
  
  return true
}

// 上传成功
const handleSuccess = (response, file, fileList) => {
  // ✅ 修复：优先提取 fileID（永久有效），而不是临时URL
  const fileIDs = fileList.map(f => {
    // 1. 优先使用 fileID (cloud://xxx 格式，永久有效)
    if (f.response?.fileID) return f.response.fileID
    if (f.response?.data?.fileID) return f.response.data.fileID
    
    // 2. 检查是否已经是 fileID 格式
    if (f.url && f.url.startsWith('cloud://')) return f.url
    
    // 3. 降级方案：临时URL（仅用于本地预览，不应保存到数据库）
    // 注意：这些URL会在2小时后过期，不应该持久化存储
    if (f.response?.url) {
      console.warn('⚠️ 检测到临时URL，建议使用fileID:', f.response.url)
      return f.response.url
    }
    if (f.url) return f.url
    
    // 4. 本地预览（blob URL）
    if (f.raw) return URL.createObjectURL(f.raw)
    
    return null
  }).filter(Boolean)
  
  console.log('✅ 图片FileIDs (永久有效):', fileIDs)
  emit('update:modelValue', fileIDs)
  emit('change', fileIDs)
}

// 上传失败
const handleError = (error) => {
  console.error('上传失败:', error)
  ElMessage.error('上传失败，请重试')
}

// 删除图片
const handleRemove = (file, fileList) => {
  // ✅ 修复：提取 fileID 而不是临时URL
  const fileIDs = fileList.map(f => {
    if (f.response?.fileID) return f.response.fileID
    if (f.response?.data?.fileID) return f.response.data.fileID
    if (f.url && f.url.startsWith('cloud://')) return f.url
    // 降级：临时URL
    return f.response?.data?.url || f.response?.url || f.url
  }).filter(Boolean)
  
  emit('update:modelValue', fileIDs)
  emit('change', fileIDs)
}

// 预览图片
const handlePreview = (file) => {
  previewUrl.value = file.url
  previewVisible.value = true
}
</script>

<style scoped>
.image-upload {
  width: 100%;
}

:deep(.el-upload--picture-card) {
  width: 148px;
  height: 148px;
  line-height: 148px;
}

:deep(.el-upload-list--picture-card .el-upload-list__item) {
  width: 148px;
  height: 148px;
}
</style>

