<template>
  <div class="clothing-items-page">
    <div class="page-header flex-between">
      <h2>服饰管理</h2>
      <el-button type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon> 添加服饰
      </el-button>
    </div>

    <!-- 服饰列表 -->
    <el-row :gutter="20">
      <el-col :span="6" v-for="item in clothingItems" :key="item._id">
        <el-card class="clothing-card">
          <div class="clothing-cover">
            <el-image 
              :src="item.displayImageUrl || item.imageUrl" 
              fit="contain" 
              style="width: 100%; height: 200px; background-color: #f5f7fa;"
              :error-icon="true"
              @error="() => handleImageError(item)"
            >
              <template #error>
                <div style="width: 100%; height: 200px; display: flex; align-items: center; justify-content: center; background-color: #f5f5f5; color: #909399; font-size: 12px;">
                  加载失败
                </div>
              </template>
            </el-image>
            <div class="clothing-category">
              {{ item.category }}
            </div>
          </div>
          
          <div class="clothing-info">
            <h3>{{ item.name }}</h3>
            
            <div class="clothing-stats">
              <div class="stat-item">
                <div class="stat-label">排序</div>
                <div class="stat-value">{{ item.sortOrder || 0 }}</div>
              </div>
              <div class="stat-item">
                <div class="stat-label">状态</div>
                <div class="stat-value">
                  <el-tag :type="item.status === 'active' ? 'success' : 'danger'">
                    {{ item.status === 'active' ? '正常' : '禁用' }}
                  </el-tag>
                </div>
              </div>
            </div>
            
            <div class="clothing-actions">
              <el-button size="small" type="primary" @click="handleEdit(item)">编辑</el-button>
              <el-button size="small" type="danger" @click="handleDelete(item)">删除</el-button>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 编辑/添加对话框 -->
    <el-dialog
      v-model="editDialog.visible"
      :title="editDialog.isEdit ? '编辑服饰' : '添加服饰'"
      width="600px"
    >
      <el-form :model="editDialog.form" label-width="100px">
        <el-form-item label="服饰名称" required>
          <el-input v-model="editDialog.form.name" placeholder="例如：哈利波特眼镜" />
        </el-form-item>

        <el-form-item label="分类" required>
          <el-select v-model="editDialog.form.category" placeholder="请选择分类">
            <el-option label="眼镜" value="眼镜" />
            <el-option label="帽子" value="帽子" />
            <el-option label="围巾" value="围巾" />
            <el-option label="领结" value="领结" />
            <el-option label="Cosplay" value="Cosplay" />
            <el-option label="其他" value="其他" />
          </el-select>
        </el-form-item>

        <el-form-item label="服饰图片" required>
          <div class="upload-tip">请上传透明底PNG图片，建议尺寸 512x512</div>
          <ImageUpload v-model="editDialog.form.imageUrlArray" :limit="1" />
        </el-form-item>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="排序">
              <el-input-number v-model="editDialog.form.sortOrder" :min="0" style="width: 100%;" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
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

        <el-form-item label="去逛逛链接">
          <el-input
            v-model="editDialog.form.shopLink"
            placeholder="例如：https://item.taobao.com/xxx"
          />
        </el-form-item>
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
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getClothingItems, createClothingItem, updateClothingItem, deleteClothingItem } from '@/api/clothingItem'
import { getDisplayURL } from '@/utils/imageUrlManager'
import ImageUpload from '@/components/ImageUpload.vue'

const clothingItems = ref([])

const editDialog = reactive({
  visible: false,
  isEdit: false,
  loading: false,
  form: {
    _id: '',
    name: '',
    category: '',
    imageUrlArray: [],
    imageUrl: '',
    status: 'active',
    sortOrder: 1,
    shopLink: ''
  }
})

