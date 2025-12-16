/**
 * 路由配置
 */
import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: '登录' }
  },
  {
    path: '/',
    component: () => import('@/layout/MainLayout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard/index.vue'),
        meta: { title: '数据概览', icon: 'DataLine' }
      },
      {
        path: 'users',
        name: 'Users',
        component: () => import('@/views/Users/index.vue'),
        meta: { title: '用户管理', icon: 'User' }
      },
      {
        path: 'orders',
        name: 'Orders',
        component: () => import('@/views/Orders/index.vue'),
        meta: { title: '订单管理', icon: 'Document' }
      },
      {
        path: 'packages',
        name: 'Packages',
        component: () => import('@/views/Packages/index.vue'),
        meta: { title: '套系管理', icon: 'Picture' }
      },
      {
        path: 'categories',
        name: 'Categories',
        component: () => import('@/views/Categories/index.vue'),
        meta: { title: '分类管理', icon: 'CollectionTag' }
      },
      {
        path: 'scenic-areas',
        name: 'ScenicAreas',
        component: () => import('@/views/ScenicAreas/index.vue'),
        meta: { title: '场景管理', icon: 'Location' }
      },
      {
        path: 'clothing-items',
        name: 'ClothingItems',
        component: () => import('@/views/ClothingItems/index.vue'),
        meta: { title: '服饰管理', icon: 'Suitcase' }
      },
      {
        path: 'banners',
        name: 'Banners',
        component: () => import('@/views/Banners/index.vue'),
        meta: { title: 'Banner管理', icon: 'Picture' }
      },
      {
        path: 'coupons',
        name: 'Coupons',
        component: () => import('@/views/Coupons/index.vue'),
        meta: { title: '优惠券管理', icon: 'Ticket' }
      },
      {
        path: 'price-config',
        name: 'PriceConfig',
        component: () => import('@/views/PriceConfig/index.vue'),
        meta: { title: '价格配置', icon: 'Money' }
      },
      {
        path: 'finance',
        name: 'Finance',
        component: () => import('@/views/Finance/index.vue'),
        meta: { title: '财务统计', icon: 'Coin' }
      },
      {
        path: 'generated-photos',
        name: 'GeneratedPhotos',
        component: () => import('@/views/GeneratedPhotos/index.vue'),
        meta: { title: '生成照片', icon: 'PictureFilled' }
      },
      {
        path: 'ai-config',
        name: 'AIConfig',
        component: () => import('@/views/AIConfig/index.vue'),
        meta: { title: 'AI生成配置', icon: 'MagicStick' }
      },
      {
        path: 'storage-cleaner',
        name: 'StorageCleaner',
        component: () => import('@/views/Maintenance/StorageCleaner.vue'),
        meta: { title: '云存储清理', icon: 'Delete' }
      },
      {
        path: 'settings',
        name: 'Settings',
        component: () => import('@/views/Settings/index.vue'),
        meta: { title: '系统设置', icon: 'Setting' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach((to, from, next) => {
  // 设置页面标题
  document.title = to.meta.title ? `${to.meta.title} - 宠爱时刻 · 宠物AI写真馆管理后台` : '宠爱时刻 · 宠物AI写真馆管理后台'
  
  // 登录验证
  const token = localStorage.getItem('admin_token')
  
  if (to.path === '/login') {
    // 已登录则跳转到首页
    if (token) {
      next('/dashboard')
    } else {
      next()
    }
  } else {
    // 未登录则跳转到登录页
    if (!token) {
      next('/login')
    } else {
      next()
    }
  }
})

export default router

