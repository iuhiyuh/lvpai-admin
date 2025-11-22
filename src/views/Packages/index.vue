<template>
  <div class="packages-page">
    <div class="page-header flex-between">
      <h2>套系管理</h2>
      <el-button type="primary" @click="handleCreate">
        <el-icon><Plus /></el-icon> 添加套系
      </el-button>
    </div>

    <!-- 筛选栏 -->
    <el-card class="search-card">
      <el-form :inline="true">
        <el-form-item label="场景">
          <el-select 
            v-model="selectedCity" 
            placeholder="全部场景" 
            clearable 
            style="width: 150px;"
            @change="loadPackages"
          >
            <el-option 
              v-for="scenic in scenicList"
              :key="scenic._id"
              :label="scenic.name"
              :value="scenic._id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="分类">
          <el-select 
            v-model="selectedCategory" 
            placeholder="全部分类" 
            clearable 
            style="width: 150px;"
            @change="loadPackages"
          >
            <el-option 
              v-for="cat in categoryOptions" 
              :key="cat.id"
              :label="cat.name" 
              :value="cat.id"
            >
              <span>{{ cat.icon }} {{ cat.name }}</span>
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="排序">
          <el-select 
            v-model="selectedSort" 
            placeholder="默认排序" 
            clearable 
            style="width: 150px;"
            @change="loadPackages"
          >
            <el-option label="最新" value="new" />
            <el-option label="最热" value="hot" />
            <el-option label="价格" value="price" />
          </el-select>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 套系列表 -->
    <el-card style="margin-top: 20px;">
      <el-table :data="packageList" v-loading="loading" stripe>
        <el-table-column label="套系信息" width="300">
          <template #default="{ row }">
            <div style="display: flex; align-items: center; gap: 12px;">
              <el-image
                :src="row.coverImage"
                style="width: 80px; height: 100px; border-radius: 8px;"
                fit="cover"
              />
              <div>
                <div style="font-weight: bold;">{{ row.name }}</div>
                <div style="font-size: 12px; color: #909399; margin-top: 4px;">
                  {{ row.description?.substring(0, 30) }}...
                </div>
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="cityId" label="场景" align="center">
          <template #default="{ row }">
            {{ getScenicName(row.cityId) }}
          </template>
        </el-table-column>
        
        <el-table-column prop="theme" label="主题" align="center" />
        
        <el-table-column prop="category" label="分类" align="center">
          <template #default="{ row }">
            <el-tag>
              {{ getCategoryName(row.category) }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="price" label="价格" align="right">
          <template #default="{ row }">
            <span style="font-weight: bold; color: #f56c6c;">{{ formatMoney(row.price) }}</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="usageCount" label="使用次数" align="center">
          <template #default="{ row }">
            {{ formatNumber(row.usageCount) }}
          </template>
        </el-table-column>
        
        <el-table-column prop="photoCount" label="照片数" align="center" />
        
        <el-table-column prop="createTime" label="创建时间">
          <template #default="{ row }">
            {{ formatDate(row.createTime) }}
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="handleView(row)">查看</el-button>
            <el-button size="small" type="primary" @click="handleEdit(row)">编辑</el-button>
            <el-button size="small" type="success" @click="handleAIConfig(row)">
              <el-icon><MagicStick /></el-icon> 配置
            </el-button>
            <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- AI配置对话框 -->
    <PackageAIConfig 
      v-model="aiConfigDialogVisible"
      :package-info="selectedPackage"
      @published="handleAIConfigPublished"
    />

    <!-- 编辑/新增 对话框 -->
    <el-dialog
      v-model="editDialogVisible"
      :title="(isCreateMode ? '添加套系' : '编辑套系：') + editForm.name"
      width="800px"
    >
      <el-form :model="editForm" label-width="100px">
        <el-form-item label="套系名称">
          <el-input v-model="editForm.name" placeholder="请输入套系名称" />
        </el-form-item>

        <el-form-item label="套系封面">
          <ImageUpload
            v-model="editForm.coverImage"
            :limit="1"
            :multiple="false"
            folder="packages/covers"
            list-type="picture-card"
            tip="建议尺寸：600x800，支持 jpg/png/gif/webp 格式"
          />
        </el-form-item>

        <el-form-item label="套系价格">
          <el-input-number
            v-model="editForm.price"
            :min="0"
            :precision="2"
            :step="1"
            style="width: 200px;"
          />
          <span style="margin-left: 10px; font-size: 16px; font-weight: bold; color: #f56c6c;">元</span>
          <div style="font-size: 12px; color: #909399; margin-top: 5px;">
            💡 每个套系可以单独设置价格
          </div>
        </el-form-item>

        <el-form-item label="场景">
          <el-select v-model="editForm.cityId" style="width: 100%;">
            <el-option 
              v-for="scenic in scenicList"
              :key="scenic._id"
              :label="scenic.name"
              :value="scenic._id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="分类">
          <el-select v-model="editForm.categories" multiple style="width: 100%;">
            <el-option 
              v-for="cat in categoryOptions" 
              :key="cat.id"
              :label="cat.name" 
              :value="cat.id"
            >
              <span>{{ cat.icon }} {{ cat.name }}</span>
            </el-option>
          </el-select>
        </el-form-item>

        <el-form-item label="主题">
          <el-input v-model="editForm.theme" placeholder="如：大唐盛世" />
        </el-form-item>

        <el-form-item label="照片数量">
          <el-input-number
            v-model="editForm.photoCount"
            :min="1"
            :max="20"
            style="width: 200px;"
          />
          <span style="margin-left: 10px;">张</span>
        </el-form-item>

        <el-form-item label="套系写真">
          <ImageUpload
            v-model="editForm.images"
            :limit="editForm.photoCount"
            :multiple="true"
            folder="packages/photos"
            list-type="picture-card"
            :tip="`上传套系包含的写真图片，建议尺寸：800x1000，最多 ${editForm.photoCount} 张`"
          />
        </el-form-item>

        <el-form-item label="套系描述">
          <el-input
            v-model="editForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入套系描述"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="editDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave" :loading="saving">
          保存
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getPackages, updatePackage, deletePackage, createPackage } from '@/api/package'
import { getCategoriesConfig } from '@/api/category'
import { getScenicAreas } from '@/api/scenicArea'
import { formatMoney, formatDate, formatNumber } from '@/utils/format'
import PackageAIConfig from './PackageAIConfig.vue'
import ImageUpload from '@/components/ImageUpload.vue'

