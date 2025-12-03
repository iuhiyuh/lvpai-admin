<template>
  <div class="banners-page">
    <div class="page-header flex-between">
      <h2>Banner 管理</h2>
      <el-button type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon> 添加 Banner
      </el-button>
    </div>

    <!-- Banner 列表 -->
    <el-card>
      <el-table :data="bannerList" v-loading="loading" stripe>
        <el-table-column label="预览" width="200">
          <template #default="{ row }">
            <el-image
              :src="row.displayImage || row.image"
              style="width: 180px; height: 96px; border-radius: 4px;"
              fit="cover"
              :preview-src-list="[row.displayImage || row.image]"
              :error-icon="true"
              @error="() => handleImageError(row)"
            >
              <template #error>
                <div style="width: 180px; height: 96px; display: flex; align-items: center; justify-content: center; background-color: #f5f5f5; border-radius: 4px; color: #909399; font-size: 12px;">
                  加载失败
                </div>
              </template>
            </el-image>
          </template>
        </el-table-column>
        
        <el-table-column label="标题信息">
          <template #default="{ row }">
            <div>
              <div style="font-weight: 500;">{{ row.title }}</div>
              <div style="font-size: 12px; color: #909399; margin-top: 4px;">
                {{ row.subtitle }}
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="链接类型" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.linkType === 'package'" type="success">套系</el-tag>
            <el-tag v-else-if="row.linkType === 'scenic'">场景</el-tag>
            <el-tag v-else-if="row.linkType === 'url'" type="warning">外部链接</el-tag>
            <el-tag v-else type="info">无链接</el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="sortOrder" label="排序" width="80" align="center" />
        
        <el-table-column label="状态" align="center" width="100">
          <template #default="{ row }">
            <el-switch
              v-model="row.status"
              active-value="active"
              inactive-value="inactive"
              @change="handleStatusChange(row)"
            />
          </template>
        </el-table-column>
        
        <el-table-column label="展示时间">
          <template #default="{ row }">
            <div style="font-size: 12px;">
              <div v-if="row.startTime">开始：{{ formatDate(row.startTime) }}</div>
              <div v-if="row.endTime">结束：{{ formatDate(row.endTime) }}</div>
              <div v-if="!row.startTime && !row.endTime" style="color: #67c23a;">永久有效</div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row, $index }">
            <el-button size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button 
              size="small" 
              :disabled="$index === 0" 
              @click="handleMoveUp(row, $index)"
            >
              上移
            </el-button>
            <el-button 
              size="small" 
              type="danger" 
              @click="handleDelete(row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div style="margin-top: 20px; text-align: right;">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 添加/编辑对话框 -->
    <el-dialog
      v-model="editDialog.visible"
      :title="editDialog.isEdit ? '编辑 Banner' : '添加 Banner'"
      width="700px"
      @close="handleDialogClose"
    >
      <el-form
        ref="formRef"
        :model="editDialog.form"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="Banner 图片" prop="image" required>
          <ImageUpload 
            v-model="editDialog.form.image" 
            :limit="1"
            folder="banners"
            tip="建议尺寸：750x400px 或相同比例"
            @change="onImageChange"
          />
        </el-form-item>
        
        <el-form-item label="标题" prop="title" required>
          <el-input v-model="editDialog.form.title" placeholder="请输入 Banner 标题" />
        </el-form-item>
        
        <el-form-item label="副标题" prop="subtitle">
          <el-input v-model="editDialog.form.subtitle" placeholder="请输入副标题（可选）" />
        </el-form-item>
        
        <el-form-item label="链接类型" prop="linkType" required>
          <el-select v-model="editDialog.form.linkType" style="width: 100%;">
            <el-option label="套系" value="package" />
            <el-option label="场景" value="scenic" />
            <el-option label="外部链接" value="url" />
            <el-option label="无链接" value="none" />
          </el-select>
        </el-form-item>
        
        <el-form-item
          v-if="editDialog.form.linkType !== 'none'"
          label="链接目标"
          prop="linkTarget"
        >
          <!-- 套系类型：显示下拉选择框 -->
          <el-select
            v-if="editDialog.form.linkType === 'package'"
            v-model="editDialog.form.linkTarget"
            placeholder="请选择套系"
            filterable
            style="width: 100%;"
            :loading="loadingPackages"
            @focus="loadPackages"
          >
            <el-option
              v-for="pkg in packageList"
              :key="pkg._id"
              :label="`${pkg.name} (ID: ${pkg._id})`"
              :value="pkg._id"
            >
              <div style="display: flex; align-items: center; gap: 8px;">
                <el-image
                  :src="pkg.displayCoverImage || pkg.coverImage"
                  style="width: 40px; height: 50px; border-radius: 4px;"
                  fit="cover"
                />
                <div>
                  <div style="font-weight: 500;">{{ pkg.name }}</div>
                  <div style="font-size: 12px; color: #909399;">ID: {{ pkg._id }}</div>
                </div>
              </div>
            </el-option>
          </el-select>
          
          <!-- 场景类型：显示输入框 -->
          <el-input
            v-else-if="editDialog.form.linkType === 'scenic'"
            v-model="editDialog.form.linkTarget"
            placeholder="请输入场景 ID"
          />
          
          <!-- 外部链接类型：显示输入框 -->
          <el-input
            v-else-if="editDialog.form.linkType === 'url'"
            v-model="editDialog.form.linkTarget"
            placeholder="请输入完整的 URL 地址，例如：https://example.com"
          />
          
          <div style="font-size: 12px; color: #909399; margin-top: 4px;">
            {{ getLinkTargetHint() }}
          </div>
        </el-form-item>
        
        <el-form-item label="排序权重" prop="sortOrder">
          <el-input-number
            v-model="editDialog.form.sortOrder"
            :min="1"
            :step="10"
            style="width: 100%;"
          />
          <div style="font-size: 12px; color: #909399; margin-top: 4px;">
            数字越小越靠前，建议间隔 10
          </div>
        </el-form-item>
        
        <el-form-item label="展示时间">
          <el-date-picker
            v-model="editDialog.form.timeRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            style="width: 100%;"
          />
          <div style="font-size: 12px; color: #909399; margin-top: 4px;">
            不设置表示永久有效
          </div>
        </el-form-item>
        
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="editDialog.form.status">
            <el-radio value="active">启用</el-radio>
            <el-radio value="inactive">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="editDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="handleSave" :loading="editDialog.loading">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getAllBanners,
  createBanner,
  updateBanner,
  deleteBanner,
  updateBannerStatus,
  updateBannerSort
} from '@/api/banner'
import { getPackages } from '@/api/package'
import { formatDate } from '@/utils/format'
import { getDisplayURL } from '@/utils/imageUrlManager'
import ImageUpload from '@/components/ImageUpload.vue'