// 加载服饰列表
const loadClothingItems = async () => {
  try {
    const res = await getClothingItems()
    if (res.success) {
      const items = res.data || []
      
      // 转换图片URL
      for (const item of items) {
        if (item.imageUrl) {
          try {
            item.displayImageUrl = await getDisplayURL(item.imageUrl)
          } catch (err) {
            console.error('转换服饰图片URL失败:', err)
            item.displayImageUrl = item.imageUrl
          }
        }
      }
      
      clothingItems.value = items
    } else {
      ElMessage.error(res.message || '加载失败')
    }
  } catch (err) {
    ElMessage.error('网络请求失败')
  }
}

// 添加服饰
const handleAdd = () => {
  editDialog.form = {
    _id: '',
    name: '',
    category: '眼镜',
    imageUrlArray: [],
    imageUrl: '',
    status: 'active',
    sortOrder: clothingItems.value.length + 1,
    shopLink: ''
  }
  editDialog.isEdit = false
  editDialog.visible = true
}

// 编辑服饰
const handleEdit = (item) => {
  editDialog.form = {
    ...item,
    imageUrlArray: item.imageUrl ? [item.imageUrl] : []
  }
  editDialog.isEdit = true
  editDialog.visible = true
}

// 删除服饰
const handleDelete = async (item) => {
  try {
    await ElMessageBox.confirm('确定要删除该服饰吗？', '提示', {
      type: 'warning'
    })
    
    const res = await deleteClothingItem(item._id)
    if (res.success) {
      ElMessage.success('删除成功')
      loadClothingItems()
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

// 确认编辑
const confirmEdit = async () => {
  if (!editDialog.form.name || !editDialog.form.category) {
    ElMessage.warning('请填写必填项')
    return
  }

  // 处理图片
  if (editDialog.form.imageUrlArray.length > 0) {
    editDialog.form.imageUrl = editDialog.form.imageUrlArray[0]
  } else {
    ElMessage.warning('请上传服饰图片')
    return
  }

  editDialog.loading = true
  
  try {
    let res
    if (editDialog.isEdit) {
      res = await updateClothingItem(editDialog.form._id, editDialog.form)
    } else {
      res = await createClothingItem(editDialog.form)
    }
    
    if (res.success) {
      ElMessage.success(editDialog.isEdit ? '编辑成功' : '添加成功')
      editDialog.visible = false
      await loadClothingItems()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (err) {
    console.error('保存服饰失败:', err)
    ElMessage.error('操作失败')
  } finally {
    editDialog.loading = false
  }
}

// 处理图片加载错误
const handleImageError = async (item) => {
  if (!item.imageUrl) return
  
  if (item.imageUrl.startsWith('cloud://')) {
    try {
      item.displayImageUrl = await getDisplayURL(item.imageUrl)
    } catch (err) {
      console.error('重新获取图片URL失败:', err)
    }
  }
}

onMounted(() => {
  loadClothingItems()
})
</script>

<style scoped>
.clothing-card {
  margin-bottom: 20px;
}

.clothing-cover {
  position: relative;
  border-radius: 8px;
  overflow: hidden;
  margin: -20px -20px 0;
}

.clothing-category {
  position: absolute;
  top: 10px;
  right: 10px;
  background: rgba(0, 0, 0, 0.6);
  color: white;
  padding: 4px 12px;
  border-radius: 4px;
  font-size: 12px;
}

.clothing-info {
  padding-top: 20px;
}

.clothing-info h3 {
  font-size: 16px;
  margin-bottom: 8px;
  text-align: center;
}

.clothing-stats {
  display: flex;
  justify-content: space-around;
  margin-bottom: 16px;
  background-color: #f5f7fa;
  padding: 10px;
  border-radius: 4px;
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
  font-size: 14px;
  font-weight: bold;
  color: #303133;
}

.clothing-actions {
  display: flex;
  justify-content: center;
  gap: 10px;
}

.upload-tip {
  font-size: 12px;
  color: #909399;
  margin-bottom: 8px;
}
</style>

