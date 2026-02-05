<template>
  <div class="dashboard">
    <div class="page-header">
      <h2>数据概览</h2>
    </div>

    <!-- 统计卡片 -->
    <el-row :gutter="16" class="stat-row">
      <el-col :span="4">
        <div class="stat-card-mini">
          <div class="stat-icon-mini" style="background: #ecf5ff;">
            <el-icon :size="24" color="#409eff"><User /></el-icon>
          </div>
          <div class="stat-content-mini">
            <div class="stat-value-mini">{{ stats.totalUsers }}</div>
            <div class="stat-label-mini">总用户数</div>
          </div>
        </div>
      </el-col>
      
      <el-col :span="4">
        <div class="stat-card-mini">
          <div class="stat-icon-mini" style="background: #e1f3d8;">
            <el-icon :size="24" color="#67c23a"><UserFilled /></el-icon>
          </div>
          <div class="stat-content-mini">
            <div class="stat-value-mini">{{ stats.todayNewUsers }}</div>
            <div class="stat-label-mini">今日新增</div>
          </div>
        </div>
      </el-col>
      
      <el-col :span="4">
        <div class="stat-card-mini">
          <div class="stat-icon-mini" style="background: #f0f9ff;">
            <el-icon :size="24" color="#67c23a"><Document /></el-icon>
          </div>
          <div class="stat-content-mini">
            <div class="stat-value-mini">{{ stats.totalOrders }}</div>
            <div class="stat-label-mini">总订单数</div>
          </div>
        </div>
      </el-col>
      
      <el-col :span="4">
        <div class="stat-card-mini">
          <div class="stat-icon-mini" style="background: #fff7e6;">
            <el-icon :size="24" color="#e6a23c"><DocumentCopy /></el-icon>
          </div>
          <div class="stat-content-mini">
            <div class="stat-value-mini">{{ stats.todayOrders }}</div>
            <div class="stat-label-mini">今日订单</div>
          </div>
        </div>
      </el-col>
      
      <el-col :span="4">
        <div class="stat-card-mini">
          <div class="stat-icon-mini" style="background: #fef0f0;">
            <el-icon :size="24" color="#f56c6c"><Coin /></el-icon>
          </div>
          <div class="stat-content-mini">
            <div class="stat-value-mini">{{ formatMoney(stats.totalRevenue) }}</div>
            <div class="stat-label-mini">总收入</div>
          </div>
        </div>
      </el-col>
      
      <el-col :span="4">
        <div class="stat-card-mini">
          <div class="stat-icon-mini" style="background: #fdf6ec;">
            <el-icon :size="24" color="#e6a23c"><Picture /></el-icon>
          </div>
          <div class="stat-content-mini">
            <div class="stat-value-mini">{{ stats.totalPackages }}</div>
            <div class="stat-label-mini">套系总数</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 图表区域 -->
    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>订单趋势</span>
              <el-radio-group v-model="orderPeriod" size="small" @change="updateOrderChart">
                <el-radio-button value="week">周</el-radio-button>
                <el-radio-button value="month">月</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <div ref="orderChartRef" style="height: 300px;"></div>
        </el-card>
      </el-col>
      
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>收入趋势</span>
              <el-radio-group v-model="revenuePeriod" size="small" @change="updateRevenueChart">
                <el-radio-button value="week">周</el-radio-button>
                <el-radio-button value="month">月</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <div ref="revenueChartRef" style="height: 300px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 更多图表 -->
    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="8">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>套系使用排行</span>
            </div>
          </template>
          <div ref="packageRankRef" style="height: 300px;"></div>
        </el-card>
      </el-col>
      
      <el-col :span="8">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>支付方式分布</span>
            </div>
          </template>
          <div ref="paymentMethodRef" style="height: 300px;"></div>
        </el-card>
      </el-col>
      
      <el-col :span="8">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>场景热度</span>
            </div>
          </template>
          <div ref="scenicHeatRef" style="height: 300px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 最近订单 -->
    <el-card style="margin-top: 20px;">
      <template #header>
        <div class="card-header flex-between">
          <span>最近订单</span>
          <el-button text @click="$router.push('/orders')">查看全部</el-button>
        </div>
      </template>
      
      <el-table :data="recentOrders" stripe>
        <el-table-column label="订单号" width="180">
          <template #default="{ row }">
            <el-button 
              text 
              type="primary" 
              @click="handleViewOrder(row._id)"
              style="padding: 0;"
            >
              {{ row._id?.substring(0, 16) }}...
            </el-button>
          </template>
        </el-table-column>
        
        <el-table-column label="用户" width="200">
          <template #default="{ row }">
            <div 
              v-if="row.userInfo"
              style="display: flex; align-items: center; gap: 8px; cursor: pointer;"
              @click="handleViewUser(row._openid)"
            >
              <el-avatar :size="32" :src="row.userInfo.avatar">
                <el-icon><User /></el-icon>
              </el-avatar>
              <div style="flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                {{ row.userInfo.nickname }}
              </div>
            </div>
            <span v-else style="color: #909399; font-size: 12px;">
              {{ row._openid?.substring(0, 10) }}...
            </span>
          </template>
        </el-table-column>
        
        <el-table-column label="类型" width="110" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.orderType === 'instant'" type="warning" size="small">即时生成</el-tag>
            <el-tag v-else type="primary" size="small">套系订单</el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="packageName" label="套系名称" min-width="150" />
        
        <el-table-column prop="price" label="金额" width="100" align="right">
          <template #default="{ row }">
            {{ formatMoney(row.finalPrice) }}
          </template>
        </el-table-column>
        
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="ORDER_STATUS[row.status]?.type || 'info'" size="small">
              {{ ORDER_STATUS[row.status]?.text || row.status }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="createTime" label="创建时间" width="160">
          <template #default="{ row }">
            {{ formatDate(row.createTime) }}
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 去逛逛点击统计 -->
    <el-card style="margin-top: 20px;">
      <template #header>
        <div class="card-header flex-between">
          <span>去逛逛点击统计</span>
          <span style="font-size: 12px; color: #909399;">总点击：{{ shopLinkStats.total }}</span>
        </div>
      </template>

      <el-row :gutter="16">
        <el-col :span="8">
          <h4 style="margin: 0 0 8px;">按来源</h4>
          <el-table :data="shopLinkSourceList" size="small" border>
            <el-table-column prop="source" label="来源" />
            <el-table-column prop="count" label="点击数" width="80" />
          </el-table>
        </el-col>

        <el-col :span="8">
          <h4 style="margin: 0 0 8px;">按服饰 ID</h4>
          <el-table :data="shopLinkClothingList" size="small" border>
            <el-table-column prop="id" label="clothingId" />
            <el-table-column prop="count" label="点击数" width="80" />
          </el-table>
        </el-col>

        <el-col :span="8">
          <h4 style="margin: 0 0 8px;">按套系 ID</h4>
          <el-table :data="shopLinkPackageList" size="small" border>
            <el-table-column prop="id" label="packageId" />
            <el-table-column prop="count" label="点击数" width="80" />
          </el-table>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, computed } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { formatMoney, formatDate } from '@/utils/format'