const loading = ref(false)
const bannerList = ref([])
const formRef = ref(null)
const packageList = ref([]) // 套系列表
const loadingPackages = ref(false) // 加载套系列表状态

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0
})

const editDialog = reactive({
  visible: false,
  isEdit: false,
  loading: false,
  form: {
    _id: '',
    title: '',
    subtitle: '',
    image: [],  // 改为数组以适配 ImageUpload 组件
    imageMetadata: null, // P0优化：保存图片元数据
    linkType: 'package',
    linkTarget: '',
    sortOrder: 10,
    status: 'active',
    timeRange: null
  }
})

// P0优化：处理图片上传后的元数据
const onImageChange = (fileIDs, metadata) => {
  if (metadata) {
    editDialog.form.imageMetadata = metadata
    console.log('📐 Banner 图片元数据已保存:', metadata)
  }
}

const formRules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  image: [{ required: true, message: '请上传 Banner 图片', trigger: 'change' }],
  linkType: [{ required: true, message: '请选择链接类型', trigger: 'change' }]
}

const getLinkTargetHint = () => {
  switch (editDialog.form.linkType) {
    case 'package':
      return '从下拉列表中选择套系，或点击输入框查看所有套系'
    case 'scenic':
      return '可在场景管理中查看场景 ID'
    case 'url':
      return '例如：https://example.com'
    default:
      return ''
  }
}

