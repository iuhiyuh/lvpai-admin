<template>
  <el-container class="main-layout">
    <!-- 侧边栏 -->
    <el-aside width="220px" class="sidebar">
      <div class="logo">
        <h2>🎨 宠爱时刻 · 宠物AI写真馆</h2>
        <p>管理后台</p>
      </div>
      
      <el-menu
        :default-active="activeMenu"
        class="sidebar-menu"
        router
      >
        <el-menu-item
          v-for="item in menuItems"
          :key="item.path"
          :index="item.path"
        >
          <el-icon><component :is="item.icon" /></el-icon>
          <span>{{ item.title }}</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <!-- 主内容区 -->
    <el-container>
      <!-- 顶部导航栏 -->
      <el-header class="header">
        <div class="header-left">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item>{{ currentRoute.title }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        
        <div class="header-right">
          <el-dropdown @command="handleCommand">
            <div class="user-info">
              <el-avatar :size="32">Admin</el-avatar>
              <span class="username">管理员</span>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <!-- 内容区 -->
      <el-main class="main-content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/store/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const menuItems = [
  { path: '/dashboard', title: '数据概览', icon: 'DataLine' },
  { path: '/users', title: '用户管理', icon: 'User' },
  { path: '/orders', title: '订单管理', icon: 'Document' },
  { path: '/generated-photos', title: '生成照片', icon: 'PictureFilled' },
  { path: '/packages', title: '套系管理', icon: 'Picture' },
  { path: '/categories', title: '分类管理', icon: 'CollectionTag' },
  { path: '/scenic-areas', title: '场景管理', icon: 'Location' },
  { path: '/clothing-items', title: '服饰管理', icon: 'Suitcase' },
  { path: '/banners', title: 'Banner管理', icon: 'PictureRounded' },
  { path: '/coupons', title: '优惠券管理', icon: 'Ticket' },
  { path: '/price-config', title: '价格配置', icon: 'Money' },
  { path: '/finance', title: '财务统计', icon: 'Coin' },
  { path: '/ai-config', title: 'AI生成配置', icon: 'MagicStick' },
  { path: '/storage-cleaner', title: '云存储清理', icon: 'Delete' },
  { path: '/settings', title: '系统设置', icon: 'Setting' }
]

const activeMenu = computed(() => route.path)
const currentRoute = computed(() => {
  const item = menuItems.find(m => m.path === route.path)
  return item || { title: '首页' }
})

const handleCommand = (command) => {
  if (command === 'logout') {
    // 清理本地登录状态（包括 token 与用户信息）
    userStore.logout()
    ElMessage.success('退出登录成功')
    router.push('/login')
  }
}
</script>

<style scoped>
.main-layout {
  height: 100vh;
}

.sidebar {
  background: #001529;
  overflow: auto;
}

.logo {
  padding: 20px;
  text-align: center;
  color: white;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logo h2 {
  font-size: 20px;
  margin-bottom: 5px;
}

.logo p {
  font-size: 12px;
  opacity: 0.7;
}

.sidebar-menu {
  border: none;
  background: #001529;
}

:deep(.el-menu-item) {
  color: rgba(255, 255, 255, 0.7);
}

:deep(.el-menu-item:hover) {
  color: white;
  background: rgba(255, 255, 255, 0.1) !important;
}

:deep(.el-menu-item.is-active) {
  color: white;
  background: #1890ff !important;
}

.header {
  background: white;
  border-bottom: 1px solid #f0f0f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
}

.header-right {
  display: flex;
  align-items: center;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}

.username {
  font-size: 14px;
  color: #303133;
}

.main-content {
  background: #f5f5f5;
  padding: 20px;
  overflow: auto;
}

/* 页面切换动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>

