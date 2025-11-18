<template>
  <div class="coupons-page">
    <div class="page-header flex-between">
      <h2>优惠券管理</h2>
      <div style="display: flex; gap: 10px;">
        <el-button type="warning" @click="handleCleanup">
          清理孤立数据
        </el-button>
        <el-button type="primary" @click="handleCreate">
          <el-icon><Plus /></el-icon> 创建优惠券
        </el-button>
      </div>
    </div>

    <!-- 统计卡片 -->
    <el-row :gutter="20" style="margin-bottom: 20px;">
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ statistics.totalReceived }}</div>
            <div class="stat-label">总发放量</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ statistics.used }}</div>
            <div class="stat-label">已使用</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ statistics.unused }}</div>
            <div class="stat-label">未使用</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card">
          <div class="stat-content">
            <div class="stat-value">{{ statistics.useRate }}</div>
            <div class="stat-label">使用率</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 优惠券列表 -->
    <el-card>
      <el-table :data="couponList" v-loading="loading" stripe>
        <el-table-column prop="name" label="优惠券名称" width="200" />
        
        <el-table-column label="折扣类型" align="center">
          <template #default="{ row }">
            {{ row.discountType === 'percentage' ? '百分比折扣' : '固定金额' }}
          </template>
        </el-table-column>
        
        <el-table-column label="折扣值" align="center">
          <template #default="{ row }">
            {{ formatDiscountValue(row) }}
          </template>
        </el-table-column>
        
        <el-table-column label="使用条件" align="center">
          <template #default="{ row }">
            {{ row.minAmount > 0 ? `满${formatMoney(row.minAmount)}可用` : '无门槛' }}
          </template>
        </el-table-column>
        
        <el-table-column label="最高优惠" align="center">
          <template #default="{ row }">
            {{ row.maxDiscount > 0 ? formatMoney(row.maxDiscount) : '无上限' }}
          </template>
        </el-table-column>
        
        <el-table-column prop="status" label="状态" align="center">
          <template #default="{ row }">
            <el-tag :type="COUPON_STATUS[row.status]?.type || 'info'">
              {{ COUPON_STATUS[row.status]?.text || row.status }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="expireTime" label="过期时间">
          <template #default="{ row }">
            {{ row.expireTime ? formatDate(row.expireTime, 'YYYY-MM-DD') : '永久有效' }}
          </template>
        </el-table-column>
        
        <el-table-column label="分配方式" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.distributionType === 'code'" type="success">券码领取</el-tag>
            <el-tag v-else-if="row.distributionType === 'auto_new_user'" type="warning">新用户自动</el-tag>
            <el-tag v-else-if="row.distributionType === 'manual'" type="primary">手动分配</el-tag>
            <el-tag v-else type="info">未设置</el-tag>
          </template>
        </el-table-column>

        <el-table-column label="券码" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.couponCode" type="success">{{ row.couponCode }}</el-tag>
            <span v-else style="color: #909399;">-</span>
          </template>
        </el-table-column>

        <el-table-column label="领取情况" align="center">
          <template #default="{ row }">
            {{ row.usedCount || 0 }} / {{ row.totalLimit || '∞' }}
          </template>
        </el-table-column>

        <el-table-column prop="createTime" label="创建时间">
          <template #default="{ row }">
            {{ formatDate(row.createTime) }}
          </template>
        </el-table-column>

        <el-table-column label="操作" width="250" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="handleViewUsers(row)">
              查看用户
            </el-button>
            <el-button size="small" type="primary" @click="handleDistribute(row)">
              分配
            </el-button>
            <el-button size="small" type="danger" @click="handleDelete(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 创建优惠券对话框 -->
    <el-dialog v-model="createDialog.visible" title="创建优惠券" width="600px">
      <el-form :model="createDialog.form" label-width="100px">
        <el-form-item label="优惠券名称" required>
          <el-input v-model="createDialog.form.name" placeholder="请输入优惠券名称" />
        </el-form-item>
        
        <el-form-item label="折扣类型" required>
          <el-radio-group v-model="createDialog.form.discountType">
            <el-radio value="percentage">百分比折扣</el-radio>
            <el-radio value="fixed">固定金额</el-radio>
          </el-radio-group>
        </el-form-item>
        
        <el-form-item label="折扣值" required>
          <el-input-number
            v-model="createDialog.form.discountValue"
            :min="0"
            :max="createDialog.form.discountType === 'percentage' ? 1 : 1000"
            :precision="2"
            :step="createDialog.form.discountType === 'percentage' ? 0.1 : 1"
          />
          <span style="margin-left: 10px; color: #909399;">
            {{ createDialog.form.discountType === 'percentage' ? '(0.8=8折, 0.9=9折)' : '(元)' }}
          </span>
        </el-form-item>
        
        <el-form-item label="最低消费">
          <el-input-number v-model="createDialog.form.minAmount" :min="0" :precision="2" />
          <span style="margin-left: 10px; color: #909399;">(元，0表示无门槛)</span>
        </el-form-item>
        
        <el-form-item label="最高优惠">
          <el-input-number v-model="createDialog.form.maxDiscount" :min="0" :precision="2" />
          <span style="margin-left: 10px; color: #909399;">(元，0表示无上限)</span>
        </el-form-item>
        
        <el-form-item label="有效期">
          <el-date-picker
            v-model="createDialog.form.expireTime"
            type="datetime"
            placeholder="不填表示永久有效"
            style="width: 100%;"
            clearable
          />
          <div style="font-size: 12px; color: #909399; margin-top: 5px;">
            不填写则为永久有效
          </div>
        </el-form-item>
        
        <el-form-item label="描述">
          <el-input
            v-model="createDialog.form.description"
            type="textarea"
            placeholder="请输入优惠券描述"
          />
        </el-form-item>

        <el-divider content-position="left">分配设置</el-divider>

        <el-form-item label="分配方式" required>
          <el-radio-group v-model="createDialog.form.distributionType">
            <el-radio value="code">券码领取</el-radio>
            <el-radio value="auto_new_user">新用户自动</el-radio>
            <el-radio value="manual">手动分配</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item v-if="createDialog.form.distributionType === 'code'" label="优惠券码" required>
          <el-input v-model="createDialog.form.couponCode" placeholder="如：NEWUSER2025" style="width: 200px;" />
          <el-button @click="generateCouponCode" style="margin-left: 10px;">随机生成</el-button>
          <div style="font-size: 12px; color: #909399; margin-top: 5px;">
            用户在小程序输入此券码领取
          </div>
        </el-form-item>

        <el-form-item v-if="createDialog.form.distributionType === 'manual'" label="目标用户">
          <el-input
            v-model="createDialog.form.targetUsers"
            type="textarea"
            :rows="3"
            placeholder="输入用户openid，多个用户用逗号分隔&#10;如：oUser1,oUser2,oUser3"
          />
        </el-form-item>

        <el-form-item label="发放限制">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span style="font-size: 14px;">总发放量：</span>
            <el-input-number v-model="createDialog.form.totalLimit" :min="0" style="width: 120px;" />
            <span style="color: #909399; font-size: 12px;">(0=无限制)</span>
          </div>
          <div style="display: flex; align-items: center; gap: 10px; margin-top: 10px;">
            <span style="font-size: 14px;">每人限领：</span>
            <el-input-number v-model="createDialog.form.perUserLimit" :min="1" style="width: 120px;" />
            <span style="color: #909399; font-size: 12px;">次</span>
          </div>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="createDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="confirmCreate">确认创建</el-button>
      </template>
    </el-dialog>

    <!-- 分配优惠券对话框 -->
    <el-dialog v-model="distributeDialog.visible" title="分配优惠券" width="500px">
      <div style="margin-bottom: 15px;">
        <strong>优惠券：</strong>{{ distributeDialog.couponName }}
      </div>
      <el-form label-width="100px">
        <el-form-item label="目标用户" required>
          <el-input
            v-model="distributeDialog.targetUsers"
            type="textarea"
            :rows="5"
            placeholder="输入用户openid，多个用户用逗号或换行分隔&#10;如：&#10;oUser1&#10;oUser2&#10;oUser3"
          />
          <div style="font-size: 12px; color: #909399; margin-top: 5px;">
            支持逗号或换行分隔
          </div>
        </el-form-item>
      </el-form>
      
      <template #footer>
        <el-button @click="distributeDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="confirmDistribute">确认分配</el-button>
      </template>
    </el-dialog>

    <!-- 查看用户对话框 -->
    <el-dialog v-model="usersDialog.visible" :title="'优惠券用户列表：' + usersDialog.couponName" width="900px">
      <div v-if="usersDialog.loading" style="text-align: center; padding: 50px;">
        <text>加载中...</text>
      </div>
      <div v-else>
        <div style="margin-bottom: 15px; color: #666;">
          总发放：{{ usersDialog.users.length }} 人
        </div>
        <el-table :data="usersDialog.users" max-height="500" stripe>
          <el-table-column label="用户信息" width="250">
            <template #default="{ row }">
              <div style="display: flex; align-items: center; gap: 10px;">
                <el-avatar :size="40" :src="row.userInfo?.avatar || ''" style="flex-shrink: 0;">
                  <template v-if="!row.userInfo?.avatar">
                    <el-icon><User /></el-icon>
                  </template>
                </el-avatar>
                <div style="flex: 1; min-width: 0;">
                  <div style="font-weight: 500; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                    {{ row.userInfo?.nickname || '未知用户' }}
                  </div>
                  <div style="font-size: 12px; color: #909399; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                    {{ row.userInfo?.phone || '未绑定手机' }}
                  </div>
                </div>
              </div>
            </template>
          </el-table-column>

          <el-table-column prop="openid" label="OpenID" width="250">
            <template #default="{ row }">
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="font-family: monospace; font-size: 12px; overflow: hidden; text-overflow: ellipsis;">{{ row.openid }}</span>
                <el-button 
                  size="small" 
                  type="primary" 
                  text 
                  @click="copyToClipboard(row.openid)"
                >
                  复制
                </el-button>
              </div>
            </template>
          </el-table-column>
          
          <el-table-column label="状态" align="center" width="100">
            <template #default="{ row }">
              <el-tag v-if="row.status === 'unused'" type="success">未使用</el-tag>
              <el-tag v-else-if="row.status === 'used'" type="info">已使用</el-tag>
              <el-tag v-else type="warning">已过期</el-tag>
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

          <el-table-column label="操作" width="100" fixed="right">
            <template #default="{ row }">
              <el-button 
                size="small" 
                type="danger" 
                text
                @click="handleDeleteUserCoupon(row)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
      
      <template #footer>
        <el-button @click="usersDialog.visible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, User } from '@element-plus/icons-vue'
import { formatMoney, formatDate } from '@/utils/format'
import { COUPON_STATUS } from '@/config'
import { getAllCoupons, createCoupon, distributeCoupon, deleteCoupon, getCouponStatistics, getCouponUsers, clearOrphanedUserCoupons, deleteUserCoupon } from '@/api/coupon'

const loading = ref(false)
const couponList = ref([])

// 统计数据
const statistics = reactive({
  totalReceived: 0,
  used: 0,
  unused: 0,
  useRate: '0%'
})

// 分页配置
const pagination = reactive({
  page: 1,
  pageSize: 50,
  total: 0
})

// 搜索表单
const searchForm = reactive({
  status: ''
})

const createDialog = reactive({
  visible: false,
  form: {
    name: '',
    discountType: 'percentage',
    discountValue: 0.9,
    minAmount: 0,
    maxDiscount: 0,
    expireTime: null,
    description: '',
    distributionType: 'code',  // manual(手动分配), auto_new_user(新用户自动), code(券码)
    couponCode: '',            // 券码
    totalLimit: 0,             // 总发放量（0=无限制）
    perUserLimit: 1,           // 每用户限领次数
    targetUsers: ''            // 手动分配的用户openid列表
  }
})

// 分配优惠券对话框
const distributeDialog = reactive({
  visible: false,
  couponId: '',
  couponName: '',
  targetUsers: ''
})

// 查看用户对话框
const usersDialog = reactive({
  visible: false,
  couponId: '',
  couponName: '',
  users: [],
  loading: false
})

// 加载统计数据
const loadStatistics = async () => {
  try {
    const res = await getCouponStatistics()
    if (res.success) {
      Object.assign(statistics, res.data)
    }
  } catch (err) {
    console.error('加载统计数据失败:', err)
  }
}

// 加载优惠券列表
const loadCoupons = async () => {
  loading.value = true
  try {
    const filters = {}
    if (searchForm.status) {
      filters.status = searchForm.status
    }
    const res = await getAllCoupons(pagination.page, pagination.pageSize, filters)
    if (res.success && res.data) {
      couponList.value = res.data.coupons || []
      pagination.total = res.data.total || 0
    } else {
      ElMessage.error(res.message || '加载失败')
    }
  } catch (err) {
    console.error('加载优惠券失败:', err)
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

// 生成随机券码
const generateCouponCode = () => {
  const prefix = 'COUPON'
  const random = Math.random().toString(36).substr(2, 6).toUpperCase()
  createDialog.form.couponCode = `${prefix}${random}`
}

// 创建优惠券
const handleCreate = () => {
  createDialog.visible = true
  createDialog.form = {
    name: '',
    discountType: 'percentage',
    discountValue: 0.9,
    minAmount: 0,
    maxDiscount: 0,
    expireTime: null,
    description: '',
    distributionType: 'code',
    couponCode: '',
    totalLimit: 0,
    perUserLimit: 1,
    targetUsers: ''
  }
}

// 确认创建
const confirmCreate = async () => {
  // 表单验证
  if (!createDialog.form.name) {
    ElMessage.warning('请输入优惠券名称')
    return
  }
  // 有效期不再是必填项
  if (createDialog.form.discountValue <= 0) {
    ElMessage.warning('折扣值必须大于0')
    return
  }
  
  // 根据分配方式验证
  if (createDialog.form.distributionType === 'code' && !createDialog.form.couponCode) {
    ElMessage.warning('请输入或生成优惠券码')
    return
  }
  if (createDialog.form.distributionType === 'manual' && !createDialog.form.targetUsers) {
    ElMessage.warning('手动分配需要输入目标用户openid')
    return
  }
  
  try {
    const res = await createCoupon(createDialog.form)
    if (res.success) {
      // 根据分配方式显示不同的成功提示
      let successMsg = '优惠券创建成功'
      if (createDialog.form.distributionType === 'manual') {
        successMsg += `，已分配给 ${res.data?.distributedCount || 0} 个用户`
      } else if (createDialog.form.distributionType === 'code') {
        successMsg += `，券码：${createDialog.form.couponCode}`
      } else if (createDialog.form.distributionType === 'auto_new_user') {
        successMsg += '，新用户注册时将自动领取'
      }
      ElMessage.success(successMsg)
      createDialog.visible = false
      loadCoupons()
      loadStatistics() // 刷新统计数据
    } else {
      ElMessage.error(res.message || '创建失败')
    }
  } catch (err) {
    console.error('创建优惠券失败:', err)
    ElMessage.error('网络请求失败')
  }
}

// 分配优惠券
const handleDistribute = (row) => {
  distributeDialog.visible = true
  distributeDialog.couponId = row.couponId
  distributeDialog.couponName = row.name
  distributeDialog.targetUsers = ''
}

// 确认分配
const confirmDistribute = async () => {
  if (!distributeDialog.targetUsers) {
    ElMessage.warning('请输入目标用户openid')
    return
  }
  
  // 去除首尾空格和换行符
  const cleanedUsers = distributeDialog.targetUsers.trim()
  
  if (!cleanedUsers) {
    ElMessage.warning('请输入有效的用户openid')
    return
  }
  
  console.log('准备分配的 openid:', cleanedUsers)
  console.log('openid 长度:', cleanedUsers.length)
  
  try {
    const res = await distributeCoupon({
      couponId: distributeDialog.couponId,
      targetUsers: cleanedUsers
    })
    if (res.success) {
      const count = res.data?.count || 0
      if (count > 0) {
        ElMessage.success(`成功分配给 ${count} 个用户`)
      } else {
        ElMessage.warning('未分配给任何用户，请检查用户openid是否正确，或用户是否已领取')
      }
      distributeDialog.visible = false
      loadCoupons()
      loadStatistics() // 刷新统计数据
    } else {
      ElMessage.error(res.message || '分配失败')
    }
  } catch (err) {
    console.error('分配优惠券失败:', err)
    ElMessage.error('网络请求失败')
  }
}

// 查看用户列表
const handleViewUsers = async (row) => {
  usersDialog.visible = true
  usersDialog.couponId = row.couponId
  usersDialog.couponName = row.name
  usersDialog.users = []
  usersDialog.loading = true
  
  try {
    const res = await getCouponUsers(row.couponId)
    if (res.success) {
      const users = res.data || []
      
      // 调试：检查每条记录的 openid
      console.log('=== 优惠券用户记录调试 ===')
      console.log(`优惠券: ${row.name} (${row.couponId})`)
      console.log(`总记录数: ${users.length}`)
      users.forEach((user, index) => {
        console.log(`记录 ${index + 1}:`, {
          _id: user._id,
          openid: user.openid,
          openidLength: user.openid?.length,
          openidType: typeof user.openid,
          couponId: user.couponId,
          status: user.status,
          receiveTime: user.receiveTime
        })
        
        // 检查 openid 是否有问题
        if (!user.openid) {
          console.warn(`⚠️ 记录 ${index + 1} 的 openid 为空！`)
        } else if (user.openid.trim() === '') {
          console.warn(`⚠️ 记录 ${index + 1} 的 openid 是空字符串！`)
        }
      })
      
      usersDialog.users = users
    } else {
      ElMessage.error(res.message || '加载失败')
    }
  } catch (err) {
    console.error('加载用户列表失败:', err)
    ElMessage.error('网络请求失败')
  } finally {
    usersDialog.loading = false
  }
}

// 删除优惠券
const handleDelete = (row) => {
  ElMessageBox.confirm(
    `确定要删除优惠券"${row.name}"吗？此操作不可恢复！将同时删除用户已领取的该优惠券。`,
    '确认删除',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      const res = await deleteCoupon(row._id)
      if (res.success) {
        const removedCount = res.data?.removedUserCoupons || 0
        ElMessage.success(`删除成功，同时删除了 ${removedCount} 条用户领取记录`)
        loadCoupons()
        loadStatistics() // 刷新统计
      } else {
        ElMessage.error(res.message || '删除失败')
      }
    } catch (err) {
      console.error('删除优惠券失败:', err)
      ElMessage.error('网络请求失败')
    }
  }).catch(() => {
    // 取消删除
  })
}

// 清理孤立数据
const handleCleanup = () => {
  ElMessageBox.confirm(
    '此操作将清理孤立的用户优惠券记录（优惠券模板已被删除，但用户记录还在的情况），确定继续吗？',
    '清理数据',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      const res = await clearOrphanedUserCoupons()
      if (res.success) {
        const removed = res.data?.removed || 0
        if (removed > 0) {
          ElMessage.success(`清理成功，删除了 ${removed} 条孤立记录`)
        } else {
          ElMessage.info('没有需要清理的数据')
        }
        loadStatistics() // 刷新统计
      } else {
        ElMessage.error(res.message || '清理失败')
      }
    } catch (err) {
      console.error('清理数据失败:', err)
      ElMessage.error('网络请求失败')
    }
  }).catch(() => {
    // 取消清理
  })
}