import { ORDER_STATUS } from '@/config'
import { User, UserFilled, Document, DocumentCopy, Coin, Picture } from '@element-plus/icons-vue'
import { 
  getDashboardStats, 
  getOrderTrend, 
  getRevenueTrend,
  getPackageRank,
  getScenicHeat,
  getPaymentMethodDistribution,
  getRecentOrders,
  getShopLinkClickStats
} from '@/api/statistics'
import { ElMessage } from 'element-plus'

const router = useRouter()

const stats = ref({
  totalUsers: 0,
  todayNewUsers: 0,
  totalOrders: 0,
  todayOrders: 0,
  totalRevenue: 0,
  totalPackages: 0
})

const recentOrders = ref([])
const orderChartRef = ref(null)
const revenueChartRef = ref(null)
const packageRankRef = ref(null)
const paymentMethodRef = ref(null)
const scenicHeatRef = ref(null)

// 去逛逛点击统计
const shopLinkStats = ref({
  total: 0,
  bySource: {},
  byClothingId: {},
  byPackageId: {}
})

const shopLinkSourceList = computed(() =>
  Object.entries(shopLinkStats.value.bySource || {}).map(([source, count]) => ({ source, count }))
)

const shopLinkClothingList = computed(() =>
  Object.entries(shopLinkStats.value.byClothingId || {}).map(([id, count]) => ({ id, count }))
)

