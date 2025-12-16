<template>
  <div class="scenic-areas-page">
    <div class="page-header flex-between">
      <h2>场景管理</h2>
      <el-button type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon> 添加场景
      </el-button>
    </div>

    <!-- 场景列表 -->
    <el-row :gutter="20">
      <el-col :span="8" v-for="area in scenicAreas" :key="area._id">
        <el-card class="scenic-card">
          <div class="scenic-cover">
            <el-image 
              :src="area.displayCoverImage || area.coverImage" 
              fit="cover" 
              style="width: 100%; height: 200px;"
              :error-icon="true"
              @error="() => handleImageError(area)"
            >
              <template #error>
                <div style="width: 100%; height: 200px; display: flex; align-items: center; justify-content: center; background-color: #f5f5f5; color: #909399; font-size: 12px;">
                  加载失败
                </div>
              </template>
            </el-image>
            <div class="scenic-tag">
              {{ area.icon }} {{ area.tag }}
            </div>
          </div>
          
          <div class="scenic-info">
            <h3>{{ area.displayName }}</h3>
            <p class="scenic-desc">{{ area.description }}</p>
            
            <el-divider />
            
            <div class="scenic-stats">
              <div class="stat-item">
                <div class="stat-label">套系数量</div>
                <div class="stat-value">{{ area.packageCount }}</div>
              </div>
              <div class="stat-item">
                <div class="stat-label">使用次数</div>
                <div class="stat-value">{{ formatNumber(area.usageCount) }}</div>
              </div>
              <div class="stat-item">
                <div class="stat-label">状态</div>
                <div class="stat-value">
                  <el-tag :type="area.status === 'active' ? 'success' : 'danger'">
                    {{ area.status === 'active' ? '正常' : '禁用' }}
                  </el-tag>
                </div>
              </div>
            </div>
            
            <div class="scenic-themes">
              <span class="theme-label">热门主题：</span>
              <el-tag
                v-for="theme in area.hotThemes"
                :key="theme"
                size="small"
                style="margin-right: 8px;"
              >
                {{ theme }}
              </el-tag>
            </div>
            
            <div class="scenic-actions">
              <el-button size="small" @click="handleView(area)">查看详情</el-button>
              <el-button size="small" type="primary" @click="handleEdit(area)">编辑</el-button>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 编辑/添加对话框 -->
    <el-dialog
      v-model="editDialog.visible"
      :title="editDialog.isEdit ? '编辑场景' : '添加场景'"
      width="800px"
    >
      <el-form :model="editDialog.form" label-width="120px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="场景ID" required>
              <el-input v-model="editDialog.form._id" :disabled="editDialog.isEdit" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="场景名称" required>
              <el-input v-model="editDialog.form.name" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="显示名称" required>
              <el-input v-model="editDialog.form.displayName" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="标签">
              <el-input v-model="editDialog.form.tag" />
            </el-form-item>
          </el-col>
        </el-row>

        <!-- 移除室内/室外类型选择，因为已改为直接在场景中管理 -->
        <!-- <el-form-item label="类型">
          <el-radio-group v-model="editDialog.form.type">
            <el-radio label="indoor">室内</el-radio>
            <el-radio label="outdoor">室外</el-radio>
          </el-radio-group>
        </el-form-item> -->

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="图标">
              <el-input v-model="editDialog.form.icon" placeholder="emoji图标" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="主题色">
              <el-color-picker v-model="editDialog.form.color" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="描述">
          <el-input
            v-model="editDialog.form.description"
            type="textarea"
            :rows="3"
          />
        </el-form-item>

        <!-- 移除经纬度输入，因为是虚拟场景 -->
        <!-- <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="纬度">
              <el-input-number v-model="editDialog.form.location.latitude" :precision="6" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="经度">
              <el-input-number v-model="editDialog.form.location.longitude" :precision="6" style="width: 100%;" />
            </el-form-item>
          </el-col>
        </el-row> -->

        <el-form-item label="封面图片">
          <ImageUpload v-model="editDialog.form.coverImageArray" :limit="1" />
        </el-form-item>

        <el-form-item label="轮播图片">
          <ImageUpload v-model="editDialog.form.bannerImages" :limit="5" :multiple="true" />
        </el-form-item>

        <el-form-item label="热门主题">
          <el-tag
            v-for="theme in editDialog.form.hotThemes"
            :key="theme"
            closable
            @close="removeTheme(theme)"
            style="margin-right: 8px;"
          >
            {{ theme }}
          </el-tag>
          <el-input
            v-if="editDialog.showThemeInput"
            ref="themeInputRef"
            v-model="editDialog.newTheme"
            size="small"
            style="width: 100px;"
            @keyup.enter="addTheme"
            @blur="addTheme"
          />
          <el-button v-else size="small" @click="showThemeInput">+ 添加主题</el-button>
        </el-form-item>

        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="排序">
              <el-input-number v-model="editDialog.form.sortOrder" :min="0" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="状态">
              <el-switch
                v-model="editDialog.form.status"
                active-value="active"
                inactive-value="inactive"
                active-text="启用"
                inactive-text="禁用"
              />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <template #footer>
        <el-button @click="editDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="confirmEdit" :loading="editDialog.loading">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, nextTick, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getScenicAreas, createScenicArea, updateScenicArea, deleteScenicArea } from '@/api/scenicArea'