// 加载套系列表
const loadPackages = async () => {
  // 如果已经加载过，不再重复加载
  if (packageList.value.length > 0) {
    console.log('✅ 套系列表已加载，跳过重复加载')
    return
  }
  
  loadingPackages.value = true
  console.log('🔄 开始加载套系列表...')
  
  try {
    const res = await getPackages({
      page: 1,
      pageSize: 1000, // 获取所有套系
      noCache: true
    })
    
    console.log('📦 getPackages 返回结果:', res)
    
    if (res.success && res.data) {
      // getPackages 返回的 data 直接是数组，不是 { packages: [...] }
      const packages = Array.isArray(res.data) ? res.data : (res.data.packages || [])
      
      console.log('📦 解析后的套系数据:', packages.length, '个套系')
      
      if (packages.length === 0) {
        ElMessage.warning('暂无套系数据，请先在套系管理中创建套系')
        packageList.value = []
        return
      }
      
      // 转换图片URL（异步处理，不阻塞）
      const packagesWithImages = await Promise.all(
        packages.map(async (pkg) => {
          if (pkg.coverImage) {
            try {
              pkg.displayCoverImage = await getDisplayURL(pkg.coverImage)
            } catch (err) {
              console.error('转换套系图片URL失败:', err)
              pkg.displayCoverImage = pkg.coverImage
            }
          }
          return pkg
        })
      )
      
      packageList.value = packagesWithImages
      console.log('✅ 加载套系列表成功，共', packagesWithImages.length, '个套系')
    } else {
      console.error('❌ 加载套系列表失败:', res)
      ElMessage.error(res.message || '加载套系列表失败，请检查网络连接')
      packageList.value = []
    }
  } catch (err) {
    console.error('❌ 加载套系列表异常:', err)
    ElMessage.error('加载套系列表失败：' + (err.message || '未知错误'))
    packageList.value = []
  } finally {
    loadingPackages.value = false
  }
}

// 加载 Banner 列表
const loadBanners = async () => {
  loading.value = true
  try {
    const res = await getAllBanners(pagination.page, pagination.pageSize)
    if (res.success && res.data) {
      const banners = res.data.banners || []
      
      // 转换图片URL（从 cloud:// fileID 转为临时URL）
      for (const banner of banners) {
        if (banner.image) {
          try {
            banner.displayImage = await getDisplayURL(banner.image)
          } catch (err) {
            console.error('转换Banner图片URL失败:', err)
            banner.displayImage = banner.image // 降级处理
          }
        }
      }
      
      bannerList.value = banners
      pagination.total = res.data.total || 0
    } else {
      ElMessage.error(res.message || '加载失败')
    }
  } catch (err) {
    console.error('加载 Banner 列表失败:', err)
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

// 添加
const handleAdd = () => {
  editDialog.isEdit = false
  editDialog.form = {
    title: '',
    subtitle: '',
    image: [],  // 改为数组
    imageMetadata: null, // P0优化：重置元数据
    linkType: 'package',
    linkTarget: '',
    sortOrder: 10,
    status: 'active',
    timeRange: null
  }
  editDialog.visible = true
}

// 编辑
const handleEdit = (row) => {
  editDialog.isEdit = true
  editDialog.form = {
    _id: row._id,
    title: row.title,
    subtitle: row.subtitle || '',
    image: row.image ? [row.image] : [],  // 将字符串转为数组以适配 ImageUpload
    linkType: row.linkType,
    linkTarget: row.linkTarget || '',
    sortOrder: row.sortOrder,
    status: row.status,
    timeRange: row.startTime && row.endTime ? [new Date(row.startTime), new Date(row.endTime)] : null
  }
  editDialog.visible = true
}

// 保存
const handleSave = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    
    // 验证图片
    if (!editDialog.form.image || editDialog.form.image.length === 0) {
      ElMessage.warning('请上传 Banner 图片')
      return
    }
    
    editDialog.loading = true
    try {
      const bannerData = {
        title: editDialog.form.title,
        subtitle: editDialog.form.subtitle,
        image: editDialog.form.image[0],  // 将数组的第一个元素作为字符串保存
        linkType: editDialog.form.linkType,
        linkTarget: editDialog.form.linkTarget,
        sortOrder: editDialog.form.sortOrder,
        status: editDialog.form.status,
        startTime: editDialog.form.timeRange ? editDialog.form.timeRange[0] : null,
        endTime: editDialog.form.timeRange ? editDialog.form.timeRange[1] : null
      }
      
      // P0优化：如果有图片元数据，添加到保存数据中
      if (editDialog.form.imageMetadata) {
        bannerData.imageMetadata = editDialog.form.imageMetadata
      }
      
      let res
      if (editDialog.isEdit) {
        res = await updateBanner(editDialog.form._id, bannerData)
      } else {
        res = await createBanner(bannerData)
      }
      
      if (res.success) {
        ElMessage.success(editDialog.isEdit ? '更新成功' : '创建成功')
        editDialog.visible = false
        loadBanners()
      } else {
        ElMessage.error(res.message || '操作失败')
      }
    } catch (err) {
      console.error('保存 Banner 失败:', err)
      ElMessage.error('操作失败')
    } finally {
      editDialog.loading = false
    }
  })
}