// 删除单张用户优惠券
const handleDeleteUserCoupon = (row) => {
  const userName = row.userInfo?.nickname || '该用户'
  ElMessageBox.confirm(
    `确定要删除 ${userName} 的这张优惠券吗？删除后将无法恢复！`,
    '确认删除',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      const res = await deleteUserCoupon(row._id)
      if (res.success) {
        ElMessage.success('删除成功')
        // 重新加载当前优惠券的用户列表
        await handleViewUsers({ couponId: usersDialog.couponId, name: usersDialog.couponName })
        // 刷新统计数据
        loadStatistics()
      } else {
        ElMessage.error(res.message || '删除失败')
      }
    } catch (err) {
      console.error('删除用户优惠券失败:', err)
      ElMessage.error('网络请求失败')
    }
  }).catch(() => {
    // 取消删除
  })
}

// 复制到剪贴板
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

const copyToClipboard = (text) => {
  navigator.clipboard.writeText(text).then(() => {
    ElMessage.success('已复制到剪贴板')
  }).catch(() => {
    // 降级方案
    const textarea = document.createElement('textarea')
    textarea.value = text
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
    ElMessage.success('已复制到剪贴板')
  })
}

onMounted(() => {
  loadStatistics() // 加载统计数据
  loadCoupons()
})
</script>

<style scoped>
.stat-card {
  padding: 20px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.stat-content {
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
}
</style>

