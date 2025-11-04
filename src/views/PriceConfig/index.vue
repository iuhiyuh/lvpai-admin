<template>
  <div class="price-config-page">
    <div class="page-header flex-between">
      <h2>价格配置</h2>
      <el-button type="primary" @click="handleSave" :loading="saving">
        <el-icon><Check /></el-icon> 保存配置
      </el-button>
    </div>

    <!-- 定价说明 -->
    <el-alert
      type="info"
      :closable="false"
      style="margin-bottom: 20px;"
    >
      <template #title>
        <div style="font-weight: bold; margin-bottom: 8px;">💡 定价说明</div>
      </template>
      <div style="line-height: 1.8; color: #666; font-size: 14px;">
        • <strong>即时订单价格</strong>：用户直接上传照片生成（不选套系）的价格<br/>
        • <strong>套系价格</strong>：在"套系管理"中为每个套系单独设置价格<br/>
        • <strong>折扣优惠</strong>：通过优惠券系统管理，支持新用户券、满减券等
      </div>
    </el-alert>

    <el-row :gutter="20">
      <!-- 即时订单价格 -->
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>
            <div style="display: flex; align-items: center;">
              <el-icon style="font-size: 20px; margin-right: 8px; color: #409EFF;"><Lightning /></el-icon>
              <span style="font-weight: bold;">即时订单价格</span>
            </div>
          </template>
          
          <div style="padding: 20px 0;">
            <div style="text-align: center; margin-bottom: 20px;">
              <div style="font-size: 14px; color: #909399; margin-bottom: 10px;">
                用户不选套系，直接上传照片生成
              </div>
              <el-input-number
                v-model="priceConfig.instantOrderPrice"
                :min="0"
                :precision="2"
                :step="1"
                size="large"
                style="width: 200px;"
              />
              <span style="margin-left: 10px; font-size: 16px; font-weight: bold;">元</span>
            </div>
            
            <el-divider />
            
            <div style="font-size: 13px; color: #909399; line-height: 1.6;">
              <div>适用场景：</div>
              <div>• 用户想快速生成照片</div>
              <div>• 不需要特定主题或风格</div>
              <div>• 即拍即生成</div>
            </div>
          </div>
        </el-card>
      </el-col>

      <!-- 套系价格说明 -->
      <el-col :span="12">
        <el-card shadow="hover">
          <template #header>
            <div style="display: flex; align-items: center;">
              <el-icon style="font-size: 20px; margin-right: 8px; color: #67C23A;"><Picture /></el-icon>
              <span style="font-weight: bold;">套系价格</span>
            </div>
          </template>
          
          <div style="padding: 20px 0;">
            <div style="text-align: center; margin-bottom: 20px;">
              <el-button 
                type="primary" 
                @click="$router.push('/packages')"
                size="large"
              >
                <el-icon><Setting /></el-icon>
                前往套系管理
              </el-button>
            </div>
            
            <el-divider />
            
            <div style="font-size: 13px; color: #909399; line-height: 1.6;">
              <div>在套系管理中可以：</div>
              <div>• 为每个套系设置单独的价格</div>
              <div>• 设置不同城市、主题的套系</div>
              <div>• 灵活调整每个套系的定价</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 折扣优惠说明 -->
    <el-card style="margin-top: 20px;" shadow="hover">
      <template #header>
        <div style="display: flex; align-items: center;">
          <el-icon style="font-size: 20px; margin-right: 8px; color: #F56C6C;"><Ticket /></el-icon>
          <span style="font-weight: bold;">折扣优惠</span>
        </div>
      </template>
      
      <div style="padding: 20px;">
        <div style="text-align: center; margin-bottom: 20px;">
          <el-button 
            type="success" 
            @click="$router.push('/coupons')"
            size="large"
          >
            <el-icon><Tickets /></el-icon>
            前往优惠券管理
          </el-button>
        </div>
        
        <el-divider />
        
        <div style="font-size: 13px; color: #909399; line-height: 1.6; text-align: center;">
          通过优惠券系统，可以灵活设置：新用户优惠、满减券、折扣券、限时活动等
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { Check, Lightning, Picture, Setting, Ticket, Tickets } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getPriceConfig, updatePriceConfig } from '@/api/priceConfig'

const saving = ref(false)

const priceConfig = reactive({
  instantOrderPrice: 29.9
})

// 加载价格配置
const loadPriceConfig = async () => {
  try {
    const res = await getPriceConfig()
    if (res.success && res.data) {
      // 只加载即时订单价格
      priceConfig.instantOrderPrice = res.data.instantOrderPrice || 29.9
    } else {
      ElMessage.error(res.message || '加载失败')
    }
  } catch (err) {
    console.error('加载价格配置失败:', err)
    ElMessage.error('网络请求失败')
  }
}

// 保存配置
const handleSave = async () => {
  saving.value = true
  try {
    const res = await updatePriceConfig({
      instantOrderPrice: priceConfig.instantOrderPrice
    })
    if (res.success) {
      ElMessage.success('价格配置保存成功')
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch (err) {
    console.error('保存价格配置失败:', err)
    ElMessage.error('网络请求失败')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadPriceConfig()
})
</script>

<style scoped>
.price-config-page {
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
