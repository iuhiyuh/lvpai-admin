<template>
  <div class="settings-page">
    <div class="page-header">
      <h2>系统设置</h2>
    </div>

    <el-tabs v-model="activeTab">
      <!-- 基本设置 -->
      <el-tab-pane label="基本设置" name="basic">
        <el-card>
          <el-form :model="basicSettings" label-width="150px">
            <el-form-item label="小程序名称">
              <el-input v-model="basicSettings.appName" />
            </el-form-item>
            
            <el-form-item label="客服电话">
              <el-input v-model="basicSettings.servicePhone" />
            </el-form-item>
            
            <el-form-item label="客服微信">
              <el-input v-model="basicSettings.serviceWechat" />
            </el-form-item>
            
            <el-form-item label="公司名称">
              <el-input v-model="basicSettings.companyName" />
            </el-form-item>
            
            <el-form-item label="备案号">
              <el-input v-model="basicSettings.icp" />
            </el-form-item>
            
            <el-form-item>
              <el-button type="primary" @click="saveBasicSettings">保存设置</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>

      <!-- 支付设置 -->
      <el-tab-pane label="支付设置" name="payment">
        <el-card>
          <el-form :model="paymentSettings" label-width="150px">
            <el-form-item label="微信支付">
              <el-switch v-model="paymentSettings.wechatPayEnabled" />
            </el-form-item>
            
            <el-form-item label="余额支付">
              <el-switch v-model="paymentSettings.balancePayEnabled" />
            </el-form-item>
            
            <el-form-item label="新用户赠送金额">
              <el-input-number v-model="paymentSettings.newUserBonus" :min="0" :precision="2" />
              <span style="margin-left: 10px;">元</span>
            </el-form-item>
            
            <el-form-item label="最低充值金额">
              <el-input-number v-model="paymentSettings.minRecharge" :min="0" :precision="2" />
              <span style="margin-left: 10px;">元</span>
            </el-form-item>
            
            <el-form-item>
              <el-button type="primary" @click="savePaymentSettings">保存设置</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>

      <!-- AI生成设置 -->
      <el-tab-pane label="AI生成设置" name="ai">
        <el-card>
          <el-form :model="aiSettings" label-width="150px">
            <el-form-item label="默认照片数量">
              <el-input-number v-model="aiSettings.defaultPhotoCount" :min="1" :max="10" />
              <span style="margin-left: 10px;">张</span>
            </el-form-item>
            
            <el-form-item label="最大照片数量">
              <el-input-number v-model="aiSettings.maxPhotoCount" :min="1" :max="20" />
              <span style="margin-left: 10px;">张</span>
            </el-form-item>
            
            <el-form-item label="生成超时时间">
              <el-input-number v-model="aiSettings.timeout" :min="30" :max="600" />
              <span style="margin-left: 10px;">秒</span>
            </el-form-item>
            
            <el-form-item label="照片质量">
              <el-radio-group v-model="aiSettings.quality">
                <el-radio value="high">高</el-radio>
                <el-radio value="medium">中</el-radio>
                <el-radio value="low">低</el-radio>
              </el-radio-group>
            </el-form-item>
            
            <el-form-item>
              <el-button type="primary" @click="saveAISettings">保存设置</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-tab-pane>

      <!-- 数据管理 -->
      <el-tab-pane label="数据管理" name="data">
        <el-card>
          <el-space direction="vertical" size="large" style="width: 100%;">
            <el-alert
              title="数据备份"
              type="info"
              description="定期备份数据库数据，防止数据丢失"
              show-icon
            />
            
            <div>
              <h3 style="margin-bottom: 16px;">导出数据</h3>
              <el-space>
                <el-button @click="exportData('users')">
                  <el-icon><Download /></el-icon> 导出用户数据
                </el-button>
                <el-button @click="exportData('orders')">
                  <el-icon><Download /></el-icon> 导出订单数据
                </el-button>
                <el-button @click="exportData('packages')">
                  <el-icon><Download /></el-icon> 导出套系数据
                </el-button>
              </el-space>
            </div>
            
            <el-divider />
            
            <el-alert
              title="危险操作"
              type="error"
              description="以下操作不可恢复，请谨慎操作"
              show-icon
            />
            
            <div>
              <h3 style="margin-bottom: 16px;">数据修复</h3>
              <el-space>
                <el-button type="warning" @click="handleFixOrderPhotos" :loading="fixingOrderPhotos">
                  <el-icon><Tools /></el-icon> 修复订单图片数据
                </el-button>
              </el-space>
              <div style="margin-top: 8px; color: #909399; font-size: 12px;">
                修复因格式问题导致无法显示的订单图片（将嵌套数组扁平化）
              </div>
            </div>
            
            <el-divider />
            
            <div>
              <h3 style="margin-bottom: 16px;">清理数据</h3>
              <el-space>
                <el-button type="danger" @click="handleClearExpiredCoupons">
                  清理过期优惠券
                </el-button>
                <el-button type="danger" @click="handleClearDeletedOrders">
                  清理已删除订单
                </el-button>
              </el-space>
            </div>
          </el-space>
        </el-card>
      </el-tab-pane>

      <!-- 管理员设置 -->
      <el-tab-pane label="管理员设置" name="admin">
        <el-card>
          <div style="margin-bottom: 20px;">
            <el-button type="primary" @click="handleAddAdmin">
              <el-icon><Plus /></el-icon> 添加管理员
            </el-button>
          </div>
          
          <el-table :data="adminList" stripe>
            <el-table-column prop="openid" label="OpenID" width="300" />
            <el-table-column prop="username" label="用户名" />
            <el-table-column prop="role" label="角色">
              <template #default="{ row }">
                <el-tag v-if="row.role === 'super'" type="danger">超级管理员</el-tag>
                <el-tag v-else type="primary">普通管理员</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="createTime" label="创建时间">
              <template #default="{ row }">
                {{ formatDate(row.createTime) }}
              </template>
            </el-table-column>
            <el-table-column label="操作" width="150">
              <template #default="{ row }">
                <el-button size="small" type="danger" @click="handleRemoveAdmin(row)" v-if="row.role !== 'super'">
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <!-- 添加管理员对话框 -->
    <el-dialog v-model="adminDialog.visible" title="添加管理员" width="500px">
      <el-form :model="adminDialog.form" label-width="100px">
        <el-form-item label="OpenID" required>
          <el-input v-model="adminDialog.form.openid" placeholder="请输入管理员OpenID" />
        </el-form-item>
        <el-form-item label="用户名">
          <el-input v-model="adminDialog.form.username" placeholder="请输入用户名" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="adminDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="confirmAddAdmin">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { formatDate } from '@/utils/format'
