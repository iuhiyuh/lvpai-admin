<template>
  <div class="categories-page">
    <div class="page-header flex-between">
      <h2>分类管理</h2>
      <el-button type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon> 添加分类
      </el-button>
    </div>

    <!-- 说明 -->
    <el-alert
      type="info"
      :closable="false"
      style="margin-bottom: 20px;"
    >
      <template #title>
        <div style="font-weight: bold; margin-bottom: 8px;">💡 分类说明</div>
      </template>
      <div style="line-height: 1.8; color: #666; font-size: 14px;">
        • 分类统一管理，后台和小程序自动同步<br/>
        • 添加套系时，只能从这里配置的分类中选择<br/>
        • 可以拖拽调整分类顺序，禁用后小程序端不显示
      </div>
    </el-alert>

    <!-- 分类列表 -->
    <el-card>
      <el-table :data="categories" v-loading="loading" stripe>
        <el-table-column label="图标" width="80" align="center">
          <template #default="{ row }">
            <span style="font-size: 32px;">{{ row.icon }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="name" label="分类名称" width="150">
          <template #default="{ row }">
            <span style="font-weight: bold;">{{ row.name }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="id" label="分类ID" width="150">
          <template #default="{ row }">
            <el-tag>{{ row.id }}</el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="description" label="描述" min-width="200" />

        <el-table-column label="排序" width="100" align="center">
          <template #default="{ row }">
            <el-tag type="info">{{ row.sortOrder }}</el-tag>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-switch
              v-model="row.enabled"
              @change="handleToggle(row)"
              active-text="启用"
              inactive-text="禁用"
            />
          </template>
        </el-table-column>

        <el-table-column label="操作" width="250" fixed="right">
          <template #default="{ row, $index }">
            <el-button size="small" @click="handleMoveUp($index)" :disabled="$index === 0">
              <el-icon><Top /></el-icon> 上移
            </el-button>
            <el-button size="small" @click="handleMoveDown($index)" :disabled="$index === categories.length - 1">
              <el-icon><Bottom /></el-icon> 下移
            </el-button>
            <el-button size="small" type="primary" @click="handleEdit(row)">编辑</el-button>
            <el-button size="small" type="danger" @click="handleDelete(row, $index)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div style="margin-top: 20px; text-align: right;">
        <el-button type="success" @click="handleSave" :loading="saving">
          <el-icon><Check /></el-icon> 保存配置
        </el-button>
      </div>
    </el-card>

    <!-- 编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="500px"
    >
      <el-form :model="editForm" label-width="100px">
        <el-form-item label="分类ID" required>
          <el-input
            v-model="editForm.id"
            placeholder="如：male"
            :disabled="!isAdd"
          />
          <div style="font-size: 12px; color: #909399; margin-top: 5px;">
            {{ isAdd ? '英文字母，创建后不可修改' : '创建后不可修改' }}
          </div>
        </el-form-item>

        <el-form-item label="分类名称" required>
          <el-input v-model="editForm.name" placeholder="如：男性" />
        </el-form-item>

        <el-form-item label="图标">
          <el-input v-model="editForm.icon" placeholder="如：👨" maxlength="2" />
          <div style="font-size: 12px; color: #909399; margin-top: 5px;">
            输入emoji表情
          </div>
        </el-form-item>

        <el-form-item label="描述">
          <el-input
            v-model="editForm.description"
            type="textarea"
            :rows="2"
            placeholder="分类描述"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleConfirm">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Check, Top, Bottom } from '@element-plus/icons-vue'
import { getCategoriesConfig, updateCategories } from '@/api/category'

const loading = ref(false)
const saving = ref(false)
const categories = ref([])
const dialogVisible = ref(false)
const dialogTitle = ref('')
const isAdd = ref(false)
const editForm = ref({
  id: '',
  name: '',
  icon: '',
  description: '',
  sortOrder: 1,
  enabled: true
})
const editIndex = ref(-1)

// 加载分类配置
const loadCategories = async () => {
  loading.value = true
  try {
    const res = await getCategoriesConfig()
    if (res.success) {
      categories.value = res.data || []
    } else {
      ElMessage.error(res.message || '加载失败')
    }
  } catch (err) {
    console.error('加载分类配置失败:', err)
    ElMessage.error('网络请求失败')
  } finally {
    loading.value = false
  }
}

// 添加分类
const handleAdd = () => {
  isAdd.value = true
  dialogTitle.value = '添加分类'
  editForm.value = {
    id: '',
    name: '',
    icon: '',
    description: '',
    sortOrder: categories.value.length + 1,
    enabled: true
  }
  dialogVisible.value = true
}

// 编辑分类
const handleEdit = (row) => {
  isAdd.value = false
  dialogTitle.value = '编辑分类'
  editForm.value = { ...row }
  editIndex.value = categories.value.findIndex(c => c.id === row.id)
  dialogVisible.value = true
}

// 确认添加/编辑
const handleConfirm = () => {
  if (!editForm.value.id || !editForm.value.name) {
    ElMessage.warning('请填写分类ID和名称')
    return
  }

  if (isAdd.value) {
    // 检查ID是否重复
    if (categories.value.some(c => c.id === editForm.value.id)) {
      ElMessage.warning('分类ID已存在')
      return
    }
    categories.value.push({ ...editForm.value })
  } else {
    // 更新现有分类
    if (editIndex.value >= 0) {
      categories.value[editIndex.value] = { ...editForm.value }
    }
  }

  dialogVisible.value = false
  ElMessage.success(isAdd.value ? '添加成功，请点击"保存配置"生效' : '修改成功，请点击"保存配置"生效')
}

// 删除分类
const handleDelete = (row, index) => {
  ElMessageBox.confirm(
    `确定要删除分类"${row.name}"吗？`,
    '确认删除',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    categories.value.splice(index, 1)
    ElMessage.success('删除成功，请点击"保存配置"生效')
  }).catch(() => {})
}

// 上移
const handleMoveUp = (index) => {
  if (index > 0) {
    const temp = categories.value[index]
    categories.value[index] = categories.value[index - 1]
    categories.value[index - 1] = temp
    updateSortOrder()
    ElMessage.success('已上移，请点击"保存配置"生效')
  }
}

// 下移
const handleMoveDown = (index) => {
  if (index < categories.value.length - 1) {
    const temp = categories.value[index]
    categories.value[index] = categories.value[index + 1]
    categories.value[index + 1] = temp
    updateSortOrder()
    ElMessage.success('已下移，请点击"保存配置"生效')
  }
}

// 更新排序号
const updateSortOrder = () => {
  categories.value.forEach((cat, index) => {
    cat.sortOrder = index + 1
  })
}

// 切换启用/禁用
const handleToggle = (row) => {
  ElMessage.success(`已${row.enabled ? '启用' : '禁用'}，请点击"保存配置"生效`)
}

// 保存配置
const handleSave = async () => {
  if (categories.value.length === 0) {
    ElMessage.warning('至少需要一个分类')
    return
  }

  saving.value = true
  try {
    const res = await updateCategories(categories.value)
    if (res.success) {
      ElMessage.success('保存成功！后台和小程序已同步')
      loadCategories() // 重新加载
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch (err) {
    console.error('保存分类配置失败:', err)
    ElMessage.error('网络请求失败')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadCategories()
})
</script>

<style scoped>
.categories-page {
  padding: 20px;
}

.page-header {
  margin-bottom: 20px;
}

.flex-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>

