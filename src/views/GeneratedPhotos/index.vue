<template>
  <div class="generated-photos-page">
    <div class="page-header flex-between">
      <h2>生成照片管理</h2>
      <el-button type="primary" @click="handleRefresh">
        <el-icon><Refresh /></el-icon> 刷新
      </el-button>
    </div>

    <!-- 筛选栏 -->
    <el-card class="search-card">
      <el-form :inline="true">
        <el-form-item label="订单ID">
          <el-input v-model="searchForm.orderId" placeholder="请输入订单ID" clearable style="width: 200px;" />
        </el-form-item>
        <el-form-item label="生成状态">
          <el-select v-model="searchForm.status" placeholder="全部状态" clearable style="width: 150px;">
            <el-option label="生成中" value="generating" />
            <el-option label="已完成" value="completed" />
            <el-option label="失败" value="failed" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 照片网格 -->
    <el-card style="margin-top: 20px;">
      <el-row :gutter="20">
        <el-col :span="6" v-for="item in photoList" :key="item._id">
          <div class="photo-item">
            <div class="photo-wrapper">
              <el-image
                v-if="item.photos && item.photos.length > 0"
                :src="item.displayPhotos?.[0] || item.photos[0]"
                fit="cover"
                style="width: 100%; height: 300px;"
                :preview-src-list="item.displayPhotos || item.photos"
                :error-icon="true"
              >
                <template #error>
                  <div style="width: 100%; height: 300px; display: flex; flex-direction: column; align-items: center; justify-content: center; background-color: #f5f5f5; color: #909399;">
                    <div style="font-size: 48px; margin-bottom: 8px;">📷</div>
                    <div style="font-size: 14px;">加载失败</div>
                  </div>
                </template>
              </el-image>
              <div v-else style="width: 100%; height: 300px; display: flex; flex-direction: column; align-items: center; justify-content: center; background-color: #f5f5f5; color: #909399;">
                <div style="font-size: 48px; margin-bottom: 8px;">📷</div>
                <div style="font-size: 14px;">暂无照片</div>
              </div>
              <div class="photo-overlay">
                <el-button size="small" @click="handleView(item)">查看</el-button>
                <el-button size="small" type="danger" @click="handleDelete(item)">删除</el-button>
              </div>
            </div>
            
            <div class="photo-info">
              <div class="info-row">
                <span class="label">订单ID:</span>
                <span class="value">{{ item.orderId?.substring(0, 12) }}...</span>
              </div>
              <div class="info-row">
                <span class="label">套系:</span>
                <span class="value">{{ item.packageName }}</span>
              </div>
              <div class="info-row">
                <span class="label">数量:</span>
                <span class="value">{{ item.photos.length }}张</span>
              </div>
              <div class="info-row">
                <span class="label">生成时间:</span>
                <span class="value">{{ formatDate(item.generateTime) }}</span>
              </div>
            </div>
          </div>
        </el-col>
      </el-row>

      <!-- 分页 -->
      <div style="margin-top: 20px; text-align: right;">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[12, 24, 48, 96]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 照片详情对话框 -->
    <el-dialog v-model="detailDialog.visible" title="照片详情" width="900px">
      <el-row :gutter="20">
        <el-col :span="12">
          <el-carousel height="500px" v-if="detailDialog.data && detailDialog.data.photos && detailDialog.data.photos.length > 0">
            <el-carousel-item v-for="(photo, index) in (detailDialog.data.displayPhotos || detailDialog.data.photos)" :key="index">
              <el-image 
                :src="photo" 
                fit="contain" 
                style="width: 100%; height: 100%;"
                :error-icon="true"
              >
                <template #error>
                  <div style="width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; background-color: #f5f5f5; color: #909399;">
                    <div style="font-size: 48px; margin-bottom: 8px;">📷</div>
                    <div style="font-size: 14px;">加载失败</div>
                  </div>
                </template>
              </el-image>
            </el-carousel-item>
          </el-carousel>
          <div v-else style="width: 100%; height: 500px; display: flex; flex-direction: column; align-items: center; justify-content: center; background-color: #f5f5f5; color: #909399;">
            <div style="font-size: 48px; margin-bottom: 8px;">📷</div>
            <div style="font-size: 14px;">暂无照片</div>
          </div>
        </el-col>
        
        <el-col :span="12" v-if="detailDialog.data">
          <el-descriptions :column="1" border>
            <el-descriptions-item label="订单ID">{{ detailDialog.data.orderId }}</el-descriptions-item>
            <el-descriptions-item label="套系名称">{{ detailDialog.data.packageName }}</el-descriptions-item>
            <el-descriptions-item label="照片数量">{{ detailDialog.data.photos.length }}张</el-descriptions-item>
            <el-descriptions-item label="生成时间">{{ formatDate(detailDialog.data.generateTime) }}</el-descriptions-item>
            <el-descriptions-item label="用户OpenID">{{ detailDialog.data.openid }}</el-descriptions-item>
          </el-descriptions>
          
          <div style="margin-top: 20px;">
            <el-button type="primary" @click="handleDownloadAll(detailDialog.data)">
              <el-icon><Download /></el-icon> 下载全部
            </el-button>
          </div>
        </el-col>
      </el-row>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { formatDate } from '@/utils/format'
