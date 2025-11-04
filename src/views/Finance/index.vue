<template>
  <div class="finance-page">
    <div class="page-header flex-between">
      <h2>财务统计</h2>
      <el-button type="primary" @click="loadAllData">
        <el-icon><Refresh /></el-icon> 刷新
      </el-button>
    </div>

    <!-- 收入统计卡片 -->
    <el-row :gutter="20">
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-content">
            <div class="stat-label">今日收入</div>
            <div class="stat-value" style="color: #67c23a;">{{ formatMoney(stats.todayRevenue) }}</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-content">
            <div class="stat-label">本周收入</div>
            <div class="stat-value" style="color: #409eff;">{{ formatMoney(stats.weekRevenue) }}</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-content">
            <div class="stat-label">本月收入</div>
            <div class="stat-value" style="color: #e6a23c;">{{ formatMoney(stats.monthRevenue) }}</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-content">
            <div class="stat-label">总收入</div>
            <div class="stat-value" style="color: #f56c6c;">{{ formatMoney(stats.totalRevenue) }}</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 筛选栏 -->
    <el-card style="margin-top: 20px;">
      <el-form :inline="true">
        <el-form-item label="记录类型">
          <el-segmented v-model="recordType" :options="recordTypeOptions" />
        </el-form-item>
        <el-form-item label="日期范围">
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            style="width: 240px;"
            @change="loadRecords"
          />
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 充值记录 -->
    <el-card v-show="recordType === 'recharge'" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span>充值记录</span>
          <span style="color: #909399; font-size: 14px;">共 {{ rechargeRecords.length }} 条</span>
        </div>
      </template>
      
      <el-table :data="rechargeRecords" stripe v-loading="loadingRecharge">
        <el-table-column prop="orderId" label="充值单号" width="180" />
        <el-table-column label="用户" width="220">
          <template #default="{ row }">
            <div 
              v-if="row.userInfo"
              style="display: flex; align-items: center; gap: 10px; cursor: pointer;"
              @click="handleViewUser(row.userInfo)"
            >
              <el-avatar :size="36" :src="row.userInfo.avatar">
                <el-icon><User /></el-icon>
              </el-avatar>
              <div style="flex: 1; min-width: 0;">
                <div style="font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                  {{ row.userInfo.nickname }}
                </div>
                <div style="font-size: 12px; color: #909399;">
                  {{ row.openid?.substring(0, 10) }}...
                </div>
              </div>
            </div>
            <span v-else style="color: #909399;">{{ row.openid?.substring(0, 12) }}...</span>
          </template>
        </el-table-column>
        <el-table-column prop="amount" label="充值金额" align="right" width="120">
          <template #default="{ row }">
            <span style="font-weight: bold; color: #67c23a;">{{ formatMoney(row.amount) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="paymentMethod" label="支付方式" align="center" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.paymentMethod === 'admin'" type="warning">管理员充值</el-tag>
            <el-tag v-else type="success">微信支付</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" align="center" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'completed' ? 'success' : 'warning'">
              {{ row.status === 'completed' ? '已完成' : '处理中' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="description" label="说明" />
        <el-table-column prop="createTime" label="充值时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.createTime) }}
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 消费记录 -->
    <el-card v-show="recordType === 'consume'" style="margin-top: 20px;">
      <template #header>
        <div class="card-header">
          <span>消费记录（已支付订单）</span>
          <span style="color: #909399; font-size: 14px;">共 {{ consumeRecords.length }} 条</span>
        </div>
      </template>
      
      <el-table :data="consumeRecords" stripe v-loading="loadingConsume">
        <el-table-column label="订单ID" width="180">
          <template #default="{ row }">
            <el-button 
              text 
              type="primary" 
              @click="handleViewOrder(row._id)"
              style="padding: 0;"
            >
              {{ row._id }}
            </el-button>
          </template>
        </el-table-column>
        <el-table-column label="用户" width="220">
          <template #default="{ row }">
            <div 
              v-if="row.userInfo"
              style="display: flex; align-items: center; gap: 10px; cursor: pointer;"
              @click="handleViewUser(row.userInfo)"
            >
              <el-avatar :size="36" :src="row.userInfo.avatar">
                <el-icon><User /></el-icon>
              </el-avatar>
              <div style="flex: 1; min-width: 0;">
                <div style="font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                  {{ row.userInfo.nickname }}
                </div>
                <div style="font-size: 12px; color: #909399;">
                  {{ row._openid?.substring(0, 10) }}...
                </div>
              </div>
            </div>
            <span v-else style="color: #909399;">{{ row._openid?.substring(0, 12) }}...</span>
          </template>
        </el-table-column>
        <el-table-column label="订单类型" width="110" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.orderType === 'instant'" type="warning">即时生成</el-tag>
            <el-tag v-else type="primary">套系订单</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="packageName" label="套系/描述" min-width="150" />
        <el-table-column prop="finalPrice" label="消费金额" align="right" width="120">
          <template #default="{ row }">
            <span style="font-weight: bold; color: #f56c6c;">{{ formatMoney(row.finalPrice) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="paymentMethod" label="支付方式" align="center" width="110">
          <template #default="{ row }">
            <el-tag v-if="row.paymentMethod === 'balance'" type="info">余额支付</el-tag>
            <el-tag v-else type="success">微信支付</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="消费时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.createTime) }}
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { formatMoney, formatDate } from '@/utils/format'
import { getFinanceStats, getRechargeRecords, getConsumeRecords } from '@/api/statistics'
import { getUserAllRecords } from '@/api/user'
import { ElMessage } from 'element-plus'
import { Refresh, User } from '@element-plus/icons-vue'

const router = useRouter()

const stats = reactive({
  todayRevenue: 0,
  weekRevenue: 0,
  monthRevenue: 0,
  totalRevenue: 0
})

const recordType = ref('recharge')
const recordTypeOptions = [
  { label: '充值记录', value: 'recharge' },
  { label: '消费记录', value: 'consume' }
]

const dateRange = ref(null)
const loadingRecharge = ref(false)
const loadingConsume = ref(false)
const rechargeRecords = ref([])
const consumeRecords = ref([])

// 加载财务统计
const loadFinanceStats = async () => {
  try {
    const res = await getFinanceStats()
    if (res.success && res.data) {
      Object.assign(stats, res.data)
    }
  } catch (err) {
    console.error('加载财务统计失败:', err)
    ElMessage.error('加载财务统计失败')
  }
}

// 加载充值记录
const loadRechargeRecords = async () => {
  loadingRecharge.value = true
  try {
    const filters = {}
    if (dateRange.value && dateRange.value.length === 2) {
      filters.startDate = dateRange.value[0]
      filters.endDate = dateRange.value[1]
    }
    
    const res = await getRechargeRecords(filters)
    if (res.success && res.data) {
      rechargeRecords.value = res.data.records || []
    } else {
      ElMessage.error(res.message || '加载充值记录失败')
    }
  } catch (err) {
    console.error('加载充值记录失败:', err)
    ElMessage.error('加载充值记录失败')
  } finally {
    loadingRecharge.value = false
  }
}

// 加载消费记录
const loadConsumeRecords = async () => {
  loadingConsume.value = true
  try {
    const filters = {}
    if (dateRange.value && dateRange.value.length === 2) {
      filters.startDate = dateRange.value[0]
      filters.endDate = dateRange.value[1]
    }
    
    const res = await getConsumeRecords(filters)
    if (res.success && res.data) {
      consumeRecords.value = res.data.records || []
    } else {
      ElMessage.error(res.message || '加载消费记录失败')
    }
  } catch (err) {
    console.error('加载消费记录失败:', err)
    ElMessage.error('加载消费记录失败')
  } finally {
    loadingConsume.value = false
  }
}

// 加载记录（根据类型）
const loadRecords = async () => {
  if (recordType.value === 'recharge') {
    await loadRechargeRecords()
  } else {
    await loadConsumeRecords()
  }
}

// 查看用户详情
const handleViewUser = async (userInfo) => {
  if (!userInfo || !userInfo.openid) return
  
  router.push({
    path: '/users',
    query: { openid: userInfo.openid }
  })
}

// 查看订单详情
const handleViewOrder = (orderId) => {
  router.push({
    path: '/orders',
    query: { orderId }
  })
}

// 刷新所有数据
const loadAllData = async () => {
  await loadFinanceStats()
  await loadRecords()
}

onMounted(async () => {
  await loadFinanceStats()
  await loadRechargeRecords()
  await loadConsumeRecords()
})
</script>

<style scoped>
.stat-card {
  padding: 30px 20px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  text-align: center;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 12px;
}

.stat-value {
  font-size: 32px;
  font-weight: bold;
}
</style>