// 删除
const handleDelete = (row) => {
  ElMessageBox.confirm(
    `确定要删除 Banner "${row.title}" 吗？`,
    '确认删除',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      const res = await deleteBanner(row._id)
      if (res.success) {
        ElMessage.success('删除成功')
        loadBanners()
      } else {
        ElMessage.error(res.message || '删除失败')
      }
    } catch (err) {
      console.error('删除 Banner 失败:', err)
      ElMessage.error('删除失败')
    }
  })
}

// 状态切换
const handleStatusChange = async (row) => {
  try {
    const res = await updateBannerStatus(row._id, row.status)
    if (res.success) {
      ElMessage.success('状态更新成功')
    } else {
      ElMessage.error(res.message || '状态更新失败')
      // 失败时恢复状态
      row.status = row.status === 'active' ? 'inactive' : 'active'
    }
  } catch (err) {
    console.error('更新状态失败:', err)
    ElMessage.error('状态更新失败')
    row.status = row.status === 'active' ? 'inactive' : 'active'
  }
}

// 上移
const handleMoveUp = async (row, index) => {
  if (index === 0) return
  
  // 交换当前项和上一项
  const currentBanner = bannerList.value[index]
  const prevBanner = bannerList.value[index - 1]
  
  // 重新排列 ID 数组
  const newOrder = bannerList.value.map(item => item._id)
  ;[newOrder[index], newOrder[index - 1]] = [newOrder[index - 1], newOrder[index]]
  
  try {
    const res = await updateBannerSort(newOrder)
    if (res.success) {
      ElMessage.success('排序更新成功')
      loadBanners()
    } else {
      ElMessage.error(res.message || '排序更新失败')
    }
  } catch (err) {
    console.error('更新排序失败:', err)
    ElMessage.error('排序更新失败')
  }
}

// 对话框关闭
const handleDialogClose = () => {
  if (formRef.value) {
    formRef.value.resetFields()
  }
  // 清空套系列表，下次打开时重新加载
  packageList.value = []
}

// 分页
const handleSizeChange = () => {
  pagination.page = 1
  loadBanners()
}

const handlePageChange = () => {
  loadBanners()
}

// 处理图片加载错误（URL过期时重新获取）
const handleImageError = async (row) => {
  if (!row.image) return
  
  // 如果是 cloud:// fileID，重新获取临时URL
  if (row.image.startsWith('cloud://')) {
    try {
      console.log('🔄 Banner图片URL可能已过期，重新获取临时URL:', row.title)
      // 重新获取URL（getDisplayURL 会自动检查缓存是否过期）
      row.displayImage = await getDisplayURL(row.image)
      console.log('✅ 临时URL重新获取成功')
    } catch (err) {
      console.error('重新获取图片URL失败:', err)
    }
  }
}

onMounted(() => {
  loadBanners()
})
</script>

<style scoped>
.banners-page {
  padding: 20px;
}

.page-header {
  margin-bottom: 20px;
}
</style>