import { getDisplayURLs } from '@/utils/imageUrlManager'
import { getGeneratedPhotos, deleteGeneratedPhotos } from '@/api/statistics'

const loading = ref(false)
const photoList = ref([])

const searchForm = reactive({
  orderId: '',
  status: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 12,
  total: 0
})

const detailDialog = reactive({
  visible: false,
  data: null
})

// 加载生成照片列表
const loadPhotos = async () => {
  loading.value = true
  try {
    const filters = {
      orderId: searchForm.orderId,
      status: searchForm.status
    }
    
    const res = await getGeneratedPhotos(
      filters,
      pagination.page,
      pagination.pageSize
    )
    
    if (res.success && res.data) {
      const photos = res.data.photos || []
      
      // 转换图片URL（从 cloud:// fileID 转为临时URL）
      for (const item of photos) {
        if (item.photos && item.photos.length > 0) {
          try {
            item.displayPhotos = await getDisplayURLs(item.photos)
          } catch (err) {
            console.error('转换照片URL失败:', err)
            item.displayPhotos = item.photos // 降级处理
          }
        }
      }
      
      photoList.value = photos
      pagination.total = res.data.total || 0
    } else {
      ElMessage.error(res.message || '加载失败')
    }
  } catch (err) {
    console.error('加载生成照片失败:', err)
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  pagination.page = 1
  loadPhotos()
}

// 重置
const handleReset = () => {
  searchForm.orderId = ''
  searchForm.status = ''
  handleSearch()
}

// 刷新
const handleRefresh = () => {
  loadPhotos()
}

// 查看详情
const handleView = async (item) => {
  try {
    // 如果还没有转换过图片URL，则转换
    if (item.photos && item.photos.length > 0 && !item.displayPhotos) {
      try {
        item.displayPhotos = await getDisplayURLs(item.photos)
      } catch (err) {
        console.error('转换照片URL失败:', err)
        item.displayPhotos = item.photos
      }
    }
    
    detailDialog.data = item
    detailDialog.visible = true
  } catch (err) {
    console.error('加载详情失败:', err)
    detailDialog.data = item
    detailDialog.visible = true
  }
}

// 删除照片
const handleDelete = (item) => {
  ElMessageBox.confirm(
    '确定要删除这组照片吗？此操作不可恢复！',
    '确认删除',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      const res = await deleteGeneratedPhotos(item.orderId)
      if (res.success) {
    ElMessage.success('删除成功')
    loadPhotos()
      } else {
        ElMessage.error(res.message || '删除失败')
      }
    } catch (err) {
      console.error('删除照片失败:', err)
      ElMessage.error('删除失败')
    }
  }).catch(() => {
    // 取消删除
  })
}

// 下载全部
const handleDownloadAll = (item) => {
  ElMessage.info('开始下载...')
  // TODO: 实现批量下载
  item.photos.forEach((photo, index) => {
    const link = document.createElement('a')
    link.href = photo
    link.download = `${item.packageName}_${index + 1}.jpg`
    link.click()
  })
}

// 分页
const handleSizeChange = () => {
  pagination.page = 1
  loadPhotos()
}

const handlePageChange = () => {
  loadPhotos()
}

onMounted(() => {
  loadPhotos()
})
</script>

<style scoped>
.search-card {
  margin-bottom: 20px;
}

.photo-item {
  margin-bottom: 20px;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  transition: all 0.3s;
}

.photo-item:hover {
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  transform: translateY(-2px);
}

.photo-wrapper {
  position: relative;
  overflow: hidden;
}

.photo-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  opacity: 0;
  transition: opacity 0.3s;
}

.photo-wrapper:hover .photo-overlay {
  opacity: 1;
}

.photo-info {
  padding: 12px;
  background: white;
}

.info-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 14px;
}

.info-row:last-child {
  margin-bottom: 0;
}

.info-row .label {
  color: #909399;
}

.info-row .value {
  color: #303133;
  font-weight: 500;
}
</style>

