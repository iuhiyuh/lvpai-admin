<template>
  <div class="orders-page">
    <div class="page-header flex-between">
      <h2>订单管理</h2>
      <el-button type="primary" @click="handleRefresh">
        <el-icon><Refresh /></el-icon> 刷新
      </el-button>
    </div>

    <!-- 筛选栏 -->
    <el-card class="search-card">
      <el-form :inline="true">
        <el-form-item label="订单ID">
          <el-input 
            v-model="searchOrderId" 
            placeholder="输入订单ID" 
            clearable 
            style="width: 200px;"
          />
        </el-form-item>
        <el-form-item label="用户OpenID">
          <el-input 
            v-model="searchOpenid" 
            placeholder="输入用户OpenID" 
            clearable 
            style="width: 200px;"
          />
        </el-form-item>
        <el-form-item label="订单类型">
          <el-select v-model="selectedOrderType" placeholder="全部类型" clearable style="width: 130px;">
            <el-option label="套系订单" value="package" />
            <el-option label="即时生成" value="instant" />
          </el-select>
        </el-form-item>
        <el-form-item label="订单状态">
          <el-select v-model="selectedStatus" placeholder="全部状态" clearable style="width: 120px;">
            <el-option label="待处理" value="pending" />
            <el-option label="制作中" value="processing" />
            <el-option label="已完成" value="completed" />
          </el-select>
        </el-form-item>
        <el-form-item label="支付状态">
          <el-select v-model="selectedPaymentStatus" placeholder="全部状态" clearable style="width: 120px;">
            <el-option label="未支付" value="unpaid" />
            <el-option label="已支付" value="paid" />
            <el-option label="退款中" value="refunding" />
            <el-option label="已退款" value="refunded" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 订单列表 -->
    <el-card style="margin-top: 20px;">
      <el-table :data="orderList" v-loading="loading" stripe>
        <el-table-column prop="_id" label="订单ID" width="180" />
        
        <el-table-column label="用户信息" width="180">
          <template #default="{ row }">
            <div style="display: flex; flex-direction: column; gap: 4px;">
              <div style="font-size: 12px; color: #606266;">
                {{ row._openid?.substring(0, 12) }}...
              </div>
              <el-button 
                size="small" 
                text 
                type="primary"
                @click="copyAndSearch(row._openid)"
                style="padding: 0; height: auto;"
              >
                复制并筛选
              </el-button>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="订单类型" width="120" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.orderType === 'instant'" type="warning">即时生成</el-tag>
            <el-tag v-else type="primary">套系订单</el-tag>
          </template>
        </el-table-column>
        
        <el-table-column label="套系信息" width="220">
          <template #default="{ row }">
            <div style="display: flex; align-items: center; gap: 10px;">
              <el-image
                v-if="row.packageImage"
                :src="row.displayPackageImage || row.packageImage"
                style="width: 50px; height: 60px; border-radius: 4px;"
                fit="cover"
                :error-icon="true"
                :preview-src-list="[row.displayPackageImage || row.packageImage]"
                @error="() => handlePackageImageError(row)"
              >
                <template #error>
                  <div style="width: 50px; height: 60px; display: flex; align-items: center; justify-content: center; background-color: #f5f5f5; border-radius: 4px; font-size: 20px;">
                    📷
                  </div>
                </template>
              </el-image>
              <div v-else style="width: 50px; height: 60px; display: flex; align-items: center; justify-content: center; background-color: #f5f5f5; border-radius: 4px; font-size: 20px;">
                📷
              </div>
              <div style="flex: 1; min-width: 0;">
                <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500;">
                  {{ row.packageName || (row.orderType === 'instant' ? '即时生成' : '套系订单') }}
                </div>
                <div v-if="row.packageId && row.orderType !== 'instant'" style="font-size: 12px; color: #909399; overflow: hidden; text-overflow: ellipsis;">
                  ID: {{ row.packageId }}
                </div>
                <div v-else-if="row.orderType === 'instant'" style="font-size: 12px; color: #909399;">
                  即时生成订单
                </div>
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="价格" align="right">
          <template #default="{ row }">
            <div>
              <div v-if="row.discountAmount > 0" style="text-decoration: line-through; color: #909399; font-size: 12px;">
                {{ formatMoney(row.price) }}
              </div>
              <div style="font-weight: bold; color: #f56c6c;">
                {{ formatMoney(row.finalPrice) }}
              </div>
            </div>
          </template>
        </el-table-column>
        
        <el-table-column label="订单状态" align="center">
          <template #default="{ row }">
            <el-tag :type="ORDER_STATUS[row.status]?.type || 'info'">
              {{ ORDER_STATUS[row.status]?.text || row.status }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column label="支付状态" align="center">
          <template #default="{ row }">
            <el-tag :type="PAYMENT_STATUS[row.paymentStatus]?.type || 'info'">
              {{ PAYMENT_STATUS[row.paymentStatus]?.text || row.paymentStatus }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column label="退款状态" align="center" width="120">
          <template #default="{ row }">
            <el-tag 
              v-if="row.refundStatus && row.refundStatus !== 'none' && row.refundStatus !== ''"
              :type="REFUND_STATUS[row.refundStatus]?.type || 'info'"
              size="small"
            >
              {{ REFUND_STATUS[row.refundStatus]?.text || row.refundStatus }}
            </el-tag>
            <span v-else style="color: #909399; font-size: 12px;">-</span>
            <div v-if="row.refundAmount > 0" style="margin-top: 4px; font-size: 12px; color: #f56c6c;">
              已退¥{{ formatMoney(row.refundAmount) }}
            </div>
          </template>
        </el-table-column>
        
        <el-table-column prop="paymentMethod" label="支付方式" align="center">
          <template #default="{ row }">
            {{ row.paymentMethod === 'wechat' ? '微信支付' : '余额支付' }}
          </template>
        </el-table-column>
        
        <el-table-column prop="createTime" label="创建时间">
          <template #default="{ row }">
            {{ formatDate(row.createTime) }}
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="handleViewDetail(row)">详情</el-button>
            <el-dropdown trigger="click" @command="(cmd) => handleCommand(cmd, row)">
              <el-button size="small" type="primary">
                更多<el-icon class="el-icon--right"><arrow-down /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="processing" v-if="row.status === 'pending'">
                    标记为制作中
                  </el-dropdown-item>
                  <el-dropdown-item command="completed" v-if="row.status === 'processing'">
                    标记为已完成
                  </el-dropdown-item>
                  <el-dropdown-item command="refund" v-if="row.paymentStatus === 'paid'" divided>
                    申请退款
                  </el-dropdown-item>
                  <el-dropdown-item command="delete" divided style="color: #f56c6c;">
                    <span style="color: #f56c6c;">⚠️ 永久删除</span>
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 订单详情对话框 -->
    <el-dialog v-model="detailDialog.visible" title="订单详情" width="700px">
      <el-descriptions :column="2" border v-if="detailDialog.data">
        <el-descriptions-item label="订单ID">{{ detailDialog.data._id }}</el-descriptions-item>
        <el-descriptions-item label="套系名称">{{ detailDialog.data.packageName }}</el-descriptions-item>
        <el-descriptions-item label="原价">{{ formatMoney(detailDialog.data.price) }}</el-descriptions-item>
        <el-descriptions-item label="折扣金额">{{ formatMoney(detailDialog.data.discountAmount) }}</el-descriptions-item>
        <el-descriptions-item label="实付金额">
          <span style="font-weight: bold; color: #f56c6c;">{{ formatMoney(detailDialog.data.finalPrice) }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="支付方式">
          {{ detailDialog.data.paymentMethod === 'wechat' ? '微信支付' : '余额支付' }}
        </el-descriptions-item>
        <el-descriptions-item label="订单状态">
          <el-tag :type="ORDER_STATUS[detailDialog.data.status]?.type">
            {{ ORDER_STATUS[detailDialog.data.status]?.text }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="支付状态">
          <el-tag :type="PAYMENT_STATUS[detailDialog.data.paymentStatus]?.type">
            {{ PAYMENT_STATUS[detailDialog.data.paymentStatus]?.text }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="退款状态" v-if="detailDialog.data.refundStatus && detailDialog.data.refundStatus !== 'none' && detailDialog.data.refundStatus !== ''">
          <el-tag :type="REFUND_STATUS[detailDialog.data.refundStatus]?.type || 'info'">
            {{ REFUND_STATUS[detailDialog.data.refundStatus]?.text || detailDialog.data.refundStatus }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="退款金额" v-if="detailDialog.data.refundAmount > 0">
          <span style="font-weight: bold; color: #f56c6c;">{{ formatMoney(detailDialog.data.refundAmount) }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="退款时间" v-if="detailDialog.data.refundTime" :span="2">
          {{ formatDate(detailDialog.data.refundTime) }}
        </el-descriptions-item>
        <el-descriptions-item label="退款原因" v-if="detailDialog.data.refundReason" :span="2">
          {{ detailDialog.data.refundReason }}
        </el-descriptions-item>
        <el-descriptions-item label="创建时间" :span="2">
          {{ formatDate(detailDialog.data.createTime) }}
        </el-descriptions-item>
        <el-descriptions-item label="用户上传照片" :span="2">
          <div style="display: flex; gap: 16px; flex-wrap: wrap;">
            <!-- 正面照 -->
            <div v-if="detailDialog.data.userPhotos?.front" style="position: relative;">
              <div style="font-size: 12px; color: #909399; margin-bottom: 4px;">正面照</div>
              <el-image
                :src="detailDialog.data.displayPhotos?.front || detailDialog.data.userPhotos.front"
                style="width: 100px; height: 120px; border-radius: 4px;"
                fit="cover"
                :error-icon="true"
                :preview-src-list="[detailDialog.data.displayPhotos?.front || detailDialog.data.userPhotos.front]"
              >
                <template #error>
                  <div style="width: 100px; height: 120px; display: flex; flex-direction: column; align-items: center; justify-content: center; background-color: #f5f5f5; border-radius: 4px; color: #909399;">
                    <div style="font-size: 24px; margin-bottom: 4px;">📷</div>
                    <div style="font-size: 12px;">加载失败</div>
                  </div>
                </template>
              </el-image>
            </div>
            <!-- 侧面照 -->
            <div v-if="detailDialog.data.userPhotos?.side" style="position: relative;">
              <div style="font-size: 12px; color: #909399; margin-bottom: 4px;">侧面照</div>
              <el-image
                :src="detailDialog.data.displayPhotos?.side || detailDialog.data.userPhotos.side"
                style="width: 100px; height: 120px; border-radius: 4px;"
                fit="cover"
                :error-icon="true"
                :preview-src-list="[detailDialog.data.displayPhotos?.side || detailDialog.data.userPhotos.side]"
              >
                <template #error>
                  <div style="width: 100px; height: 120px; display: flex; flex-direction: column; align-items: center; justify-content: center; background-color: #f5f5f5; border-radius: 4px; color: #909399;">
                    <div style="font-size: 24px; margin-bottom: 4px;">📷</div>
                    <div style="font-size: 12px;">加载失败</div>
                  </div>
                </template>
              </el-image>
            </div>
            <!-- 无照片提示 -->
            <div v-if="!detailDialog.data.userPhotos?.front && !detailDialog.data.userPhotos?.side" style="color: #909399; font-size: 14px;">
              暂无上传照片
            </div>
          </div>
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getOrders, updateOrderStatus, markAsCompleted, refundOrder, permanentlyDeleteOrder } from '@/api/order'
import { formatMoney, formatDate } from '@/utils/format'
import { getDisplayURL } from '@/utils/imageUrlManager'
import { ORDER_STATUS, PAYMENT_STATUS, REFUND_STATUS } from '@/config'

const loading = ref(false)
const orderList = ref([])
const searchOrderId = ref('')
const searchOpenid = ref('')
const selectedOrderType = ref('')
const selectedStatus = ref('')
const selectedPaymentStatus = ref('')

const detailDialog = reactive({
  visible: false,
  data: null
})

// 加载订单列表
const loadOrders = async () => {
  loading.value = true
  try {
    const filters = {}
    
    // 订单ID筛选
    if (searchOrderId.value) {
      filters.orderId = searchOrderId.value.trim()
    }
    
    // 用户OpenID筛选
    if (searchOpenid.value) {
      filters.openid = searchOpenid.value.trim()
    }
    
    // 订单类型筛选
    if (selectedOrderType.value) {
      filters.orderType = selectedOrderType.value
    }
    
    // 订单状态筛选
    if (selectedStatus.value) {
      filters.status = selectedStatus.value
    }
    
    // 支付状态筛选
    if (selectedPaymentStatus.value) {
      filters.paymentStatus = selectedPaymentStatus.value
    }
    
    const res = await getOrders(filters)
    if (res.success) {
      const orders = res.data || []
      
      // 转换套系图片URL（从 cloud:// fileID 转为临时URL）
      // 虽然后端可能已经转换了，但为了保险起见，前端也转换一次
      for (const order of orders) {
        if (order.packageImage && order.packageImage.startsWith('cloud://')) {
          try {
            order.displayPackageImage = await getDisplayURL(order.packageImage)
          } catch (err) {
            console.error('转换套系图片URL失败:', err)
            order.displayPackageImage = order.packageImage // 降级处理
          }
        } else if (order.packageImage) {
          // 如果已经是URL格式，直接使用
          order.displayPackageImage = order.packageImage
        }
      }
      
      orderList.value = orders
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
  loadOrders()
}

// 重置
const handleReset = () => {
  searchOrderId.value = ''
  searchOpenid.value = ''
  selectedOrderType.value = ''
  selectedStatus.value = ''
  selectedPaymentStatus.value = ''
  loadOrders()
}

// 刷新
const handleRefresh = () => {
  loadOrders()
}

// 复制并筛选
const copyAndSearch = (openid) => {
  // 复制到剪贴板
  navigator.clipboard.writeText(openid).then(() => {
    ElMessage.success('OpenID已复制')
  }).catch(() => {
    // 降级方案
    const textarea = document.createElement('textarea')
    textarea.value = openid
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
    ElMessage.success('OpenID已复制')
  })
  
  // 设置搜索条件并查询
  searchOpenid.value = openid
  loadOrders()
}

// 查看详情
const handleViewDetail = (row) => {
  // 深拷贝订单数据
  const orderData = { ...row }
  
  // 🆕 如果云函数已经转换了URL，使用转换后的URL；否则使用原始URL
  if (orderData.userPhotos) {
    const displayPhotos = {}
    
    // 优先使用云函数转换后的URL（_frontURL 和 _sideURL）
    if (orderData.userPhotos._frontURL) {
      displayPhotos.front = orderData.userPhotos._frontURL
    } else if (orderData.userPhotos.front) {
      displayPhotos.front = orderData.userPhotos.front
    }
    
    if (orderData.userPhotos._sideURL) {
      displayPhotos.side = orderData.userPhotos._sideURL
    } else if (orderData.userPhotos.side) {
      displayPhotos.side = orderData.userPhotos.side
    }
    
    // 保存转换后的URL到订单数据
    if (Object.keys(displayPhotos).length > 0) {
      orderData.displayPhotos = displayPhotos
    }
  }
  
  detailDialog.data = orderData
  detailDialog.visible = true
}

// 处理命令
const handleCommand = async (command, row) => {
  if (command === 'processing') {
    await updateStatus(row._id, 'processing', '制作中')
  } else if (command === 'completed') {
    await markComplete(row._id)
  } else if (command === 'refund') {
    await handleRefund(row)
  } else if (command === 'delete') {
    await handleDelete(row)
  }
}

// 更新状态
const updateStatus = async (orderId, status, statusText) => {
  try {
    const res = await updateOrderStatus(orderId, status)
    if (res.success) {
      ElMessage.success(`订单已标记为${statusText}`)
      loadOrders()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (err) {
    ElMessage.error('网络请求失败')
  }
}

// 标记完成
const markComplete = async (orderId) => {
  try {
    const res = await markAsCompleted(orderId)
    if (res.success) {
      ElMessage.success('订单已完成')
      loadOrders()
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (err) {
    ElMessage.error('网络请求失败')
  }
}

// 退款
const handleRefund = (row) => {
  ElMessageBox.confirm(
    `确定要为订单 ${row._id} 退款吗？退款金额：${formatMoney(row.finalPrice)}`,
    '确认退款',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      const res = await refundOrder(row._id, '管理员操作退款')
      if (res.success) {
        ElMessage.success(res.data?.message || '退款成功')
        loadOrders()
      } else {
        ElMessage.error(res.message || '退款失败')
      }
    } catch (err) {
      console.error('退款失败:', err)
      ElMessage.error('退款失败')
    }
  }).catch(() => {
    // 取消退款
  })
}

// 永久删除订单（3次确认）
const handleDelete = async (row) => {
  const orderId = row._id
  const orderInfo = `${row.packageName || '订单'} (${orderId.substring(0, 8)}...)`
  
  // 第一次确认
  try {
    await ElMessageBox.confirm(
      `⚠️ 警告：您即将永久删除订单\n\n订单信息：${orderInfo}\n\n此操作不可恢复！所有订单数据将被永久删除。\n\n这是第 1 次确认，还需要 2 次确认。`,
      '⚠️ 第一次确认 - 永久删除订单',
      {
        confirmButtonText: '我理解，继续',
        cancelButtonText: '取消',
        type: 'error',
        dangerouslyUseHTMLString: false
      }
    )
  } catch {
    // 用户取消
    return
  }

  // 第二次确认
  try {
    await ElMessageBox.confirm(
      `⚠️ 警告：您即将永久删除订单\n\n订单ID：${orderId}\n订单信息：${orderInfo}\n\n此操作不可恢复！所有订单数据将被永久删除。\n\n这是第 2 次确认，还需要 1 次确认。`,
      '⚠️ 第二次确认 - 永久删除订单',
      {
        confirmButtonText: '我理解，继续',
        cancelButtonText: '取消',
        type: 'error',
        dangerouslyUseHTMLString: false
      }
    )
  } catch {
    // 用户取消
    return
  }

  // 第三次确认（最终确认）
  try {
    await ElMessageBox.confirm(
      `⚠️ 最终确认：您即将永久删除订单\n\n订单ID：${orderId}\n订单信息：${orderInfo}\n\n⚠️ 此操作不可恢复！所有订单数据将被永久删除。\n\n这是最后一次确认，点击确定后将立即删除。`,
      '⚠️ 最终确认 - 永久删除订单',
      {
        confirmButtonText: '确认永久删除',
        cancelButtonText: '取消',
        type: 'error',
        dangerouslyUseHTMLString: false,
        confirmButtonClass: 'el-button--danger'
      }
    )
  } catch {
    // 用户取消
    ElMessage.info('已取消删除操作')
    return
  }

  // 执行删除
  try {
    const res = await permanentlyDeleteOrder(orderId)
    if (res.success) {
      ElMessage.success('订单已永久删除')
      loadOrders()
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch (err) {
    console.error('删除订单失败:', err)
    ElMessage.error('删除失败')
  }
}

// 处理套系图片加载错误（URL过期时重新获取）
const handlePackageImageError = async (row) => {
  if (!row.packageImage) return
  
  // 如果是 cloud:// fileID，重新获取临时URL
  if (row.packageImage.startsWith('cloud://')) {
    try {
      console.log('🔄 套系图片URL可能已过期，重新获取临时URL')
      // 重新获取URL（getDisplayURL 会自动检查缓存是否过期）
      row.displayPackageImage = await getDisplayURL(row.packageImage)
      console.log('✅ 临时URL重新获取成功')
    } catch (err) {
      console.error('重新获取图片URL失败:', err)
    }
  }
}

onMounted(() => {
  loadOrders()
})
</script>

<style scoped>
.search-card {
  margin-bottom: 20px;
}
</style>