import { formatNumber } from '@/utils/format'
import { getDisplayURL } from '@/utils/imageUrlManager'
import ImageUpload from '@/components/ImageUpload.vue'

const scenicAreas = ref([])
const themeInputRef = ref(null)

const editDialog = reactive({
  visible: false,
  isEdit: false,
  loading: false,
  showThemeInput: false,
  newTheme: '',
  form: {
    _id: '',
    name: '',
    displayName: '',
    icon: '🏛️',
    tag: '',
    color: '#B8860B',
    location: {
      latitude: 0,
      longitude: 0
    },
    coverImageArray: [],
    coverImage: '',
    bannerImages: [],
    description: '',
    hotThemes: [],
    packageCount: 0,
    usageCount: 0,
    status: 'active',
    sortOrder: 1
  }
})

// 加载场景列表
const loadScenicAreas = async () => {
  try {
    const res = await getScenicAreas()
    if (res.success) {
      const areas = res.data || []
      
      // 转换封面图片URL（从 cloud:// fileID 转为临时URL）
      for (const area of areas) {
        if (area.coverImage) {
          try {
            area.displayCoverImage = await getDisplayURL(area.coverImage)
          } catch (err) {
            console.error('转换场景封面图片URL失败:', err)
            area.displayCoverImage = area.coverImage // 降级处理
          }
        }
      }
      
      scenicAreas.value = areas
    } else {
      ElMessage.error(res.message || '加载失败')
    }
  } catch (err) {
    ElMessage.error('网络请求失败')
  }
}

// 添加场景
const handleAdd = () => {
  editDialog.form = {
    _id: '',
    name: '',
    displayName: '',
    icon: '🏛️',
    tag: '',
    color: '#B8860B',
    // location: {
    //   latitude: 0,
    //   longitude: 0
    // },
    coverImageArray: [],
    coverImage: '',
    bannerImages: [],
    description: '',
    hotThemes: [],
    packageCount: 0,
    usageCount: 0,
    status: 'active',
    sortOrder: scenicAreas.value.length + 1
  }
  editDialog.isEdit = false
  editDialog.visible = true
}