const shopLinkPackageList = computed(() =>
  Object.entries(shopLinkStats.value.byPackageId || {}).map(([id, count]) => ({ id, count }))
)

const orderPeriod = ref('week')
const revenuePeriod = ref('week')

let orderChart = null
let revenueChart = null
let packageRankChart = null
let paymentMethodChart = null
let scenicHeatChart = null
let observers = [] // 存储IntersectionObserver实例

// 性能优化：图表懒加载初始化
const initChartLazy = (chartRef, initFunc) => {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          // 元素进入视口，初始化图表
          initFunc()
          observer.unobserve(entry.target) // 初始化后停止观察
        }
      })
    },
    {
      rootMargin: '50px', // 提前50px开始加载
      threshold: 0.1
    }
  )
  
  if (chartRef.value) {
    observer.observe(chartRef.value)
    observers.push(observer)
  }
}

// 初始化图表（性能优化：按需加载）
const initCharts = async () => {
  await nextTick()
  
  // 优先加载主要图表（订单和收入趋势）
  if (orderChartRef.value) {
  orderChart = echarts.init(orderChartRef.value)
    updateOrderChart()
  }

  if (revenueChartRef.value) {
  revenueChart = echarts.init(revenueChartRef.value)
    updateRevenueChart()
  }

  // 延迟加载次要图表，使用懒加载
  initChartLazy(packageRankRef, () => {
    if (!packageRankChart && packageRankRef.value) {
  packageRankChart = echarts.init(packageRankRef.value)
      loadPackageRank()
    }
  })

  initChartLazy(paymentMethodRef, () => {
    if (!paymentMethodChart && paymentMethodRef.value) {
  paymentMethodChart = echarts.init(paymentMethodRef.value)
      loadPaymentMethodDistribution()
    }
  })

  initChartLazy(scenicHeatRef, () => {
    if (!scenicHeatChart && scenicHeatRef.value) {
  scenicHeatChart = echarts.init(scenicHeatRef.value)
      loadScenicHeat()
    }
  })
}

// 加载套系使用排行
const loadPackageRank = async () => {
  try {
    const res = await getPackageRank()
    if (res.success && res.data) {
  packageRankChart.setOption({
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow'
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'value'
    },
    yAxis: {
      type: 'category',
          data: res.data.names
    },
    series: [{
      name: '使用次数',
      type: 'bar',
          data: res.data.counts,
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
          { offset: 0, color: '#83bff6' },
          { offset: 1, color: '#188df0' }
        ])
      },
      barWidth: 20
    }]
  })
    }
  } catch (err) {
    console.error('加载套系排行失败:', err)
  }
}

// 加载支付方式分布
const loadPaymentMethodDistribution = async () => {
  try {
    const res = await getPaymentMethodDistribution()
    if (res.success && res.data) {
      const data = res.data.map((item, index) => ({
        ...item,
        itemStyle: { color: index === 0 ? '#67c23a' : '#409eff' }
      }))
      
  paymentMethodChart.setOption({
    tooltip: {
      trigger: 'item',
      formatter: '{a} <br/>{b}: {c} ({d}%)'
    },
    legend: {
      orient: 'vertical',
      left: 'left'
    },
    series: [{
      name: '支付方式',
      type: 'pie',
      radius: '60%',
          data: data,
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }]
  })
    }
  } catch (err) {
    console.error('加载支付方式分布失败:', err)
  }
}

// 加载场景热度
const loadScenicHeat = async () => {
  try {
    const res = await getScenicHeat()
    if (res.success && res.data) {
      const colors = ['#B8860B', '#E63946', '#4ECDC4', '#FF6B6B']
      const data = res.data.map((item, index) => ({
        ...item,
        itemStyle: { color: colors[index % colors.length] }
      }))
      
  scenicHeatChart.setOption({
    tooltip: {
      trigger: 'item'
    },
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      avoidLabelOverlap: false,
      itemStyle: {
        borderRadius: 10,
        borderColor: '#fff',
        borderWidth: 2
      },
      label: {
        show: true,
        position: 'outside',
        formatter: '{b}: {d}%'
      },
          data: data
    }]
  })
}
  } catch (err) {
    console.error('加载场景热度失败:', err)
  }
}

