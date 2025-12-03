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
      // ✅ 确保 fileID 存在
      if (!uploadRes.data.fileID) {
        console.error('❌ 上传响应缺少 fileID:', uploadRes.data)
        throw new Error('上传失败：未获取到文件ID，请重试')
      }
      
      // 验证 fileID 格式（应该是 cloud:// 开头）
      if (!uploadRes.data.fileID.startsWith('cloud://')) {
        console.warn('⚠️ fileID 格式异常，不是 cloud:// 开头:', uploadRes.data.fileID)
        // 不直接报错，继续处理，但会在 handleSuccess 中过滤
      }
      
      console.log('✅ 图片上传成功，fileID:', uploadRes.data.fileID)
      console.log('📸 临时预览URL（仅用于显示）:', uploadRes.data.tempFileURL)
      
      // P0优化：如果有元数据，记录到 file 对象中
      if (uploadRes.data.metadata) {
        console.log('📐 图片元数据:', uploadRes.data.metadata)
      }
      
      if (onProgress) {
        onProgress({ percent: 100 })
      }
      
      ElMessage.success('图片上传成功')
      
      onSuccess({
        fileID: uploadRes.data.fileID,      // ✅ 永久 fileID（cloud://），会保存到数据库
        url: uploadRes.data.tempFileURL,    // ⚠️ 仅用于后台预览（2小时有效），不会保存到数据库
        cloudPath: uploadRes.data.cloudPath,
        name: file.name,
        // P0优化：保存元数据，供 handleSuccess 使用
        metadata: uploadRes.data.metadata || null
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
  console.log('📦 handleSuccess 接收到的数据:', { response, file, fileList })
  
  // ✅ 从 fileList 中提取所有有效的 fileID（包括当前上传的和之前上传的）
  console.log('📋 fileList 详情:', fileList.map((f, idx) => ({
    index: idx,
    name: f.name,
    hasResponse: !!f.response,
    responseFileID: f.response?.fileID || f.response?.data?.fileID,
    hasFileID: !!f.fileID,
    fileID: f.fileID,
    url: f.url,
    urlType: f.url ? (f.url.startsWith('cloud://') ? 'cloud://' : f.url.startsWith('http') ? 'http' : 'other') : 'none'
  })))
  
  const allFileIDs = fileList
    .map((f, idx) => {
      let extractedID = null
      
      // 1. 优先从 f.response 中获取（这是我们通过 onSuccess 传递的数据）
      if (f.response?.fileID) {
        extractedID = f.response.fileID
        console.log(`  ✅ [${idx}] 从 f.response.fileID 提取:`, extractedID.substring(0, 50) + '...')
      } else if (f.response?.data?.fileID) {
        extractedID = f.response.data.fileID
        console.log(`  ✅ [${idx}] 从 f.response.data.fileID 提取:`, extractedID.substring(0, 50) + '...')
      }
      // 2. 兼容：从 response 参数获取（标准上传方式）
      else if (f === file && response?.fileID) {
        extractedID = response.fileID
        console.log(`  ✅ [${idx}] 从 response.fileID 提取:`, extractedID.substring(0, 50) + '...')
      } else if (f === file && response?.data?.fileID) {
        extractedID = response.data.fileID
        console.log(`  ✅ [${idx}] 从 response.data.fileID 提取:`, extractedID.substring(0, 50) + '...')
      }
      // 3. 从 fileID 属性获取（watch 中设置的，或之前保存的）
      else if (f.fileID) {
        extractedID = f.fileID
        console.log(`  ✅ [${idx}] 从 f.fileID 提取:`, extractedID.substring(0, 50) + '...')
      }
      // 4. 已经是 fileID 格式的 URL（从 modelValue 中来的）
      else if (f.url && f.url.startsWith('cloud://')) {
        extractedID = f.url
        console.log(`  ✅ [${idx}] 从 f.url (cloud://) 提取:`, extractedID.substring(0, 50) + '...')
      }
      // 5. 如果是已存在的 HTTP URL（兼容旧数据），保留
      else if (f.url && (f.url.startsWith('http://') || f.url.startsWith('https://'))) {
        // 检查是否是临时URL（包含 tcb.qcloud.la 等临时域名）
        if (f.url.includes('tcb.qcloud.la') || f.url.includes('tempFileURL')) {
          console.log(`  ⚠️ [${idx}] 跳过临时URL:`, f.url.substring(0, 50) + '...')
          return null
        }
        // 公网URL（如 picsum.photos）可以保留
        extractedID = f.url
        console.log(`  ✅ [${idx}] 从 f.url (http) 提取:`, extractedID.substring(0, 50) + '...')
      }
      // 6. 本地预览（blob:/file:）绝不保存
      else if (f.url && (f.url.startsWith('blob:') || f.url.startsWith('file:'))) {
        console.log(`  ❌ [${idx}] 跳过本地预览URL:`, f.url.substring(0, 50) + '...')
        return null
      } else {
        console.log(`  ❌ [${idx}] 无法提取 fileID，文件:`, f.name)
      }

      return extractedID
    })
    .filter(Boolean)
  
  // 去重
  let uniqueFileIDs = [...new Set(allFileIDs)]
  
  // ✅ 如果提取到的 fileID 数量少于 fileList 长度，尝试从 props.modelValue 中补充
  if (uniqueFileIDs.length < fileList.length && props.modelValue && props.modelValue.length > 0) {
    console.log('⚠️ 提取到的 fileID 数量少于 fileList，尝试从 modelValue 补充')
    const modelValueFileIDs = props.modelValue.filter(id => id && id.startsWith('cloud://'))
    uniqueFileIDs = [...new Set([...uniqueFileIDs, ...modelValueFileIDs])]
    console.log('📊 补充后的 fileID 数量:', uniqueFileIDs.length)
  }

  if (uniqueFileIDs.length === 0) {
    // 如果 fileList 中没有有效的 fileID，尝试从当前 file 对象或 response 获取
    const fallbackFileID = file?.response?.fileID || file?.response?.data?.fileID || response?.fileID || response?.data?.fileID
    
    if (fallbackFileID) {
      console.log('✅ 从备用路径提取到 fileID:', fallbackFileID)
      // 合并到已有的 modelValue 中（如果是多张图片上传）
      const existingFileIDs = props.modelValue || []
      const mergedFileIDs = [...new Set([...existingFileIDs, fallbackFileID].filter(Boolean))]
      emit('update:modelValue', mergedFileIDs)
      emit('change', mergedFileIDs)
      return
    }
    
    // 如果都没有，但 fileList 不为空，说明可能是 Element Plus 的重复调用
    // 这种情况下，如果之前已经保存过，就不报错
    if (fileList && fileList.length > 0 && props.modelValue && props.modelValue.length > 0) {
      console.log('⚠️ 无法从 fileList 提取 fileID，但 modelValue 已有值，可能是重复调用，跳过')
      return
    }
    
    console.error('❌ 无法提取 fileID')
    console.error('   - response:', response)
    console.error('   - file.response:', file?.response)
    console.error('   - fileList 长度:', fileList?.length)
    console.error('   - fileList 内容:', fileList)
    ElMessage.error('图片上传失败：未获取到有效的文件ID')
    return
  }

  console.log('✅ 图片保存 fileID（永久有效）:', uniqueFileIDs)
  console.log('📊 fileList 长度:', fileList?.length, '提取到的 fileID 数量:', uniqueFileIDs.length)
  
  // P0优化：提取元数据（如果有），通过 change 事件传递给父组件
  let metadata = null
  if (file && file.response && file.response.metadata) {
    metadata = file.response.metadata
    console.log('📐 提取到图片元数据:', metadata)
  }
  
  emit('update:modelValue', uniqueFileIDs)
  emit('change', uniqueFileIDs, metadata) // 传递元数据给父组件
}

// 上传失败
const handleError = (error) => {
  console.error('上传失败:', error)
  ElMessage.error('上传失败，请重试')
}

// 删除图片
const handleRemove = (file, fileList) => {
  // ✅ 只保留 cloud:// fileID 或有效的 HTTP URL，绝不保留临时URL
  const fileIDs = fileList
    .map(f => {
      // 1. 优先使用 fileID (cloud://xxx 格式)
      if (f.response?.fileID) return f.response.fileID
      if (f.response?.data?.fileID) return f.response.data.fileID
      if (f.url && f.url.startsWith('cloud://')) return f.url

      // 2. 已存在的 HTTP URL（排除临时URL）
      if (f.url && (f.url.startsWith('http://') || f.url.startsWith('https://'))) {
        // 临时URL不应保存
        if (f.url.includes('tcb.qcloud.la') || f.url.includes('tempFileURL')) {
          return null
        }
        return f.url
      }

      return null
    })
    .filter(Boolean)
  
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