const loading = ref(false)
const saving = ref(false)
const packageList = ref([])
const selectedCity = ref('')
const selectedCategory = ref('')
const selectedSort = ref('')
const categoryOptions = ref([]) // 分类选项（从数据库读取）
const scenicList = ref([]) // 场景列表

// AI配置对话框
const aiConfigDialogVisible = ref(false)
const selectedPackage = ref({})

// 编辑对话框
const editDialogVisible = ref(false)
const isCreateMode = ref(false) // 是否为新增模式
const editForm = reactive({
  _id: '',
  name: '',
  price: 29.9,
  cityId: '',
  category: '',
  categories: [],
  theme: '',
  photoCount: 4,
  description: '',
  coverImage: [], // 使用数组格式以适配 ImageUpload 组件
  images: []
})

// 加载分类选项
const loadCategories = async () => {
  try {
    const res = await getCategoriesConfig()
    if (res.success) {
      // 只显示启用的分类
      categoryOptions.value = (res.data || []).filter(c => c.enabled)
    }
  } catch (err) {
    console.error('加载分类失败:', err)
  }
}

// 加载场景列表
const loadScenicList = async () => {
  try {
    const res = await getScenicAreas()
    if (res.success) {
      scenicList.value = res.data || []
    }
  } catch (err) {
    console.error('加载场景列表失败:', err)
  }
}

// 根据分类ID获取分类名称
const getCategoryName = (categoryId) => {
  const cat = categoryOptions.value.find(c => c.id === categoryId)
  return cat ? `${cat.icon} ${cat.name}` : categoryId
}

// 根据场景ID获取场景名称
const getScenicName = (scenicId) => {
  const scenic = scenicList.value.find(s => s._id === scenicId)
  return scenic ? scenic.name : scenicId
}

// 加载套系列表
const loadPackages = async () => {
  loading.value = true
  try {
    const res = await getPackages({
      cityId: selectedCity.value,
      category: selectedCategory.value,
      sort: selectedSort.value,
      // 后台管理需要实时数据，跳过云端缓存
      noCache: true
    })
    if (res.success) {
      packageList.value = res.data || []
    } else {
      ElMessage.error(res.message || '加载失败')
    }
  } catch (err) {
    ElMessage.error('网络请求失败')
  } finally {
    loading.value = false
  }
}