// 加载「去逛逛」点击统计
const loadShopLinkClickStats = async () => {
  try {
    const res = await getShopLinkClickStats()
    if (res.success && res.data) {
      shopLinkStats.value = {
        total: res.data.total || 0,
        bySource: res.data.bySource || {},
        byClothingId: res.data.byClothingId || {},
        byPackageId: res.data.byPackageId || {}
      }
    }
  } catch (err) {
    console.error('获取去逛逛点击统计失败:', err)
    ElMessage.warning('获取去逛逛点击统计失败')
  }
}

// 更新订单趋势图
const updateOrderChart = async () => {
  try {
    const res = await getOrderTrend(orderPeriod.value)
    if (res.success && res.data) {
  orderChart.setOption({
    tooltip: {
      trigger: 'axis'
    },
    xAxis: {
      type: 'category',
          data: res.data.xAxis,
      boundaryGap: false
    },
    yAxis: {
      type: 'value'
    },
    series: [{
          data: res.data.data,
      type: 'line',
      smooth: true,
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(64, 158, 255, 0.5)' },
          { offset: 1, color: 'rgba(64, 158, 255, 0.1)' }
        ])
      },
      itemStyle: {
        color: '#409eff'
      },
      lineStyle: {
        width: 3
      }
    }]
  })
}
  } catch (err) {
    console.error('更新订单趋势图失败:', err)
    ElMessage.error('加载订单趋势失败')
  }
}

// 更新收入趋势图
const updateRevenueChart = async () => {
  try {
    const res = await getRevenueTrend(revenuePeriod.value)
    if (res.success && res.data) {
  revenueChart.setOption({
    tooltip: {
      trigger: 'axis',
      formatter: '{b}<br/>收入: ¥{c}'
    },
    xAxis: {
      type: 'category',
          data: res.data.xAxis
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        formatter: '¥{value}'
      }
    },
    series: [{
          data: res.data.data,
      type: 'bar',
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#85d47e' },
          { offset: 1, color: '#239b56' }
        ])
      },
      barWidth: '60%'
    }]
  })
    }
  } catch (err) {
    console.error('更新收入趋势图失败:', err)
    ElMessage.error('加载收入趋势失败')
  }
}

// 加载数据
const loadData = async () => {
  try {
    // 加载统计数据
    const statsRes = await getDashboardStats()
    if (statsRes.success) {
      stats.value = statsRes.data
    }
    
    // 加载最近订单
    const ordersRes = await getRecentOrders(10)
    if (ordersRes.success) {
      recentOrders.value = ordersRes.data
    }
  } catch (err) {
    console.error('加载数据失败:', err)
    ElMessage.error('加载数据失败')
    }
}

// 查看订单详情
const handleViewOrder = (orderId) => {
  router.push({
    path: '/orders',
    query: { orderId }
  })
}

// 查看用户详情
const handleViewUser = (openid) => {
  router.push({
    path: '/users',
    query: { openid }
  })
}

onMounted(async () => {
  await loadData()
  await loadShopLinkClickStats()
  // 性能优化：延迟初始化图表，避免阻塞首屏渲染
  requestAnimationFrame(() => {
  initCharts()
  })
})

onUnmounted(() => {
  // 清理IntersectionObserver
  observers.forEach(observer => observer.disconnect())
  observers = []
  
  // 销毁图表实例
  orderChart?.dispose()
  revenueChart?.dispose()
  packageRankChart?.dispose()
  paymentMethodChart?.dispose()
  scenicHeatChart?.dispose()
})
</script>

<style scoped>
.stat-row {
  margin-bottom: 20px;
}

.stat-card-mini {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.stat-icon-mini {
  width: 48px;
  height: 48px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-content-mini {
  flex: 1;
  min-width: 0;
}

.stat-value-mini {
  font-size: 22px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 4px;
}

.stat-label-mini {
  font-size: 13px;
  color: #909399;
}

.card-header {
  font-weight: 500;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>

