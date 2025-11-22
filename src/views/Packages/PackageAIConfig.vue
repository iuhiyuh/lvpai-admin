<template>
  <div class="package-ai-config">
    <el-dialog
      v-model="visible"
      title="套系AI配置与发布"
      width="1200px"
      top="5vh"
      destroy-on-close
      :close-on-click-modal="false"
    >
      <el-steps :active="currentStep" align-center finish-status="success">
        <el-step title="选择AI配置" />
        <el-step title="配置参数" />
        <el-step title="测试生成" />
        <el-step title="发布上线" />
      </el-steps>

      <!-- 步骤1: 选择AI配置 -->
      <div v-if="currentStep === 0" class="step-content">
        <el-alert
          title="选择AI生成配置"
          description="为这个套系选择使用哪个AI配置进行图片生成"
          type="info"
          show-icon
          :closable="false"
          style="margin-bottom: 20px;"
        />

        <div v-loading="loadingConfigs">
          <el-empty 
            v-if="aiConfigs.length === 0 && !loadingConfigs" 
            description="暂无可用的AI服务商配置"
          >
            <el-button type="primary" @click="$router.push('/ai-config')">
              前往配置AI服务商
            </el-button>
          </el-empty>

        <el-card 
          v-for="config in aiConfigs" 
          :key="config.id" 
          class="config-card"
          :class="{ 'selected': selectedConfig === config.id }"
          @click="selectConfig(config)"
          style="cursor: pointer;"
        >
          <template #header>
            <div class="flex-between">
              <div>
                <el-tag :type="config.enabled ? 'success' : 'info'" style="margin-right: 10px;">
                  {{ config.enabled ? '启用' : '禁用' }}
                </el-tag>
                <strong>{{ config.name }}</strong>
              </div>
              <el-icon v-if="selectedConfig === config.id" color="#409EFF" :size="24">
                <CircleCheckFilled />
              </el-icon>
            </div>
          </template>

          <el-descriptions :column="2" size="small">
            <el-descriptions-item label="服务商">{{ config.provider }}</el-descriptions-item>
            <el-descriptions-item label="超时">{{ config.timeout }}秒</el-descriptions-item>
            <el-descriptions-item label="支持参数" :span="2">
              <el-space wrap>
                <el-tag v-for="param in config.parameters" :key="param.key" size="small">
                  {{ param.label }}
                </el-tag>
              </el-space>
            </el-descriptions-item>
          </el-descriptions>
        </el-card>
        </div>
      </div>

      <!-- 步骤2: 配置参数 -->
      <div v-if="currentStep === 1" class="step-content">
        <el-alert
          title="配置生成参数"
          description="为这个套系配置AI生成的具体参数，支持使用变量"
          type="info"
          show-icon
          :closable="false"
          style="margin-bottom: 20px;"
        />

        <el-form :model="aiParams" label-width="120px">
          <el-form-item
            v-for="param in currentConfigParams"
            :key="param.key"
            :label="param.label"
            :required="param.required"
          >
            <!-- 文本输入 -->
            <el-input
              v-if="param.type === 'text'"
              v-model="aiParams[param.key]"
              :placeholder="param.description"
            >
              <template #append>
                <el-dropdown @command="(cmd) => insertVariable(param.key, cmd)">
                  <el-button>
                    插入变量 <el-icon><ArrowDown /></el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="{gender}">性别 {gender}</el-dropdown-item>
                      <el-dropdown-item command="{style}">风格 {style}</el-dropdown-item>
                      <el-dropdown-item command="{scene}">场景 {scene}</el-dropdown-item>
                      <el-dropdown-item command="{theme}">主题 {theme}</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </template>
            </el-input>

            <!-- 长文本 -->
            <div v-else-if="param.type === 'textarea'" style="display: flex; flex-direction: column; gap: 10px;">
              <el-input
                v-model="aiParams[param.key]"
                type="textarea"
                :rows="6"
                :placeholder="param.description"
              />
              <div style="display: flex; gap: 10px;">
                <el-button size="small" @click="insertVariable(param.key, '{gender}')">+ 性别</el-button>
                <el-button size="small" @click="insertVariable(param.key, '{style}')">+ 风格</el-button>
                <el-button size="small" @click="insertVariable(param.key, '{scene}')">+ 场景</el-button>
                <el-button size="small" @click="insertVariable(param.key, '{theme}')">+ 主题</el-button>
              </div>
              <div style="font-size: 12px; color: #909399;">
                变量会在生成时自动替换：{gender}→男/女, {style}→风格, {scene}→场景, {theme}→主题
              </div>
            </div>

            <!-- 图片上传 -->
            <div v-else-if="param.type === 'image'">
              <ImageUpload v-model="aiParams[param.key]" :limit="1" />
              <div style="margin-top: 8px; font-size: 12px; color: #909399;">
                {{ param.description }}
              </div>
            </div>

            <!-- 数字 -->
            <el-input-number
              v-else-if="param.type === 'number'"
              v-model="aiParams[param.key]"
              :min="param.min || 0"
              :max="param.max || 100"
            />

            <!-- 选择器 -->
            <el-select
              v-else-if="param.type === 'select'"
              v-model="aiParams[param.key]"
              style="width: 300px;"
            >
              <el-option
                v-for="(opt, idx) in param.options"
                :key="typeof opt === 'string' ? opt : opt.value"
                :label="typeof opt === 'string' ? opt : opt.label"
                :value="typeof opt === 'string' ? opt : opt.value"
              />
            </el-select>

            <!-- 开关 -->
            <el-switch
              v-else-if="param.type === 'switch'"
              v-model="aiParams[param.key]"
            />
          </el-form-item>

          <!-- 方舟 Ark: 按每张示例图配置提示词 -->
          <template v-if="isVolcArkConfig && packageImageCount > 0">
            <el-divider />
            <el-form-item label="每张图提示词">
              <div style="width: 100%;">
                <div style="margin-bottom: 8px; font-size: 13px; color: #909399;">
                  为套系中的每张示例图配置单独的提示词。生成时会使用同一张用户照片 + 对应提示词，分别调用 Ark。
                </div>
                <el-row :gutter="16">
                  <el-col
                    v-for="(img, index) in packageImages"
                    :key="index"
                    :span="12"
                    style="margin-bottom: 16px;"
                  >
                    <el-card shadow="never" body-style="padding: 10px;">
                      <div style="display: flex; gap: 10px;">
                        <el-image
                          v-if="img"
                          :src="img"
                          style="width: 80px; height: 80px;"
                          fit="cover"
                        />
                        <div style="flex: 1;">
                          <div style="margin-bottom: 4px; font-weight: 500;">
                            第 {{ index + 1 }} 张图
                          </div>
                          <el-input
                            v-model="aiParams.promptList[index]"
                            type="textarea"
                            :rows="3"
                            placeholder="为这一张图编写专属提示词，例如：番茄主题长提示词..."
                          />
                        </div>
                      </div>
                    </el-card>
                  </el-col>
                </el-row>
              </div>
            </el-form-item>
          </template>

          <el-divider />

          <el-form-item label="生成模式">
            <el-radio-group v-model="generateMode">
              <el-radio value="single">单次生成（用户下单时生成）</el-radio>
              <el-radio value="batch">批量生成（提前生成好）</el-radio>
            </el-radio-group>
          </el-form-item>

          <el-form-item label="生成数量" v-if="generateMode === 'single'">
            <el-input-number v-model="generateCount" :min="1" :max="10" />
            <span style="margin-left: 10px;">张</span>
          </el-form-item>
        </el-form>
      </div>

      <!-- 步骤3: 测试生成 -->
      <div v-if="currentStep === 2" class="step-content">
        <el-alert
          title="测试生成效果"
          description="使用配置的参数测试生成效果，确保满意后再发布"
          type="info"
          show-icon
          :closable="false"
          style="margin-bottom: 20px;"
        />

        <el-card style="margin-bottom: 20px;">
          <template #header>
            <div class="flex-between">
              <span>测试参数</span>
              <el-button type="primary" @click="runGeneration" :loading="generating" :disabled="!testParams.userPhoto || testParams.userPhoto.length === 0">
                <el-icon><MagicStick /></el-icon> 开始生成
              </el-button>
            </div>
          </template>

          <el-form label-width="100px">
            <el-form-item label="测试照片" required>
              <ImageUpload 
                v-model="testParams.userPhoto" 
                :limit="1" 
                :max-size="50"
                tip="支持 jpg/png/gif/webp 格式，单个文件不超过50MB"
              />
              <div style="font-size: 12px; color: #909399; margin-top: 8px;">
                上传一张人物照片用于测试AI生成效果（必填）
              </div>
            </el-form-item>
            
            <el-alert 
              v-if="testParams.userPhoto && testParams.userPhoto.length > 0" 
              type="success" 
              :closable="false"
              style="margin-bottom: 15px;"
            >
              <template #title>
                <span>已上传照片，可以开始测试</span>
              </template>
            </el-alert>

            <el-form-item label="性别">
              <el-radio-group v-model="testParams.gender">
                <el-radio value="male">男</el-radio>
                <el-radio value="female">女</el-radio>
              </el-radio-group>
            </el-form-item>

            <el-form-item label="风格">
              <el-select v-model="testParams.style" style="width: 200px;">
                <el-option label="写实" value="realistic" />
                <el-option label="动漫" value="anime" />
                <el-option label="油画" value="oil-painting" />
              </el-select>
            </el-form-item>

            <el-form-item label="场景">
              <el-select v-model="testParams.scene" style="width: 200px;">
                <el-option label="白天" value="day" />
                <el-option label="夜晚" value="night" />
                <el-option label="黄昏" value="sunset" />
              </el-select>
            </el-form-item>

            <el-form-item label="提示词" v-if="testParams.userPhoto && testParams.userPhoto.length > 0">
              <el-input 
                v-model="testParams.customPrompt" 
                type="textarea"
                :rows="2"
                placeholder="可选：自定义提示词，会覆盖配置的提示词"
              />
            </el-form-item>
          </el-form>
        </el-card>

        <!-- 生成进度显示 -->
        <el-card v-if="generating" style="margin-bottom: 20px;">
          <div style="padding: 20px;">
            <div style="text-align: center; margin-bottom: 15px;">
              <el-icon size="32" class="is-loading"><Loading /></el-icon>
              <div style="margin-top: 10px; font-size: 16px; color: #409EFF;">
                {{ taskStatus === 'pending' ? '正在准备...' : 
                   taskStatus === 'processing' ? '正在生成中...' : '处理中...' }}
              </div>
            </div>
            <el-progress 
              :percentage="taskProgress" 
              :status="taskStatus === 'failed' ? 'exception' : 'success'"
              :stroke-width="10"
            />
            <div style="text-align: center; margin-top: 10px; font-size: 12px; color: #909399;">
              AI图像生成通常需要 10-60 秒，请耐心等待...
            </div>
          </div>
        </el-card>

        <el-card v-if="testResults.length > 0">
          <template #header>
            <div class="flex-between">
              <span>生成结果</span>
              <el-space>
                <el-tag type="success">耗时: {{ lastGenerateTime }}秒</el-tag>
                <el-button size="small" @click="handleRegenerateTest">重新生成</el-button>
              </el-space>
            </div>
          </template>

          <el-row :gutter="20">
            <el-col :span="6" v-for="(img, index) in testResults" :key="index">
              <div class="test-result-item">
                <el-image
                  :src="img"
                  style="width: 100%; height: 300px;"
                  fit="cover"
                  :preview-src-list="testResults"
                />
                <div class="result-actions">
                  <el-button size="small" @click="handleDownload(img)">下载</el-button>
                  <el-button size="small" type="success" @click="handleApprove(img)">
                    <el-icon><Check /></el-icon> 采用
                  </el-button>
                </div>
              </div>
            </el-col>
          </el-row>
        </el-card>

        <el-empty v-else description="点击【开始生成】测试效果" />
      </div>

      <!-- 步骤4: 发布上线 -->
      <div v-if="currentStep === 3" class="step-content">
        <el-alert
          v-if="!selectedConfig"
          title="配置错误"
          description="未选择AI配置，请返回第一步选择AI配置"
          type="error"
          show-icon
          :closable="false"
          style="margin-bottom: 20px;"
        />
        
        <el-result
          :icon="selectedConfig ? 'success' : 'warning'"
          :title="selectedConfig ? '配置完成' : '配置不完整'"
          sub-title="检查配置信息，确认无误后发布到小程序"
        >
          <template #extra>
            <el-card>
              <template #header>
                <strong>配置摘要</strong>
              </template>

              <el-descriptions :column="2" border>
                <el-descriptions-item label="套系名称">{{ packageInfo.name }}</el-descriptions-item>
                <el-descriptions-item label="AI配置">
                  <el-tag v-if="currentConfigName" type="success">{{ currentConfigName }}</el-tag>
                  <el-tag v-else type="danger">未选择</el-tag>
                </el-descriptions-item>
                <el-descriptions-item label="生成模式">
                  {{ generateMode === 'single' ? '单次生成' : '批量生成' }}
                </el-descriptions-item>
                <el-descriptions-item label="生成数量">{{ generateCount }}张</el-descriptions-item>
                <el-descriptions-item label="测试状态" :span="2">
                  <el-tag v-if="testResults.length > 0" type="success">已测试通过</el-tag>
                  <el-tag v-else type="warning">未测试</el-tag>
                </el-descriptions-item>
              </el-descriptions>

              <el-divider />

              <el-checkbox v-model="publishOptions.updateUI">同步更新小程序UI</el-checkbox>
              <div style="margin-left: 24px; margin-top: 8px; color: #909399; font-size: 12px;">
                将套系信息和示例图片更新到小程序前端
              </div>

              <el-checkbox v-model="publishOptions.enableImmediately" style="margin-top: 10px;">
                立即启用
              </el-checkbox>
              <div style="margin-left: 24px; margin-top: 8px; color: #909399; font-size: 12px;">
                用户可以立即使用这个套系进行生成
              </div>

              <el-checkbox v-model="publishOptions.notifyUsers" style="margin-top: 10px;">
                通知用户
              </el-checkbox>
              <div style="margin-left: 24px; margin-top: 8px; color: #909399; font-size: 12px;">
                向用户推送新套系上线通知
              </div>
            </el-card>
          </template>
        </el-result>
      </div>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="visible = false">取消</el-button>
          <el-button v-if="currentStep > 0" @click="prevStep">上一步</el-button>
          <el-button
            v-if="currentStep < 3"
            type="primary"
            @click="nextStep"
            :disabled="!canNext"
          >
            下一步
          </el-button>
          <el-button
            v-if="currentStep === 3"
            type="success"
            @click="handlePublish"
            :loading="publishing"
            :disabled="!selectedConfig"
          >
            <el-icon><Upload /></el-icon> 发布上线
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { CircleCheckFilled } from '@element-plus/icons-vue'
import ImageUpload from '@/components/ImageUpload.vue'
import { getAllAIProviders, testAIProvider, createAITask, getAITask, uploadTestImage } from '@/api/aiConfig'

