<template>
  <div class="users-page">
    <div class="page-header flex-between">
      <h2>用户管理</h2>
      <el-button type="primary" @click="handleRefresh">
        <el-icon><Refresh /></el-icon> 刷新
      </el-button>
    </div>

    <!-- 搜索栏 -->
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="用户OpenID">
          <el-input v-model="searchForm.openid" placeholder="请输入OpenID" clearable />
        </el-form-item>
        <el-form-item label="昵称">
          <el-input v-model="searchForm.nickname" placeholder="请输入昵称" clearable />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 用户列表 -->
    <el-card style="margin-top: 20px;">
      <el-table
        :data="userList"
        v-loading="loading"
        stripe
        style="width: 100%"
      >
        <el-table-column prop="nickname" label="用户" width="200">
          <template #default="{ row }">
            <div style="display: flex; align-items: center; gap: 10px;">
              <el-avatar :size="40" :src="getDisplayAvatar(row)">
                <template v-if="!getDisplayAvatar(row)">
                  <el-icon><User /></el-icon>
                </template>
                <template v-else>
                  {{ getDisplayNickname(row)?.[0] || 'U' }}
                </template>
              </el-avatar>
              <div style="flex: 1; min-width: 0;">
                <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                  {{ getDisplayNickname(row) }}
                </div>
                <div style="font-size: 12px; color: #909399; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                  {{ row.openid?.substring(0, 12) }}...
                </div>
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="手机号" width="130">
          <template #default="{ row }">
            <span v-if="row.phoneNumber || row.phone" style="font-family: monospace;">
              {{ row.phoneNumber || row.phone }}
            </span>
            <span v-else style="color: #909399; font-size: 12px;">未绑定</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="balance" label="余额" align="right">
          <template #default="{ row }">
            <span style="font-weight: bold; color: #f56c6c;">{{ formatMoney(row.balance) }}</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="totalRecharge" label="累计充值" align="right">
          <template #default="{ row }">
            {{ formatMoney(row.totalRecharge) }}
          </template>
        </el-table-column>
        
        <el-table-column prop="totalConsume" label="累计消费" align="right">
          <template #default="{ row }">
            {{ formatMoney(row.totalConsume) }}
          </template>
        </el-table-column>
        
        <el-table-column prop="vipLevel" label="VIP等级" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.vipLevel > 0" type="warning">VIP{{ row.vipLevel }}</el-tag>
            <span v-else style="color: #909399;">普通用户</span>
          </template>
        </el-table-column>
        
        <el-table-column prop="status" label="状态" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'danger'">
              {{ row.status === 'active' ? '正常' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="createTime" label="注册时间">
          <template #default="{ row }">
            {{ formatDate(row.createTime) }}
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="320" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="handleViewDetail(row)">简介</el-button>
            <el-button size="small" type="info" @click="handleViewAllRecords(row)">所有记录</el-button>
            <el-button size="small" type="primary" @click="handleRecharge(row)">充值</el-button>
            <el-button size="small" type="warning" @click="handleSetVip(row)">VIP</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div style="margin-top: 20px; text-align: right;">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 充值对话框 -->
    <el-dialog v-model="rechargeDialog.visible" title="用户充值" width="500px">
      <el-form :model="rechargeDialog.form" label-width="100px">
        <el-form-item label="用户昵称">
          <el-input v-model="rechargeDialog.form.nickname" disabled />
        </el-form-item>
        <el-form-item label="当前余额">
          <el-input :value="formatMoney(rechargeDialog.form.balance)" disabled />
        </el-form-item>
        <el-form-item label="充值金额" required>
          <el-input-number
            v-model="rechargeDialog.form.amount"
            :min="0"
            :precision="2"
            :step="10"
            style="width: 100%;"
          />
        </el-form-item>
        <el-form-item label="充值说明">
          <el-input
            v-model="rechargeDialog.form.description"
            type="textarea"
            placeholder="请输入充值说明"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rechargeDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="confirmRecharge" :loading="rechargeDialog.loading">
          确认充值
        </el-button>
      </template>
    </el-dialog>

    <!-- VIP设置对话框 -->
    <el-dialog v-model="vipDialog.visible" title="设置VIP等级" width="500px">
      <el-form :model="vipDialog.form" label-width="100px">
        <el-form-item label="用户昵称">
          <el-input v-model="vipDialog.form.nickname" disabled />
        </el-form-item>
        <el-form-item label="当前等级">
          <el-input :value="'VIP' + vipDialog.form.currentVipLevel" disabled />
        </el-form-item>
        <el-form-item label="新等级" required>
          <el-select v-model="vipDialog.form.vipLevel" style="width: 100%;">
            <el-option label="普通用户" :value="0" />
            <el-option label="VIP1" :value="1" />
            <el-option label="VIP2" :value="2" />
            <el-option label="VIP3" :value="3" />
          </el-select>
        </el-form-item>
        <el-form-item label="VIP积分">
          <el-input-number
            v-model="vipDialog.form.vipPoints"
            :min="0"
            style="width: 100%;"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="vipDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="confirmSetVip" :loading="vipDialog.loading">
          确认设置
        </el-button>
      </template>
    </el-dialog>

    <!-- 用户所有记录对话框 -->
    <el-dialog 
      v-model="recordsDialog.visible" 
      :title="`用户记录：${recordsDialog.userNickname}`" 
      width="90%" 
      fullscreen
    >
      <div v-loading="recordsDialog.loading">
        <!-- 统计卡片 -->
        <el-row :gutter="20" style="margin-bottom: 20px;" v-if="recordsDialog.data">
          <el-col :span="6">
            <el-card>
              <div class="stat-item">
                <div class="stat-value">{{ recordsDialog.data.statistics.totalOrders }}</div>
                <div class="stat-label">总订单数</div>
                <div class="stat-detail">
                  套系{{ recordsDialog.data.statistics.packageOrders }} / 
                  即时{{ recordsDialog.data.statistics.instantOrders }}
                </div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card>
              <div class="stat-item">
                <div class="stat-value">{{ formatMoney(recordsDialog.data.statistics.totalRecharge) }}</div>
                <div class="stat-label">累计充值</div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card>
              <div class="stat-item">
                <div class="stat-value">{{ formatMoney(recordsDialog.data.statistics.totalConsume) }}</div>
                <div class="stat-label">累计消费</div>
              </div>
            </el-card>
          </el-col>
          <el-col :span="6">
            <el-card>
              <div class="stat-item">
                <div class="stat-value">{{ recordsDialog.data.statistics.totalCoupons }}</div>
                <div class="stat-label">优惠券</div>
                <div class="stat-detail">
                  已用{{ recordsDialog.data.statistics.usedCoupons}} / 
                  未用{{ recordsDialog.data.statistics.unusedCoupons }}
                </div>
              </div>
            </el-card>
          </el-col>
        </el-row>

        <!-- Tabs -->
        <el-tabs v-model="recordsDialog.activeTab" v-if="recordsDialog.data">
          <!-- 套系订单 -->
          <el-tab-pane label="套系订单" name="packageOrders">
            <el-table :data="recordsDialog.data.orders.package" max-height="500">
              <el-table-column prop="_id" label="订单ID" width="180" />
              <el-table-column prop="packageName" label="套系名称" />
              <el-table-column prop="finalPrice" label="金额" width="120">
                <template #default="{ row }">
                  {{ formatMoney(row.finalPrice) }}
                </template>
              </el-table-column>
              <el-table-column prop="status" label="状态" width="100" />
              <el-table-column prop="createTime" label="创建时间" width="180">
                <template #default="{ row }">
                  {{ formatDate(row.createTime) }}
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>

          <!-- 即时订单 -->
          <el-tab-pane label="即时订单" name="instantOrders">
            <el-table :data="recordsDialog.data.orders.instant" max-height="500">
              <el-table-column prop="_id" label="订单ID" width="180" />
              <el-table-column prop="description" label="描述" />
              <el-table-column prop="finalPrice" label="金额" width="120">
                <template #default="{ row }">
                  {{ formatMoney(row.finalPrice) }}
                </template>
              </el-table-column>
              <el-table-column prop="status" label="状态" width="100" />
              <el-table-column prop="createTime" label="创建时间" width="180">
                <template #default="{ row }">
                  {{ formatDate(row.createTime) }}
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>

          <!-- 充值记录 -->
          <el-tab-pane label="充值记录" name="recharge">
            <el-table :data="recordsDialog.data.rechargeRecords" max-height="500">
              <el-table-column prop="orderId" label="充值单号" width="200" />
              <el-table-column prop="amount" label="充值金额" width="120">
                <template #default="{ row }">
                  {{ formatMoney(row.amount) }}
                </template>
              </el-table-column>
              <el-table-column prop="paymentMethod" label="支付方式" width="120">
                <template #default="{ row }">
                  {{ row.paymentMethod === 'admin' ? '管理员充值' : '微信支付' }}
                </template>
              </el-table-column>
              <el-table-column prop="description" label="说明" />
              <el-table-column prop="createTime" label="充值时间" width="180">
                <template #default="{ row }">
                  {{ formatDate(row.createTime) }}
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>

          <!-- 消费记录 -->
          <el-tab-pane label="消费记录" name="consume">
            <el-table :data="recordsDialog.data.consumeRecords" max-height="500">
              <el-table-column prop="_id" label="订单ID" width="180" />
              <el-table-column prop="orderType" label="订单类型" width="120">
                <template #default="{ row }">
                  {{ row.orderType === 'instant' ? '即时生成' : '套系订单' }}
                </template>
              </el-table-column>
              <el-table-column prop="description" label="描述" />
              <el-table-column prop="amount" label="消费金额" width="120">
                <template #default="{ row }">
                  {{ formatMoney(row.amount) }}
                </template>
              </el-table-column>
              <el-table-column prop="paymentMethod" label="支付方式" width="120">
                <template #default="{ row }">
                  {{ row.paymentMethod === 'balance' ? '余额支付' : '微信支付' }}
                </template>
              </el-table-column>
              <el-table-column prop="createTime" label="时间" width="180">
                <template #default="{ row }">
                  {{ formatDate(row.createTime) }}
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>

          <!-- 优惠券 -->
          <el-tab-pane label="优惠券" name="coupons">
            <el-table :data="recordsDialog.data.coupons" max-height="500">
              <el-table-column prop="couponName" label="优惠券名称" />
              <el-table-column prop="discountValue" label="折扣" width="120">
                <template #default="{ row }">
                  {{ formatDiscountValue(row) }}
                </template>
              </el-table-column>
              <el-table-column prop="status" label="状态" width="100">
                <template #default="{ row }">
                  <el-tag v-if="row.status === 'unused'" type="success">未使用</el-tag>
                  <el-tag v-else type="info">已使用</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="receiveTime" label="领取时间" width="180">
                <template #default="{ row }">
                  {{ formatDate(row.receiveTime) }}
                </template>
              </el-table-column>
              <el-table-column prop="useTime" label="使用时间" width="180">
                <template #default="{ row }">
                  {{ row.useTime ? formatDate(row.useTime) : '-' }}
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </div>
      
      <template #footer>
        <el-button @click="recordsDialog.visible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, User } from '@element-plus/icons-vue'
import { getAllUsers, rechargeUser, updateUserVip, getUserAllRecords } from '@/api/user'
import { formatMoney, formatDate } from '@/utils/format'
import { getDisplayURL } from '@/utils/imageUrlManager'

const loading = ref(false)
const userList = ref([])
const searchForm = reactive({
  openid: '',
  nickname: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0
})

const rechargeDialog = reactive({
  visible: false,
  loading: false,
  form: {
    openid: '',
    nickname: '',
    balance: 0,
    amount: 0,
    description: '管理员充值'
  }
})

const vipDialog = reactive({
  visible: false,
  loading: false,
  form: {
    openid: '',
    nickname: '',
    currentVipLevel: 0,
    vipLevel: 0,
    vipPoints: 0
  }
})

const recordsDialog = reactive({
  visible: false,
  loading: false,
  userNickname: '',
  activeTab: 'packageOrders',
  data: null
})

// 加载用户列表
const loadUsers = async () => {
  loading.value = true
  try {
    const res = await getAllUsers(pagination.page, pagination.pageSize)
    if (res.success) {
      const users = res.data.users || []
      
      // 转换头像URL（从 cloud:// fileID 转为临时URL）
      // 如果后端已经转换了（有 displayAvatar），则使用；否则转换 customAvatar 或 avatar
      for (const user of users) {
        // 如果后端已经转换了，跳过
        if (user.displayAvatar && !user.displayAvatar.startsWith('cloud://')) {
          continue
        }
        
        // 需要转换的头像字段
        const avatarToConvert = user.displayAvatar || user.customAvatar || user.avatar
        if (avatarToConvert && avatarToConvert.startsWith('cloud://')) {
          try {
            user.displayAvatar = await getDisplayURL(avatarToConvert)
          } catch (err) {
            console.error('转换用户头像URL失败:', err)
            user.displayAvatar = avatarToConvert // 降级处理
          }
        }
      }
      
      userList.value = users
      pagination.total = res.data.total || 0
    } else {
      ElMessage.error(res.message || '加载失败')
    }
  } catch (err) {
    ElMessage.error('网络请求失败')
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  pagination.page = 1
  loadUsers()
}

// 重置
const handleReset = () => {
  searchForm.openid = ''
  searchForm.nickname = ''
  handleSearch()
}

// 刷新
const handleRefresh = () => {
  loadUsers()
}

// 查看详情
const handleViewDetail = (row) => {
  const displayNickname = getDisplayNickname(row)
  const phoneNumber = row.phoneNumber || row.phone || '未绑定'
  const hasAvatar = !!(row.customAvatar || row.avatar)
  const avatarStatus = hasAvatar ? '已设置' : '未设置（显示默认图标）'
  
  let avatarTip = ''
  if (!hasAvatar) {
    avatarTip = '<p style="color: #E6A23C; font-size: 12px; margin-top: 10px;">💡 提示：用户头像未保存到数据库。小程序端显示的是微信实时头像，后台只能显示数据库中保存的头像。</p>'
  }
  
  ElMessageBox.alert(
    `<div>
      <p><strong>OpenID:</strong> ${row.openid}</p>
      <p><strong>昵称:</strong> ${displayNickname}</p>
      <p><strong>头像状态:</strong> ${avatarStatus}</p>
      <p><strong>手机号:</strong> ${phoneNumber}</p>
      <p><strong>余额:</strong> ${formatMoney(row.balance)}</p>
      <p><strong>累计充值:</strong> ${formatMoney(row.totalRecharge)}</p>
      <p><strong>累计消费:</strong> ${formatMoney(row.totalConsume)}</p>
      <p><strong>VIP等级:</strong> VIP${row.vipLevel}</p>
      <p><strong>注册时间:</strong> ${formatDate(row.createTime)}</p>
      ${avatarTip}
    </div>`,
    '用户详情',
    {
      dangerouslyUseHTMLString: true
    }
  )
}

// 获取显示的昵称（优先显示自定义昵称）
const getDisplayNickname = (user) => {
  return user.customNickname || user.nickname || '微信用户'
}

// 格式化折扣值显示（兼容旧数据格式）
const formatDiscountValue = (row) => {
  if (row.discountType === 'percentage') {
    // 兼容处理：如果 discountValue < 0.5，说明是旧数据格式（表示优惠比例）
    // 如果 discountValue >= 0.5，说明是新数据格式（直接表示折扣比例）
    let discount;
    if (row.discountValue < 0.5) {
      discount = (1 - row.discountValue) * 10; // 旧格式转换
    } else {
      discount = row.discountValue * 10; // 新格式
    }
    return discount.toFixed(1) + '折';
  } else {
    return formatMoney(row.discountValue);
  }
}

// 获取显示的头像（优先显示自定义头像）
const getDisplayAvatar = (user) => {
  // 优先使用转换后的 displayAvatar，如果没有则使用原始头像
  // 如果原始头像是 cloud:// 格式，会在加载时转换
  const avatar = user.displayAvatar || user.customAvatar || user.avatar || ''
  
  // 如果仍然是 cloud:// 格式（转换失败的情况），返回空字符串让组件显示默认图标
  if (avatar && avatar.startsWith('cloud://')) {
    return ''
  }
  
  return avatar
}

// 充值
const handleRecharge = (row) => {
  rechargeDialog.form.openid = row.openid
  rechargeDialog.form.nickname = getDisplayNickname(row)
  rechargeDialog.form.balance = row.balance
  rechargeDialog.form.amount = 0
  rechargeDialog.form.description = '管理员充值'
  rechargeDialog.visible = true
}

// 确认充值
const confirmRecharge = async () => {
  if (rechargeDialog.form.amount <= 0) {
    ElMessage.warning('请输入充值金额')
    return
  }
  
  rechargeDialog.loading = true
  try {
    const res = await rechargeUser(
      rechargeDialog.form.openid,
      rechargeDialog.form.amount,
      rechargeDialog.form.description
    )
    
    if (res.success) {
      ElMessage.success('充值成功')
      rechargeDialog.visible = false
      loadUsers()
    } else {
      ElMessage.error(res.message || '充值失败')
    }
  } catch (err) {
    ElMessage.error('网络请求失败')
  } finally {
    rechargeDialog.loading = false
  }
}

// 设置VIP
const handleSetVip = (row) => {
  vipDialog.form.openid = row.openid
  vipDialog.form.nickname = getDisplayNickname(row)
  vipDialog.form.currentVipLevel = row.vipLevel
  vipDialog.form.vipLevel = row.vipLevel
  vipDialog.form.vipPoints = row.vipPoints || 0
  vipDialog.visible = true
}

// 确认设置VIP
const confirmSetVip = async () => {
  vipDialog.loading = true
  try {
    const res = await updateUserVip(
      vipDialog.form.openid,
      vipDialog.form.vipLevel,
      vipDialog.form.vipPoints
    )
    
    if (res.success) {
      ElMessage.success('VIP等级设置成功')
      vipDialog.visible = false
      loadUsers()
    } else {
      ElMessage.error(res.message || '设置失败')
    }
  } catch (err) {
    ElMessage.error('网络请求失败')
  } finally {
    vipDialog.loading = false
  }
}

// 查看用户所有记录
const handleViewAllRecords = async (row) => {
  recordsDialog.visible = true
  recordsDialog.loading = true
  recordsDialog.userNickname = getDisplayNickname(row)
  recordsDialog.activeTab = 'packageOrders'
  recordsDialog.data = null
  
  try {
    const res = await getUserAllRecords(row.openid)
    if (res.success) {
      recordsDialog.data = res.data
    } else {
      ElMessage.error(res.message || '加载失败')
      recordsDialog.visible = false
    }
  } catch (err) {
    ElMessage.error('网络请求失败')
    recordsDialog.visible = false
  } finally {
    recordsDialog.loading = false
  }
}

// 分页
const handleSizeChange = () => {
  pagination.page = 1
  loadUsers()
}

const handlePageChange = () => {
  loadUsers()
}

onMounted(() => {
  loadUsers()
})
</script>

<style scoped>
.search-card {
  margin-bottom: 20px;
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 4px;
}

.stat-detail {
  font-size: 12px;
  color: #C0C4CC;
}
</style>