// 查看
const handleView = (row) => {
  ElMessage.info('查看套系：' + row.name)
}

// 新增
const handleCreate = () => {
  // 重置表单为默认值
  Object.assign(editForm, {
    _id: '',
    name: '',
    price: 29.9,
    cityId: '',
    category: '',
    categories: [],
    theme: '',
    photoCount: 4,
    description: '',
    coverImage: [],
    images: []
  })

  isCreateMode.value = true
  editDialogVisible.value = true
}

// 编辑
const handleEdit = (row) => {
  // 填充表单
  Object.assign(editForm, {
    _id: row._id,
    name: row.name,
    price: row.price || 29.9,
    cityId: row.cityId,
    category: row.category,
    categories: row.categories || (row.category ? [row.category] : []),
    theme: row.theme,
    photoCount: row.photoCount || 4,
    description: row.description || '',
    // coverImage 转为数组格式以适配 ImageUpload 组件
    coverImage: row.coverImage ? [row.coverImage] : [],
    images: row.images || []
  })
  
  isCreateMode.value = false
  editDialogVisible.value = true
}

// 保存
const handleSave = async () => {
  if (!editForm.name) {
    ElMessage.warning('请输入套系名称')
    return
  }

  if (editForm.price === undefined || editForm.price < 0) {
    ElMessage.warning('请输入正确的价格')
    return
  }

  if (!editForm.categories || editForm.categories.length === 0) {
    ElMessage.warning('请选择至少一个分类')
    return
  }

  if (!editForm.coverImage || editForm.coverImage.length === 0) {
    ElMessage.warning('请上传套系封面')
    return
  }

  // 过滤掉无效的图片（null、undefined、空字符串）
  const validImages = (editForm.images || []).filter(img => img && img.trim && img.trim() !== '')
  
  if (validImages.length === 0) {
    ElMessage.warning('请上传套系写真图片')
    return
  }

  if (validImages.length !== editForm.photoCount) {
    ElMessage.warning(`套系写真图片数量应为 ${editForm.photoCount} 张，当前为 ${validImages.length} 张`)
    return
  }

  saving.value = true
  try {
    // 准备保存的数据，将 coverImage 数组转为字符串
    // 过滤掉无效的图片
    const validImages = (editForm.images || []).filter(img => img && img.trim && img.trim() !== '')
    const validCoverImage = (editForm.coverImage || []).filter(img => img && img.trim && img.trim() !== '')
    
    const saveData = {
      ...editForm,
      // 主分类取第一个，兼容旧逻辑
      category: editForm.categories[0],
      categories: editForm.categories,
      coverImage: validCoverImage[0] || '', // 取数组第一个有效元素作为封面
      images: validImages // 使用过滤后的有效图片数组
    }

    let res
    if (isCreateMode.value) {
      // 新增套系
      res = await createPackage(saveData)
    } else {
      // 更新套系
      res = await updatePackage(editForm._id, saveData)
    }

    if (res.success) {
      ElMessage.success(isCreateMode.value ? '创建成功' : '保存成功')
      editDialogVisible.value = false
      loadPackages() // 重新加载列表
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch (err) {
    console.error('保存失败:', err)
    ElMessage.error('网络请求失败')
  } finally {
    saving.value = false
  }
}

// AI配置
const handleAIConfig = (row) => {
  selectedPackage.value = {
    id: row._id,
    name: row.name,
    ...row
  }
  aiConfigDialogVisible.value = true
}

// AI配置发布成功
const handleAIConfigPublished = (data) => {
  ElMessage.success('AI配置已发布')
  loadPackages() // 重新加载列表
}

// 删除
const handleDelete = (row) => {
  ElMessageBox.confirm(
    `确定要删除套系"${row.name}"吗？此操作不可恢复！`,
    '确认删除',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      const res = await deletePackage(row._id)
      if (res.success) {
        ElMessage.success('删除成功')
        loadPackages() // 重新加载列表
      } else {
        ElMessage.error(res.message || '删除失败')
      }
    } catch (err) {
      console.error('删除失败:', err)
      ElMessage.error('网络请求失败')
    }
  }).catch(() => {
    // 取消删除
  })
}

onMounted(() => {
  loadCategories() // 先加载分类
  loadScenicList() // 加载场景列表
  loadPackages()
})
</script>

<style scoped>
.search-card {
  margin-bottom: 20px;
}
</style>
