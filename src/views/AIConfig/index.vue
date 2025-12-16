<template>
  <div class="ai-config-container">
    <el-page-header @back="$router.back()" content="AI生成配置" style="margin-bottom: 20px;" />

    <el-tabs v-model="activeTab" type="border-card">
      <!-- Tab 1: AI服务商配置 -->
      <el-tab-pane label="AI服务商配置" name="providers">
        <ProviderTemplates />
      </el-tab-pane>

      <!-- Tab 2: 套系关联配置 -->
      <el-tab-pane label="套系生成配置" name="packages">
        <el-card>
          <template #header>
            <div class="flex-between">
              <span>套系列表</span>
              <el-input
                v-model="searchKeyword"
                placeholder="搜索套系名称"
                style="width: 300px;"
                clearable
              >
                <template #prefix>
                  <el-icon><Search /></el-icon>
                </template>
              </el-input>
            </div>
          </template>

          <el-table :data="filteredPackages" stripe>
            <el-table-column prop="name" label="套系名称" width="200" />
            <el-table-column label="AI配置" width="200">
              <template #default="{ row }">
                <el-tag v-if="row.aiConfig && row.aiConfig.providerId" type="success">{{ getAIConfigName(row.aiConfig.providerId) }}</el-tag>
                <el-tag v-else type="info">未配置</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="生成模式" width="120">
              <template #default="{ row }">
                <span v-if="row.aiConfig && row.aiConfig.generateMode">
                  {{ row.aiConfig.generateMode === 'single' ? '单次生成' : '批量生成' }}
                </span>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column label="测试状态" width="120" align="center">
              <template #default="{ row }">
                <el-tag v-if="row.tested" type="success">已测试</el-tag>
                <el-tag v-else type="warning">未测试</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="发布状态" width="120" align="center">
              <template #default="{ row }">
                <el-tag v-if="row.published" type="success">已发布</el-tag>
                <el-tag v-else type="info">草稿</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="280" fixed="right">
              <template #default="{ row }">
                <el-button
                  size="small"
                  type="primary"
                  @click="handleConfigPackage(row)"
                >
                  <el-icon><Setting /></el-icon> 配置
                </el-button>
                <el-button
                  v-if="row.aiConfigId"
                  size="small"
                  type="success"
                  @click="handleTestGenerate(row)"
                >
                  <el-icon><MagicStick /></el-icon> 测试
                </el-button>
                <el-button
                  v-if="row.tested && !row.published"
                  size="small"
                  type="warning"
                  @click="handlePublish(row)"
                >
                  <el-icon><Upload /></el-icon> 发布
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>

      <!-- Tab 3: 即时生成配置 -->
      <el-tab-pane label="即时生成配置" name="instant">
        <el-card>
          <template #header>
            <div class="flex-between">
              <span>即时生成AI配置</span>
              <div>
                <el-button @click="handleViewInstantConfig" style="margin-right: 10px;">
                  <el-icon><View /></el-icon> 查看配置
                </el-button>
                <el-button type="primary" @click="handleEditInstantConfig">
                  <el-icon><Edit /></el-icon> 编辑配置
                </el-button>
              </div>
            </div>
          </template>

          <el-descriptions :column="2" border>
            <el-descriptions-item label="AI配置">
              <el-tag type="success">{{ instantConfig.aiConfigName || '未配置' }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="状态">
              <el-tag :type="instantConfig.enabled ? 'success' : 'danger'">
                {{ instantConfig.enabled ? '已启用' : '已禁用' }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="生成数量">
              {{ instantConfig.generateCount || 1 }}张
            </el-descriptions-item>
            <el-descriptions-item label="超时时间">
              {{ instantConfig.timeout || 120 }}秒
            </el-descriptions-item>
            <el-descriptions-item label="最后测试时间" :span="2">
              {{ instantConfig.lastTestTime || '未测试' }}
            </el-descriptions-item>
          </el-descriptions>

          <el-divider />

          <div style="display: flex; gap: 10px;">
            <el-button
              v-if="instantConfig.tested && !instantConfig.published"
              type="success"
              @click="handlePublishInstant"
            >
              <el-icon><Upload /></el-icon> 发布上线
            </el-button>
            <el-button
              v-if="instantConfig.published"
              type="warning"
              @click="handleRevokeInstant"
            >
              <el-icon><Download /></el-icon> 撤回下线
            </el-button>
          </div>
        </el-card>
      </el-tab-pane>

      <!-- Tab 4: 发布历史 -->
      <el-tab-pane label="发布历史" name="history">
        <el-card>
          <el-timeline>
            <el-timeline-item
              v-for="item in publishHistory"
              :key="item.id"
              :timestamp="item.timestamp"
              placement="top"
              :type="getHistoryType(item.type)"
            >
              <el-card>
                <h4>{{ item.title }}</h4>
                <p style="margin: 10px 0; color: #909399;">{{ item.description }}</p>
                <el-tag size="small" :type="item.status === 'success' ? 'success' : 'danger'">
                  {{ item.status === 'success' ? '成功' : '失败' }}
                </el-tag>
                <span style="margin-left: 10px; font-size: 12px; color: #909399;">
                  操作人: {{ item.operator }}
                </span>
              </el-card>
            </el-timeline-item>
          </el-timeline>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <!-- 套系配置对话框 -->
    <PackageAIConfig
      v-model="configDialog.visible"
      :package-info="configDialog.packageInfo"
      @published="handlePackagePublished"
    />

    <!-- 即时生成配置对话框（包含测试功能） -->
    <InstantAIConfigDialog
      v-model="instantDialog.visible"
      @published="handleInstantPublished"
    />

    <!-- 查看配置对话框 -->
    <el-dialog
      v-model="viewDialogVisible"
      title="即时生成配置详情"
      width="600px"
    >
      <el-descriptions :column="1" border>
        <el-descriptions-item label="AI服务商">
          {{ instantConfig.aiConfigName }}
        </el-descriptions-item>
        <el-descriptions-item label="生成数量">
          {{ instantConfig.generateCount }} 张
        </el-descriptions-item>
        <el-descriptions-item label="超时时间">
          {{ instantConfig.timeout }} 秒
        </el-descriptions-item>
        <el-descriptions-item label="参数配置">
          <pre style="background: #f5f7fa; padding: 10px; border-radius: 4px; overflow: auto; max-height: 300px; white-space: pre-wrap; word-break: break-all;">{{ JSON.stringify(instantConfig.params, null, 2) }}</pre>
        </el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button @click="viewDialogVisible = false">关闭</el-button>
        <el-button type="primary" @click="handleEditFromView">前往修改</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import ProviderTemplates from './ProviderTemplates.vue'
import PackageAIConfig from '../Packages/PackageAIConfig.vue'
import InstantAIConfigDialog from './InstantAIConfigDialog.vue'
import { getPackages } from '@/api/package'
import {
  getAllAIProviders,
  updatePackageAIConfig,
  publishPackageAIConfig,
  testAIProvider
} from '@/api/aiConfig'

const activeTab = ref('providers')
const searchKeyword = ref('')
const loading = ref(false)

const packages = ref([])
const aiConfigs = ref([])

// 即时生成配置（从数据库加载）
const instantConfig = ref({
  aiConfigId: null,
  aiConfigName: '未配置',
  generateCount: 4,
  timeout: 120,
  enabled: false,
  tested: false,
  published: false,
  lastTestTime: null
})

// 发布历史（从数据库加载，初始为空）
const publishHistory = ref([])

const configDialog = ref({
  visible: false,
  packageInfo: {}
})

const instantDialog = ref({
  visible: false
})

const viewDialogVisible = ref(false)

const handleViewInstantConfig = () => {
  viewDialogVisible.value = true
}

const handleEditFromView = () => {
  viewDialogVisible.value = false
  handleEditInstantConfig()
}

const filteredPackages = computed(() => {
  if (!searchKeyword.value) return packages.value
  return packages.value.filter(pkg =>
    pkg.name.toLowerCase().includes(searchKeyword.value.toLowerCase())
  )
})

// 创建AI配置名称映射（计算属性，更好的响应式追踪）
const aiConfigMap = computed(() => {
  const map = {}
  aiConfigs.value.forEach(config => {
    // 使用 id（已从 _id 映射）
    map[config.id] = config.name
  })
  return map
})

const getAIConfigName = (configId) => {
  return aiConfigMap.value[configId] || '未知配置'
}

// 加载数据
const loadData = async () => {
  loading.value = true
  try {
    // 加载套系列表
    const packagesRes = await getPackages()
    if (packagesRes.success && packagesRes.data) {
      packages.value = packagesRes.data
    }
    
    // 加载AI配置列表
    const providersRes = await getAllAIProviders()
    if (providersRes.success && providersRes.data) {
      // 将 _id 映射为 id，便于前端使用
      aiConfigs.value = providersRes.data.map(config => ({
        ...config,
        id: config._id || config.id
      }))
    }

    // 加载即时生成配置
    const { callCloudFunction } = await import('@/api/cloudFunction')
    const instantRes = await callCloudFunction('adminTools', {
      action: 'getInstantAIConfig'
    })
    
    if (instantRes.data) {
      const config = instantRes.data
      const aiConfig = aiConfigs.value.find(c => c.id === config.providerId)
      
      Object.assign(instantConfig.value, {
        aiConfigId: config.providerId,
        aiConfigName: aiConfig ? aiConfig.name : '未配置',
        generateCount: config.generateCount || 4,
        timeout: config.timeout || 120,
        enabled: config.enabled || false,
        tested: config.tested || false,
        published: config.published || false,
        lastTestTime: config.lastTestTime || null,
        params: config.params || {}
      })
    }
  } catch (err) {
    console.error('加载数据失败:', err)
    ElMessage.error('加载数据失败')
  } finally {
    loading.value = false
  }
}

// 初始化
onMounted(() => {
  loadData()
})

const getHistoryType = (type) => {
  const types = {
    package: 'primary',
    instant: 'success',
    error: 'danger'
  }
  return types[type] || 'info'
}

const handleConfigPackage = (row) => {
  configDialog.value.packageInfo = row
  configDialog.value.visible = true
}

const handleTestGenerate = async (row) => {
  if (!row.aiConfig || !row.aiConfig.providerId) {
    ElMessage.warning('请先配置AI服务商')
    return
  }
  
  try {
  ElMessage.info(`开始测试套系「${row.name}」的生成效果...`)
    const res = await testAIProvider(row.aiConfig.providerId, {
      packageId: row._id,
      packageName: row.name
    })
    
    if (res.success) {
      ElMessage.success('测试成功')
  row.tested = true
      await loadData()
    } else {
      ElMessage.error(res.message || '测试失败')
    }
  } catch (err) {
    console.error('测试失败:', err)
    ElMessage.error('测试失败')
  }
}

const handlePublish = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要发布套系「${row.name}」到小程序吗？发布后用户即可使用。`,
      '确认发布',
      {
        confirmButtonText: '确定发布',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    const res = await publishPackageAIConfig(row._id)
    if (res.success) {
      ElMessage.success('发布成功！')
    row.published = true
    
    // 添加到历史记录
    publishHistory.value.unshift({
      id: Date.now(),
      type: 'package',
      title: `套系「${row.name}」发布上线`,
      description: `AI配置: ${getAIConfigName(row.aiConfigId)}`,
      timestamp: new Date().toLocaleString(),
      operator: '管理员',
      status: 'success'
    })
      
      await loadData()
    } else {
      ElMessage.error(res.message || '发布失败')
    }
  } catch (err) {
    if (err !== 'cancel') {
      console.error('发布失败:', err)
      ElMessage.error('发布失败')
    }
  }
}

const handlePackagePublished = async (data) => {
  try {
    console.log('📢 收到发布事件:', data)
    
    // 注意：data.aiConfig 已经包含了所有需要的字段
    // 不需要再次调用 updatePackageAIConfig，因为在子组件中已经调用过了
    
    ElMessage.success('套系配置已保存')

    // 更新本地数据（使用嵌套结构）
    const pkg = packages.value.find(p => p._id === data.packageId)
    if (pkg) {
      pkg.aiConfig = {
        providerId: data.aiConfig.aiConfigId,
        generateMode: data.aiConfig.generateMode,
        params: data.aiConfig.parameters,
        published: data.aiConfig.published
      }
      pkg.tested = data.aiConfig.tested
    }

    // 添加到历史记录
    publishHistory.value.unshift({
      id: Date.now(),
      type: 'package',
      title: `套系「${pkg.name}」配置完成`,
      description: `AI配置: ${getAIConfigName(data.aiConfig.aiConfigId)}`,
      timestamp: new Date().toLocaleString(),
      operator: '管理员',
      status: 'success'
    })
    
    // 重新加载数据
    await loadData()
  } catch (err) {
    console.error('处理发布事件失败:', err)
    ElMessage.error('处理发布事件失败')
  }
}

const handleEditInstantConfig = () => {
  instantDialog.value.visible = true
}

const handleInstantPublished = async () => {
  // 重新加载配置
  await loadData()
  ElMessage.success('即时生成配置已发布')
  
  // 添加到历史记录
  publishHistory.value.unshift({
    id: Date.now(),
    type: 'instant_publish',
    title: '即时生成配置发布',
    description: `已完成测试并发布到小程序`,
    status: 'success',
    operator: '管理员',
    timestamp: new Date().toLocaleString()
  })
  
  ElMessage.success('即时生成配置发布成功！')
}

const handlePublishInstant = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要发布即时生成配置到小程序吗？',
      '确认发布',
      {
        confirmButtonText: '确定发布',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    // TODO: 调用发布API
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    instantConfig.value.published = true
    ElMessage.success('发布成功！')
    
    // 添加到历史记录
    publishHistory.value.unshift({
      id: Date.now(),
      type: 'instant',
      title: '即时生成配置发布上线',
      description: `AI配置: ${instantConfig.value.aiConfigName}`,
      timestamp: new Date().toLocaleString(),
      operator: '管理员',
      status: 'success'
    })
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error('发布失败')
    }
  }
}

const handleRevokeInstant = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要撤回即时生成配置吗？撤回后用户将无法使用即时生成功能。',
      '确认撤回',
      {
        confirmButtonText: '确定撤回',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    // TODO: 调用撤回API
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    instantConfig.value.published = false
    ElMessage.success('撤回成功')
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error('撤回失败')
    }
  }
}
</script>

<style scoped>
.ai-config-container {
  padding: 20px;
}

.flex-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