const props = defineProps({
  modelValue: Boolean,
  packageInfo: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['update:modelValue', 'published'])

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const currentStep = ref(0)
const selectedConfig = ref(null)
const currentConfigParams = ref([])
const currentConfigName = ref('')
const currentConfigProvider = ref('')
const generateMode = ref('single')
const generateCount = ref(4)
const generating = ref(false)
const publishing = ref(false)
const lastGenerateTime = ref(0)
const loadingConfigs = ref(false)

const aiConfigs = ref([])

// 组件是否已卸载标志
const isUnmounted = ref(false)

// 异步任务相关状态
const currentTaskId = ref(null)
const taskProgress = ref(0)
const taskStatus = ref('') // pending, processing, completed, failed
let pollTimer = null

const aiParams = reactive({})
const testParams = reactive({
  userPhoto: [],  // ImageUpload需要数组
  gender: 'female',
  style: 'realistic',
  scene: 'night',
  customPrompt: ''
})
const testResults = ref([])

const publishOptions = reactive({
  updateUI: true,
  enableImmediately: true,
  notifyUsers: false
})

// 当前是否为 Ark 配置
const isVolcArkConfig = computed(() => currentConfigProvider.value === 'volc-ark')

// 套系示例图及数量（转换为显示URL）
const packageImages = ref([])

// 加载并转换套系图片URL
const loadPackageImages = async () => {
  if (!Array.isArray(props.packageInfo.images) || props.packageInfo.images.length === 0) {
    packageImages.value = []
    return
  }
  
  try {
    // 导入图片URL管理工具
    const { getDisplayURLs } = await import('@/utils/imageUrlManager')
    
    // 批量转换为显示URL
    const displayURLs = await getDisplayURLs(props.packageInfo.images)
    packageImages.value = displayURLs
  } catch (err) {
    console.error('转换套系图片URL失败:', err)
    // 降级：直接使用原始值
    packageImages.value = props.packageInfo.images
  }
}

// 监听 packageInfo.images 变化
watch(() => props.packageInfo.images, () => {
  loadPackageImages()
}, { immediate: true, deep: true })

const packageImageCount = computed(() => packageImages.value.length)

const canNext = computed(() => {
  if (currentStep.value === 0) return selectedConfig.value !== null
  if (currentStep.value === 1) {
    // 检查必填参数
    return currentConfigParams.value.every(param => {
      if (!param.required) return true
      
      const value = aiParams[param.key]
      
      // 图片类型：检查数组是否有元素
      if (param.type === 'image') {
        return Array.isArray(value) && value.length > 0
      }
      
      // 其他类型：检查是否非空
      return value !== undefined && value !== null && value !== ''
    })
  }
  if (currentStep.value === 2) return true  // 测试是可选的，允许跳过
  return true
})

// 加载AI服务商配置
const loadAIProviders = async () => {
  if (isUnmounted.value) return
  
  loadingConfigs.value = true
  try {
    const res = await getAllAIProviders()
    if (isUnmounted.value) return // 检查是否已卸载
    
    if (res.success && res.data) {
      // 转换数据格式以适配当前组件
      aiConfigs.value = res.data.map(provider => ({
        id: provider._id,
        name: provider.name,
        provider: provider.provider,
        enabled: provider.enabled,
        timeout: provider.timeout || 120,
        parameters: provider.parameters || []
      }))
      
      if (aiConfigs.value.length === 0) {
        ElMessage.warning('未找到可用的AI服务商配置，请先在"AI生成配置"中添加服务商')
      }
    } else {
      ElMessage.error(res.message || '加载AI配置失败')
    }
  } catch (err) {
    if (isUnmounted.value) return
    console.error('加载AI配置失败:', err)
    ElMessage.error('加载AI配置失败')
  } finally {
    if (!isUnmounted.value) {
      loadingConfigs.value = false
    }
  }
}

// 选择AI配置
const selectConfig = (config) => {
  selectedConfig.value = config.id
  handleConfigSelect(config)
}

const handleConfigSelect = (config) => {
  currentConfigParams.value = config.parameters
  currentConfigName.value = config.name
  currentConfigProvider.value = config.provider
  
  console.log('选择AI配置:', config.name, 'ID:', config.id)
  
  // 初始化参数默认值
  config.parameters.forEach(param => {
    if (param.type === 'image') {
      // 图片类型初始化为空数组
      aiParams[param.key] = []
    } else if (param.defaultValue !== undefined) {
      aiParams[param.key] = param.defaultValue
    }
  })

  // 如果是 Ark 配置，初始化每张图的 promptList
  if (currentConfigProvider.value === 'volc-ark') {
    const count = packageImageCount.value
    if (!Array.isArray(aiParams.promptList)) {
      aiParams.promptList = []
    }
    for (let i = 0; i < count; i++) {
      if (aiParams.promptList[i] === undefined || aiParams.promptList[i] === null) {
        aiParams.promptList[i] = ''
      }
    }
  }
}

const insertVariable = (key, variable) => {
  if (!aiParams[key]) {
    aiParams[key] = variable
  } else {
    aiParams[key] += ' ' + variable
  }
}

const nextStep = () => {
  if (canNext.value) {
    currentStep.value++
  }
}

const prevStep = () => {
  if (currentStep.value > 0) {
    currentStep.value--
  }
}

// 停止轮询
const stopPolling = () => {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

// 轮询任务状态
const pollTaskStatus = async (taskId) => {
  console.log('🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄')
  console.log('🔄  开始轮询任务状态')
  console.log('🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄🔄')
  console.log('任务ID:', taskId)
  console.log('轮询间隔: 2秒')
  
  // 清除之前的轮询
  stopPolling()
  
  // 立即查询一次
  console.log('⏰ 第1次查询（立即）')
  await checkTaskStatus(taskId)
  
  // 每2秒查询一次
  let pollCount = 1
  pollTimer = setInterval(async () => {
    if (isUnmounted.value) {
      console.log('⚠️ 组件已卸载，停止轮询')
      stopPolling()
      return
    }
    pollCount++
    console.log(`⏰ 第${pollCount}次查询`)
    await checkTaskStatus(taskId)
  }, 2000)
}

// 检查任务状态
const checkTaskStatus = async (taskId) => {
  try {
    console.log('  → 查询任务:', taskId)
    const res = await getAITask(taskId)
    
    if (!res.success || !res.data) {
      console.error('  ❌ 查询任务失败:', res.message)
      return
    }
    
    const task = res.data
    console.log('  ← 任务状态响应:')
    console.log('     状态:', task.status)
    console.log('     进度:', task.progress + '%')
    console.log('     创建时间:', task.createTime)
    if (task.startTime) console.log('     开始时间:', task.startTime)
    if (task.endTime) console.log('     结束时间:', task.endTime)
    
    taskStatus.value = task.status
    taskProgress.value = task.progress
    
    if (task.status === 'completed') {
      // 任务完成
      console.log('========================================')
      console.log('✅✅✅ 任务完成! ✅✅✅')
      console.log('========================================')
      console.log('任务ID:', taskId)
      console.log('总耗时:', task.duration, 'ms')
      console.log('结果:', task.result)
      
      stopPolling()
      generating.value = false
      
      if (task.result && task.result.images) {
        testResults.value = task.result.images
        lastGenerateTime.value = task.result.duration || 0
        console.log('生成的图片数量:', testResults.value.length)
        console.log('图片URLs:', testResults.value)
        ElMessage.success(`生成成功！共${testResults.value.length}张图片，耗时${lastGenerateTime.value}秒`)
      } else {
        console.error('❌ 结果中没有图片数据!')
        console.error('完整结果:', JSON.stringify(task.result))
        ElMessage.warning('生成完成，但未找到图片数据')
        testResults.value = []
      }
    } else if (task.status === 'failed') {
      // 任务失败
      console.log('========================================')
      console.log('❌❌❌ 任务失败! ❌❌❌')
      console.log('========================================')
      console.log('任务ID:', taskId)
      console.log('错误信息:', task.error)
      
      stopPolling()
      generating.value = false
      
      const errorMsg = task.error?.message || '生成失败'
      console.error('任务失败详情:', task.error)
      ElMessage.error('生成失败: ' + errorMsg)
      testResults.value = []
    } else if (task.status === 'pending') {
      console.log('  ⏳ 任务等待中...')
    } else if (task.status === 'processing') {
      console.log('  ⚙️ 任务处理中... (进度:' + task.progress + '%)')
    }
    // pending 和 processing 状态继续轮询
  } catch (err) {
    console.error('❌ 查询任务状态失败:', err)
  }
}

const runGeneration = async () => {
  console.log('🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀')
  console.log('🚀  开始生成AI图片')
  console.log('🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀🚀')
  
  if (isUnmounted.value) return
  
  if (!selectedConfig.value) {
    ElMessage.warning('请先选择AI配置')
    return
  }

  if (!testParams.userPhoto || testParams.userPhoto.length === 0) {
    ElMessage.warning('请先上传测试照片')
    return
  }
  
  console.log('【前端-步骤1】准备参数')
  console.log('选中的AI配置:', selectedConfig.value)
  console.log('测试照片数量:', testParams.userPhoto.length)
  
  // 获取第一张照片URL
  let userPhotoUrl = testParams.userPhoto[0]
  console.log('测试照片URL:', userPhotoUrl)

  generating.value = true
  taskProgress.value = 0
  taskStatus.value = 'pending'
  const startTime = Date.now()
  console.log('开始时间:', new Date(startTime).toLocaleString())
  
  try {
    // 如果是Blob URL，先上传到云存储
    if (userPhotoUrl.startsWith('blob:')) {
      console.log('========================================')
      console.log('【前端-步骤2】上传测试图片到云存储')
      console.log('========================================')
      console.log('检测到Blob URL，需要上传到云存储')
      console.log('原始URL:', userPhotoUrl)
      
      ElMessage.info('正在上传测试图片...')
      taskProgress.value = 5
      
      try {
        console.log('  → 获取Blob数据...')
        const response = await fetch(userPhotoUrl)
        const blob = await response.blob()
        console.log('  ✅ Blob获取成功')
        console.log('     图片类型:', blob.type)
        console.log('     图片大小:', (blob.size / 1024).toFixed(2), 'KB')
        
        console.log('  → 创建File对象...')
        const file = new File([blob], 'test-photo.jpg', { type: blob.type })
        console.log('  ✅ File对象创建成功')
        
        console.log('  → 开始上传到云存储...')
        const uploadRes = await uploadTestImage(file, 'test-photo.jpg')
        console.log('  ← 上传响应:', uploadRes)
        
        if (uploadRes.success && uploadRes.data) {
          userPhotoUrl = uploadRes.data.tempFileURL
          console.log('========================================')
          console.log('✅ 图片上传成功!')
          console.log('========================================')
          console.log('云存储URL:', userPhotoUrl)
          console.log('FileID:', uploadRes.data.fileID)
          ElMessage.success('图片上传成功')
        } else {
          throw new Error(uploadRes.message || '图片上传失败')
        }
      } catch (uploadErr) {
        console.log('========================================')
        console.error('❌ 图片上传失败!')
        console.log('========================================')
        console.error('错误信息:', uploadErr.message)
        console.error('错误详情:', uploadErr)
        ElMessage.error('图片上传失败: ' + uploadErr.message)
        generating.value = false
        return
      }
    } else {
      console.log('========================================')
      console.log('【前端-步骤2】使用已有图片URL')
      console.log('========================================')
      console.log('图片URL:', userPhotoUrl)
    }
    
    taskProgress.value = 10
    
    // 构建测试参数
    const testData = {}
    
    // 先处理所有需要上传的图片参数
    for (const param of currentConfigParams.value) {
      let value = aiParams[param.key]
      
      if (param.type === 'image') {
        let imageSource = null
        
        if (Array.isArray(value) && value.length > 0) {
          imageSource = value[0]
          console.log(`参数 ${param.key} 使用配置的图片:`, imageSource)
        } else if (param.key === 'image' && userPhotoUrl) {
          imageSource = userPhotoUrl
          console.log(`参数 ${param.key} 使用测试照片:`, imageSource)
        }
        
        if (imageSource) {
          if (imageSource.startsWith('blob:')) {
            console.log(`参数 ${param.key} 需要上传图片`)
            
            try {
              const response = await fetch(imageSource)
              const blob = await response.blob()
              const file = new File([blob], `${param.key}.jpg`, { type: blob.type })
              const uploadRes = await uploadTestImage(file, `${param.key}.jpg`)
              
              if (uploadRes.success && uploadRes.data) {
                imageSource = uploadRes.data.tempFileURL
                console.log(`${param.key} 上传成功:`, imageSource)
                ElMessage.success(`${param.label} 图片上传成功`)
              } else {
                throw new Error(`${param.key} 上传失败`)
              }
            } catch (uploadErr) {
              console.error(`${param.key} 上传失败:`, uploadErr)
              ElMessage.error(`${param.label} 上传失败: ` + uploadErr.message)
              generating.value = false
              return
            }
          }
          
          testData[param.key] = imageSource
        }
      } else if (param.key === 'prompt' && testParams.customPrompt) {
        value = testParams.customPrompt
        testData[param.key] = value
      } else {
        if (typeof value === 'string') {
          value = value
            .replace(/\{userPhoto\}/g, userPhotoUrl)
            .replace(/\{gender\}/g, testParams.gender === 'male' ? '男性' : '女性')
            .replace(/\{style\}/g, testParams.style === 'realistic' ? '写实风格' : testParams.style === 'anime' ? '动漫风格' : '油画风格')
            .replace(/\{scene\}/g, testParams.scene === 'day' ? '白天' : testParams.scene === 'night' ? '夜晚' : '黄昏')
            .replace(/\{theme\}/g, props.packageInfo.theme || '主题')
            .replace(/\{packageName\}/g, props.packageInfo.name || '套系')
            .replace(/\{prompt\}/g, '美丽的人物写真')
        }
        
        testData[param.key] = value
      }
    }
    
    console.log('========================================')
    console.log('【前端-步骤3】最终测试参数')
    console.log('========================================')
    console.log('测试参数:', JSON.stringify(testData, null, 2))
    console.log('测试照片URL:', userPhotoUrl)
    console.log('参数数量:', Object.keys(testData).length)
    
    taskProgress.value = 15
    
    // 创建异步任务
    console.log('========================================')
    console.log('【前端-步骤4】创建异步任务')
    console.log('========================================')
    console.log('任务类型: test_ai_provider')
    console.log('AI配置ID:', selectedConfig.value)
    console.log('创建者: admin')
    
    ElMessage.info('正在创建生成任务...')
    const createRes = await createAITask('test_ai_provider', selectedConfig.value, testData, 'admin')
    
    console.log('创建任务API响应:', createRes)
    
    if (isUnmounted.value) return
    
    if (!createRes.success || !createRes.data || !createRes.data.taskId) {
      console.error('❌ 创建任务失败!')
      console.error('响应:', createRes)
      throw new Error(createRes.message || '创建任务失败')
    }
    
    currentTaskId.value = createRes.data.taskId
    console.log('========================================')
    console.log('✅ 任务创建成功!')
    console.log('========================================')
    console.log('任务ID:', currentTaskId.value)
    console.log('初始状态:', createRes.data.status)
    
    taskProgress.value = 20
    ElMessage.success('任务创建成功，开始生成...')
    
    // 开始轮询任务状态
    console.log('========================================')
    console.log('【前端-步骤5】开始轮询任务状态')
    console.log('========================================')
    await pollTaskStatus(currentTaskId.value)
    
  } catch (err) {
    if (isUnmounted.value) return
    console.log('========================================')
    console.error('❌❌❌ 生成过程发生异常! ❌❌❌')
    console.log('========================================')
    console.error('错误类型:', err.name)
    console.error('错误信息:', err.message)
    console.error('错误堆栈:', err.stack)
    ElMessage.error('生成失败: ' + (err.message || '未知错误'))
    testResults.value = []
    generating.value = false
    stopPolling()
  }
}

const handleRegenerateTest = () => {
  ElMessageBox.confirm('确定要重新生成测试图片吗？', '确认', {
    type: 'info'
  }).then(() => {
    runGeneration()
  })
}

const handleDownload = (url) => {
  const link = document.createElement('a')
  link.href = url
  link.download = `test_${Date.now()}.jpg`
  link.click()
}

const handleApprove = (img) => {
  ElMessage.success('已采用此图片')
}

const handlePublish = async () => {
  if (!selectedConfig.value) {
    ElMessage.warning('请先选择AI配置')
    return
  }

  if (!testResults.value || testResults.value.length === 0) {
    ElMessageBox.confirm(
      '您还未测试生成效果，建议先测试后再发布。是否继续发布？',
      '确认发布',
      {
        confirmButtonText: '继续发布',
        cancelButtonText: '返回测试',
        type: 'warning'
      }
    ).then(() => {
      doPublish()
    }).catch(() => {
      // 用户取消
    })
  } else {
    await doPublish()
  }
}

const doPublish = async () => {
  if (isUnmounted.value) return
  
  // 检查是否选择了AI配置
  if (!selectedConfig.value) {
    ElMessage.error('请先选择AI配置')
    return
  }
  
  publishing.value = true
  
  try {
    console.log('🚀 === 开始发布 ===')
    console.log('套系信息:', props.packageInfo)
    console.log('📋 当前状态检查:')
    console.log('  selectedConfig.value:', selectedConfig.value)
    console.log('  currentConfigName.value:', currentConfigName.value)
    console.log('  generateMode.value:', generateMode.value)
    console.log('  generateCount.value:', generateCount.value)
    console.log('  aiParams:', aiParams)
    console.log('  testResults.value.length:', testResults.value.length)
    console.log('  publishOptions.enableImmediately:', publishOptions.enableImmediately)
    
    // 清理参数：处理图片类型
    const cleanedParams = {}
    currentConfigParams.value.forEach(param => {
      const value = aiParams[param.key]
      if (param.type === 'image') {
        // 图片类型：ImageUpload 组件返回数组
        // image字段：取第一个元素（用户照片，只能有一张）
        // image2等参考图字段：保存完整数组（可以有多张，每张生成一次）
        if (param.key === 'image') {
          // 用户照片只保存第一张
          if (Array.isArray(value) && value.length > 0) {
            cleanedParams[param.key] = value[0]
          } else {
            cleanedParams[param.key] = ''
          }
        } else {
          // 参考图（image2等）保存完整数组
          if (Array.isArray(value) && value.length > 0) {
            cleanedParams[param.key] = value // 保存完整数组
          } else {
            cleanedParams[param.key] = [] // 空值统一为空数组
          }
        }
      } else {
        cleanedParams[param.key] = value
      }
    })
    
    // 如果配置了 per-image 提示词列表（例如 Ark），一并写入 parameters.promptList
    if (Array.isArray(aiParams.promptList) && aiParams.promptList.length > 0) {
      cleanedParams.promptList = [...aiParams.promptList]
    }
    
    // 构建AI配置数据（匹配后端期望的字段名）
    const aiConfig = {
      aiConfigId: selectedConfig.value,    // 后端期望 aiConfigId
      parameters: cleanedParams,            // 后端期望 parameters（已清理）
      generateMode: generateMode.value,
      generateCount: generateCount.value,
      published: publishOptions.enableImmediately,
      tested: testResults.value.length > 0,
      publishedAt: new Date().toISOString()
    }
    
    console.log('📦 构建的AI配置数据:')
    console.log('  aiConfig:', aiConfig)
    console.log('  aiConfig JSON:', JSON.stringify(aiConfig, null, 2))
    
    // 调用发布API
    const { updatePackageAIConfig, publishPackageAIConfig } = await import('@/api/aiConfig')
    
    // 1. 更新套系AI配置
    const packageId = props.packageInfo._id || props.packageInfo.id
    console.log('套系ID:', packageId)
    
    const updateRes = await updatePackageAIConfig(packageId, aiConfig)
    if (isUnmounted.value) return
    
    if (!updateRes.success) {
      throw new Error(updateRes.message || '更新配置失败')
    }
    
    console.log('更新配置成功!')
    
    // 2. 如果启用了立即发布，则发布配置
    if (publishOptions.enableImmediately) {
      console.log('立即发布配置...')
      const publishRes = await publishPackageAIConfig(packageId)
      if (isUnmounted.value) return
      
      if (!publishRes.success) {
        throw new Error(publishRes.message || '发布失败')
      }
      console.log('发布成功!')
    }
    
    if (isUnmounted.value) return
    
    ElMessage.success('发布成功！套系AI配置已生效')
    visible.value = false
    emit('published', {
      packageId: packageId,
      aiConfig: aiConfig,
      options: publishOptions
    })
  } catch (err) {
    if (isUnmounted.value) return
    console.error('发布失败:', err)
    ElMessage.error('发布失败: ' + (err.message || '未知错误'))
  } finally {
    if (!isUnmounted.value) {
    publishing.value = false
    }
  }
}

// 重置状态
watch(visible, async (val) => {
  if (val) {
    // 打开对话框
    await nextTick()
    currentStep.value = 0
    selectedConfig.value = null
    testResults.value = []
    currentConfigParams.value = []
    currentConfigName.value = ''
    currentConfigProvider.value = ''
    
    // 重置测试参数
    Object.assign(testParams, {
      userPhoto: [],
      gender: 'female',
      style: 'realistic',
      scene: 'night',
      customPrompt: ''
    })
    
    // 打开对话框时加载AI配置
    loadAIProviders()
  } else {
    // 关闭对话框 - 停止所有正在进行的操作
    generating.value = false
    publishing.value = false
    loadingConfigs.value = false
  }
})

// 组件挂载时加载AI配置
onMounted(() => {
  loadAIProviders()
})

// 组件卸载前清理
onBeforeUnmount(() => {
  isUnmounted.value = true
  generating.value = false
  publishing.value = false
  loadingConfigs.value = false
  stopPolling() // 停止轮询
})
</script>

<style scoped>
.package-ai-config :deep(.el-dialog__body) {
  max-height: 70vh;
  overflow-y: auto;
  padding: 20px 20px 0;
}

.step-content {
  margin: 30px 0;
  min-height: 300px;
  max-height: 60vh;
  overflow-y: auto;
  padding-right: 10px;
}

.config-card {
  margin-bottom: 16px;
  cursor: pointer;
  transition: all 0.3s;
}

.config-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.config-card.selected {
  border: 2px solid #409EFF;
  box-shadow: 0 2px 12px 0 rgba(64, 158, 255, 0.3);
}

.test-result-item {
  margin-bottom: 20px;
}

.result-actions {
  margin-top: 10px;
  display: flex;
  gap: 10px;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 20px;
}

.flex-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>