// 查看详情
const handleView = (area) => {
  ElMessageBox.alert(
    `<div>
      <p><strong>ID:</strong> ${area._id}</p>
      <p><strong>名称:</strong> ${area.displayName}</p>
      <p><strong>描述:</strong> ${area.description}</p>
      <p><strong>套系数:</strong> ${area.packageCount}</p>
      <p><strong>使用次数:</strong> ${formatNumber(area.usageCount)}</p>
    </div>`,
    '场景详情',
    {
      dangerouslyUseHTMLString: true
    }
  )
}

// 编辑场景
const handleEdit = (area) => {
  editDialog.form = {
    ...area,
    coverImageArray: area.coverImage ? [area.coverImage] : [],
    bannerImages: area.bannerImages || []
  }
  editDialog.isEdit = true
  editDialog.visible = true
}

// 确认编辑
const confirmEdit = async () => {
  if (!editDialog.form._id || !editDialog.form.name) {
    ElMessage.warning('请填写必填项')
    return
  }

  // 处理图片
  if (editDialog.form.coverImageArray.length > 0) {
    editDialog.form.coverImage = editDialog.form.coverImageArray[0]
  }

  editDialog.loading = true
  
  try {
    let res
    if (editDialog.isEdit) {
      res = await updateScenicArea(editDialog.form._id, editDialog.form)
    } else {
      res = await createScenicArea(editDialog.form)
    }
    
    if (res.success) {
      ElMessage.success(editDialog.isEdit ? '编辑成功' : '添加成功')
      editDialog.visible = false
      await loadScenicAreas()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (err) {
    console.error('保存场景失败:', err)
    ElMessage.error('操作失败')
  } finally {
    editDialog.loading = false
  }
}

// 添加主题
const showThemeInput = () => {
  editDialog.showThemeInput = true
  nextTick(() => {
    themeInputRef.value?.focus()
  })
}

const addTheme = () => {
  const theme = editDialog.newTheme.trim()
  if (theme && !editDialog.form.hotThemes.includes(theme)) {
    editDialog.form.hotThemes.push(theme)
  }
  editDialog.showThemeInput = false
  editDialog.newTheme = ''
}

const removeTheme = (theme) => {
  const index = editDialog.form.hotThemes.indexOf(theme)
  if (index > -1) {
    editDialog.form.hotThemes.splice(index, 1)
  }
}

// 处理图片加载错误（URL过期时重新获取）
const handleImageError = async (area) => {
  if (!area.coverImage) return
  
  // 如果是 cloud:// fileID，重新获取临时URL
  if (area.coverImage.startsWith('cloud://')) {
    try {
      console.log('🔄 场景封面图片URL可能已过期，重新获取临时URL:', area.name)
      // 重新获取URL（getDisplayURL 会自动检查缓存是否过期）
      area.displayCoverImage = await getDisplayURL(area.coverImage)
      console.log('✅ 临时URL重新获取成功')
    } catch (err) {
      console.error('重新获取图片URL失败:', err)
    }
  }
}

onMounted(() => {
  loadScenicAreas()
})
</script>

<style scoped>
.scenic-card {
  margin-bottom: 20px;
}

.scenic-cover {
  position: relative;
  border-radius: 8px;
  overflow: hidden;
  margin: -20px -20px 0;
}

.scenic-tag {
  position: absolute;
  top: 10px;
  right: 10px;
  background: rgba(0, 0, 0, 0.6);
  color: white;
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 12px;
}

.scenic-info {
  padding-top: 20px;
}

.scenic-info h3 {
  font-size: 20px;
  margin-bottom: 8px;
}

.scenic-desc {
  color: #909399;
  font-size: 14px;
  margin-bottom: 16px;
}

.scenic-stats {
  display: flex;
  justify-content: space-around;
  margin-bottom: 16px;
}

.stat-item {
  text-align: center;
}

.stat-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 4px;
}

.stat-value {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
}

.scenic-themes {
  margin-bottom: 16px;
}

.theme-label {
  font-size: 14px;
  color: #606266;
  margin-right: 8px;
}

.scenic-actions {
  display: flex;
  gap: 10px;
}
</style>