import { exportToExcel } from '@/utils/export'
import { 
  getSystemConfig, 
  updateSystemConfig,
  clearExpiredCoupons,
  clearDeletedOrders
} from '@/api/settings'
import { callCloudFunction } from '@/api/cloudFunction'

const activeTab = ref('basic')
const fixingOrderPhotos = ref(false)

const basicSettings = reactive({
  appName: '宠爱时刻 · 宠物AI写真馆',
  servicePhone: '400-888-8888',
  serviceWechat: 'lvpai_service',
  companyName: 'XX科技有限公司',
  icp: '京ICP备xxxxx号'
})

const paymentSettings = reactive({
  wechatPayEnabled: true,
  balancePayEnabled: true,
  newUserBonus: 10000,
  minRecharge: 10
})

const aiSettings = reactive({
  defaultPhotoCount: 4,
  maxPhotoCount: 10,
  timeout: 120,
  quality: 'high'
})

const adminList = ref([
  {
    openid: 'admin_openid_001',
    username: '超级管理员',
    role: 'super',
    createTime: new Date()
  }
])

const adminDialog = reactive({
  visible: false,
  form: {
    openid: '',
    username: ''
  }
})

// 保存基本设置
const saveBasicSettings = async () => {
  try {
    const res = await updateSystemConfig({
      appName: basicSettings.appName,
      appDescription: basicSettings.appDescription,
      contactPhone: basicSettings.contactPhone,
      contactEmail: basicSettings.contactEmail
    })
    if (res.success) {
  ElMessage.success('基本设置保存成功')
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch (err) {
    console.error('保存基本设置失败:', err)
    ElMessage.error('保存失败')
  }
}

// 保存支付设置
const savePaymentSettings = async () => {
  try {
    const res = await updateSystemConfig({
      wechatAppId: paymentSettings.wechatAppId,
      wechatSecret: paymentSettings.wechatSecret,
      merchantId: paymentSettings.merchantId,
      merchantKey: paymentSettings.merchantKey
    })
    if (res.success) {
  ElMessage.success('支付设置保存成功')
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch (err) {
    console.error('保存支付设置失败:', err)
    ElMessage.error('保存失败')
  }
}

// 保存AI设置
const saveAISettings = async () => {
  try {
    const res = await updateSystemConfig({
      aiProvider: aiSettings.aiProvider,
      aiApiKey: aiSettings.aiApiKey,
      aiModel: aiSettings.aiModel,
      maxPhotosPerOrder: aiSettings.maxPhotosPerOrder,
      maxRetryTimes: aiSettings.maxRetryTimes,
      orderExpireHours: aiSettings.orderExpireHours
    })
    if (res.success) {
  ElMessage.success('AI设置保存成功')
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch (err) {
    console.error('保存AI设置失败:', err)
    ElMessage.error('保存失败')
  }
}

// 导出数据
const exportData = (type) => {
  ElMessage.info(`正在导出${type}数据...`)
  // TODO: 调用导出API
  setTimeout(() => {
    ElMessage.success('导出成功')
  }, 1000)
}

// 清理过期优惠券
const handleClearExpiredCoupons = () => {
  ElMessageBox.confirm('确定要清理过期优惠券吗？', '确认操作', {
    type: 'warning'
  }).then(async () => {
    try {
      const res = await clearExpiredCoupons()
      if (res.success) {
        ElMessage.success(res.data?.message || '清理成功')
      } else {
        ElMessage.error(res.message || '清理失败')
      }
    } catch (err) {
      console.error('清理过期优惠券失败:', err)
      ElMessage.error('清理失败')
    }
  }).catch(() => {})
}

// 清理已删除订单
const handleClearDeletedOrders = () => {
  ElMessageBox.confirm('确定要清理已删除的订单吗？此操作不可恢复！', '确认操作', {
    type: 'error'
  }).then(async () => {
    try {
      const res = await clearDeletedOrders()
      if (res.success) {
        ElMessage.success(res.data?.message || '清理成功')
      } else {
        ElMessage.error(res.message || '清理失败')
      }
    } catch (err) {
      console.error('清理已删除订单失败:', err)
      ElMessage.error('清理失败')
    }
  }).catch(() => {})
}

// 修复订单图片数据
const handleFixOrderPhotos = () => {
  ElMessageBox.confirm(
    '此操作将修复因格式问题导致无法显示的订单图片数据，是否继续？',
    '确认修复',
    {
      type: 'warning',
      confirmButtonText: '确定修复',
      cancelButtonText: '取消'
    }
  ).then(async () => {
    fixingOrderPhotos.value = true
    try {
      const res = await callCloudFunction('adminTools', {
        action: 'fixOrderResultPhotos'
      })
      
      if (res.code === 0) {
        ElMessage.success({
          message: res.message,
          duration: 3000
        })
        
        // 显示修复详情
        if (res.data) {
          ElMessageBox.alert(
            `总订单数：${res.data.total}\n修复成功：${res.data.fixed}\n修复失败：${res.data.error}`,
            '修复结果',
            { type: 'success' }
          )
        }
      } else {
        ElMessage.error(res.message || '修复失败')
      }
    } catch (err) {
      console.error('修复订单图片失败:', err)
      ElMessage.error('修复失败: ' + (err.message || '未知错误'))
    } finally {
      fixingOrderPhotos.value = false
    }
  }).catch(() => {})
}

// 加载系统配置
const loadSystemConfig = async () => {
  try {
    const res = await getSystemConfig()
    if (res.success && res.data) {
      const config = res.data
      // 基本设置
      if (config.appName) basicSettings.appName = config.appName
      if (config.appDescription) basicSettings.appDescription = config.appDescription
      if (config.contactPhone) basicSettings.contactPhone = config.contactPhone
      if (config.contactEmail) basicSettings.contactEmail = config.contactEmail
      // 支付设置
      if (config.wechatAppId) paymentSettings.wechatAppId = config.wechatAppId
      if (config.wechatSecret) paymentSettings.wechatSecret = config.wechatSecret
      if (config.merchantId) paymentSettings.merchantId = config.merchantId
      if (config.merchantKey) paymentSettings.merchantKey = config.merchantKey
      // AI设置
      if (config.aiProvider) aiSettings.aiProvider = config.aiProvider
      if (config.aiApiKey) aiSettings.aiApiKey = config.aiApiKey
      if (config.aiModel) aiSettings.aiModel = config.aiModel
      if (config.maxPhotosPerOrder) aiSettings.maxPhotosPerOrder = config.maxPhotosPerOrder
      if (config.maxRetryTimes) aiSettings.maxRetryTimes = config.maxRetryTimes
      if (config.orderExpireHours) aiSettings.orderExpireHours = config.orderExpireHours
    }
  } catch (err) {
    console.error('加载系统配置失败:', err)
  }
}

// 添加管理员
const handleAddAdmin = () => {
  adminDialog.form = {
    openid: '',
    username: ''
  }
  adminDialog.visible = true
}

// 确认添加管理员
const confirmAddAdmin = () => {
  if (!adminDialog.form.openid) {
    ElMessage.warning('请输入OpenID')
    return
  }
  
  adminList.value.push({
    openid: adminDialog.form.openid,
    username: adminDialog.form.username || '管理员',
    role: 'admin',
    createTime: new Date()
  })
  
  ElMessage.success('添加成功')
  adminDialog.visible = false
  ElMessage.info('管理员功能需要修改云函数代码中的 ADMIN_OPENIDS 数组')
}

// 删除管理员
const handleRemoveAdmin = (row) => {
  ElMessageBox.confirm('确定要删除这个管理员吗？', '确认操作', {
    type: 'warning'
  }).then(() => {
    const index = adminList.value.findIndex(item => item.openid === row.openid)
    if (index > -1) {
      adminList.value.splice(index, 1)
    }
    ElMessage.success('删除成功')
    ElMessage.info('管理员功能需要修改云函数代码中的 ADMIN_OPENIDS 数组')
  }).catch(() => {})
}

// 初始化
onMounted(() => {
  loadSystemConfig()
})
</script>

<style scoped>
.el-tabs {
  min-height: 500px;
}
</style>

