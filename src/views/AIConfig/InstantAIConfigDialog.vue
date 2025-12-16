<template>
  <el-dialog
    v-model="visible"
    title="即时生成AI配置与测试"
    width="1000px"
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
        description="为即时生成功能选择使用哪个AI配置"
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
        description="配置AI生成的技术参数（用户的照片和提示词将在小程序中输入，无需在此配置）"
        type="info"
        show-icon
        :closable="false"
        style="margin-bottom: 20px;"
      />

      <el-form :model="aiParams" label-width="120px">
        <el-form-item
          v-for="param in filteredConfigParams"
          :key="param.key"
          :label="param.label"
          :required="param.required"
        >
          <!-- 文本输入 -->
          <el-input
            v-if="param.type === 'text'"
            v-model="aiParams[param.key]"
            :placeholder="param.description"
          />

          <!-- 长文本 -->
          <el-input
            v-else-if="param.type === 'textarea'"
            v-model="aiParams[param.key]"
            type="textarea"
            :rows="6"
            :placeholder="param.description"
          />

          <!-- 图片上传（后台配置用） -->
          <div v-else-if="param.type === 'image'">
            <ImageUpload v-model="aiParams[param.key]" :limit="1" />
            <div style="margin-top: 8px; font-size: 12px; color: #909399;">
              {{ param.description }}（可选，用于提供额外参考）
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
            filterable
            allow-create
            default-first-option
            placeholder="选择或输入自定义值"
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

        <el-divider />

        <el-form-item label="生成数量">
          <el-input-number v-model="generateCount" :min="1" :max="10" />
          <span style="margin-left: 10px;">张</span>
        </el-form-item>

        <el-form-item label="超时时间">
          <el-input-number v-model="timeout" :min="30" :max="180" />
          <span style="margin-left: 10px;">秒</span>
        </el-form-item>
      </el-form>
    </div>

    <!-- 步骤3: 测试生成 -->
    <div v-if="currentStep === 2" class="step-content">
      <el-alert
        title="测试即时生成效果（可选）"
        description="上传照片并输入提示词，测试生成效果，确保满意后再发布。如果不需要测试，可直接点击【下一步】进入发布"
        type="info"
        show-icon
        :closable="false"
        style="margin-bottom: 20px;"
      />

      <el-card style="margin-bottom: 20px;">
        <template #header>
          <div class="flex-between">
            <span>测试参数</span>
            <el-button 
              type="primary" 
              @click="runGeneration" 
              :loading="generating" 
              :disabled="!testParams.userPhoto || testParams.userPhoto.length === 0 || !testParams.prompt"
            >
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
              上传一张人物/宠物照片作为底图
            </div>
          </el-form-item>

          <el-form-item label="测试服饰" required>
            <ImageUpload 
              v-model="testParams.clothingImage" 
              :limit="1" 
              :max-size="50"
              tip="支持 png 格式，透明底图"
            />
            <div style="font-size: 12px; color: #909399; margin-top: 8px;">
              上传一张服饰图片（透明底）
            </div>
          </el-form-item>

          <el-form-item label="生成提示词" required>
            <el-input 
              v-model="testParams.prompt" 
              type="textarea"
              :rows="4"
              placeholder="例如：将我变成唐朝武将，身穿战甲，手持长剑，气势磅礴"
            />
            <div style="font-size: 12px; color: #909399; margin-top: 8px;">
              描述你想要的生成效果，越详细越好（必填）
            </div>
          </el-form-item>

          <el-form-item label="性别">
            <el-radio-group v-model="testParams.gender">
              <el-radio value="male">男</el-radio>
              <el-radio value="female">女</el-radio>
            </el-radio-group>
          </el-form-item>

          <el-form-item label="风格">
            <el-select 
              v-model="testParams.style" 
              style="width: 200px;"
              filterable
              allow-create
              default-first-option
              placeholder="选择或输入自定义值"
            >
              <el-option label="写实" value="写实" />
              <el-option label="动漫" value="动漫" />
              <el-option label="油画" value="油画" />
              <el-option label="水彩" value="水彩" />
            </el-select>
          </el-form-item>

          <el-form-item label="场景">
            <el-select 
              v-model="testParams.scene" 
              style="width: 200px;"
              filterable
              allow-create
              default-first-option
              placeholder="选择或输入自定义值"
            >
              <el-option label="白天" value="白天" />
              <el-option label="夜晚" value="夜晚" />
              <el-option label="黄昏" value="黄昏" />
            </el-select>
          </el-form-item>

          <el-form-item label="主题">
            <el-input 
              v-model="testParams.theme" 
              placeholder="例如：大唐盛世、民国风情等"
            />
          </el-form-item>
          
          <el-alert 
            v-if="testParams.userPhoto && testParams.userPhoto.length > 0 && testParams.prompt" 
            type="success" 
            :closable="false"
            style="margin-top: 15px;"
          >
            <template #title>
              <span>照片和提示词已准备就绪，可以开始测试</span>
            </template>
          </el-alert>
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
                fit="cover" 
                :preview-src-list="testResults"
                :initial-index="index"
              />
            </div>
          </el-col>
        </el-row>
      </el-card>
    </div>

    <!-- 步骤4: 发布上线 -->
    <div v-if="currentStep === 3" class="step-content">
      <el-alert
        title="确认发布"
        description="确认配置无误后，即可发布到小程序（测试为可选步骤）"
        type="warning"
        show-icon
        :closable="false"
        style="margin-bottom: 20px;"
      />

      <el-card>
        <template #header>
          <span>发布摘要</span>
        </template>

        <el-descriptions :column="2" border>
          <el-descriptions-item label="AI配置">
            {{ currentConfigInfo?.name }}
          </el-descriptions-item>
          <el-descriptions-item label="生成数量">
            {{ generateCount }}张
          </el-descriptions-item>
          <el-descriptions-item label="超时时间">
            {{ timeout }}秒
          </el-descriptions-item>
          <el-descriptions-item label="测试状态">
            <el-tag v-if="testResults.length > 0" type="success">已测试</el-tag>
            <el-tag v-else type="info">未测试</el-tag>
          </el-descriptions-item>
          <el-descriptions-item v-if="testResults.length > 0" label="测试时间">
            {{ new Date().toLocaleString() }}
          </el-descriptions-item>
          <el-descriptions-item v-if="testResults.length > 0" label="生成耗时">
            {{ lastGenerateTime }}秒
          </el-descriptions-item>
        </el-descriptions>

        <el-divider />

        <div style="text-align: center;">
          <el-button type="primary" size="large" @click="handlePublish" :loading="publishing">
            <el-icon><Upload /></el-icon> 确认发布到小程序
          </el-button>
        </div>
      </el-card>
    </div>

    <template #footer>
      <div class="flex-between">
        <el-button @click="handleBack" v-if="currentStep > 0">上一步</el-button>
        <div style="flex: 1;"></div>
        <el-button @click="handleClose">取消</el-button>
        <el-button 
          type="primary" 
          @click="handleNext" 
          v-if="currentStep < 3"
          :disabled="!canGoNext"
        >
          下一步
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { MagicStick, Upload, Loading, CircleCheckFilled } from '@element-plus/icons-vue'
import ImageUpload from '@/components/ImageUpload.vue'
import { getAllAIProviders, createAITask, getAITask } from '@/api/aiConfig'

const props = defineProps({
  modelValue: Boolean
})

const emit = defineEmits(['update:modelValue', 'published'])

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const currentStep = ref(0)
const loadingConfigs = ref(false)
const aiConfigs = ref([])
const selectedConfig = ref(null)
const currentConfigInfo = ref(null)
const currentConfigParams = ref([])

const aiParams = ref({})
const generateCount = ref(4)
const timeout = ref(120)

const testParams = ref({
  userPhoto: [],
  clothingImage: [],
  prompt: '',
  gender: 'female',
  style: '写实',
  scene: '白天',
  theme: ''
})

const generating = ref(false)
const taskProgress = ref(0)
const taskStatus = ref('pending')
const testResults = ref([])
const lastGenerateTime = ref(0)
const currentTaskId = ref('')

const publishing = ref(false)

// 即时生成：排除的参数列表（image user_photo 由用户输入，prompt 现在开放配置作为模板）
const EXCLUDE_PARAMS = ['image', 'user_photo']

// 过滤配置参数：即时生成只显示技术参数，不显示用户输入的参数
const filteredConfigParams = computed(() => {
  return currentConfigParams.value.filter(param => !EXCLUDE_PARAMS.includes(param.key))
})

// 是否可以进入下一步
const canGoNext = computed(() => {
  if (currentStep.value === 0) return !!selectedConfig.value
  if (currentStep.value === 1) return true
  if (currentStep.value === 2) return true  // 测试步骤可选，不测试也能进入下一步
  return false
})

// 加载AI配置列表
const loadAIConfigs = async () => {
  loadingConfigs.value = true
  try {
    const res = await getAllAIProviders()
    if (res.success) {
      // 将 _id 映射为 id，便于前端使用
      aiConfigs.value = (res.data || []).map(config => ({
        ...config,
        id: config._id || config.id
      }))
    } else {
      ElMessage.error(res.message || '加载AI配置失败')
    }
  } catch (err) {
    console.error('加载AI配置失败:', err)
    ElMessage.error('加载AI配置失败')
  } finally {
    loadingConfigs.value = false
  }
}

// 选择AI配置
const selectConfig = (config) => {
  selectedConfig.value = config.id
  handleConfigSelect(config)
}

const handleConfigSelect = (config) => {
  currentConfigInfo.value = config
  currentConfigParams.value = config.parameters || []
  
  // 初始化参数默认值
  // 即时生成：排除用户输入的参数（prompt、image等）
  aiParams.value = {}
  
  currentConfigParams.value.forEach(param => {
    // 跳过用户输入的参数
    if (EXCLUDE_PARAMS.includes(param.key)) {
      return
    }
    
    if (param.defaultValue !== undefined) {
      // 如果是 image 类型且默认值是空字符串，转换为空数组
      if (param.type === 'image' && param.defaultValue === '') {
        aiParams.value[param.key] = []
      } else if (param.type === 'select') {
        // 对于 select 类型，需要验证 defaultValue 是否在 options 中
        const defaultValue = param.defaultValue
        const option = param.options?.find(opt => {
          const optValue = typeof opt === 'string' ? opt : opt.value
          return optValue === defaultValue
        })
        
        if (option) {
          // 找到了匹配的选项，使用纯净的 value
          aiParams.value[param.key] = typeof option === 'string' ? option : option.value
        } else {
          // 没找到匹配项，可能是脏数据，尝试提取纯净值
          console.warn(`⚠️ [handleConfigSelect] 参数 ${param.key} 的 defaultValue "${defaultValue}" 不在选项列表中，尝试清洗...`)
          const cleanMatch = String(defaultValue).match(/^([\d\*xk]+)/i)
          if (cleanMatch) {
            const cleanValue = cleanMatch[1].toLowerCase().replace('x', '*')
            console.log(`🧹 [handleConfigSelect] 清洗 ${param.key}: "${defaultValue}" -> "${cleanValue}"`)
            aiParams.value[param.key] = cleanValue
          } else {
            // 提取失败，使用第一个选项的 value 作为兜底
            const firstOption = param.options?.[0]
            const fallbackValue = firstOption ? (typeof firstOption === 'string' ? firstOption : firstOption.value) : defaultValue
            console.warn(`⚠️ [handleConfigSelect] 无法清洗 ${param.key}，使用第一个选项: ${fallbackValue}`)
            aiParams.value[param.key] = fallbackValue
          }
        }
      } else {
        aiParams.value[param.key] = param.defaultValue
      }
    } else if (param.type === 'image') {
      // image 类型参数必须初始化为数组
      aiParams.value[param.key] = []
    }
  })
}

// 运行生成测试
const runGeneration = async () => {
  if (!testParams.value.userPhoto || testParams.value.userPhoto.length === 0) {
    ElMessage.warning('请先上传测试照片')
    return
  }
  
  if (!testParams.value.prompt) {
    ElMessage.warning('请输入生成提示词')
    return
  }

  generating.value = true
  taskProgress.value = 0
  taskStatus.value = 'pending'
  testResults.value = []

  try {
    console.log('========================================')
    console.log('【前端-步骤1】准备测试参数')
    console.log('========================================')
    console.log('AI配置ID:', selectedConfig.value)
    console.log('测试照片:', testParams.value.userPhoto)
    console.log('提示词:', testParams.value.prompt)

    // 获取照片URL
    let userPhotoUrl = testParams.value.userPhoto[0]
    let clothingImageUrl = testParams.value.clothingImage && testParams.value.clothingImage.length > 0 ? testParams.value.clothingImage[0] : ''
    
    console.log('测试照片URL:', userPhotoUrl)
    console.log('服饰图片URL:', clothingImageUrl)

    // 如果是Blob URL，先上传到云存储
    const { uploadTestImage } = await import('@/api/aiConfig')
    
    // 1. 上传主图
    if (userPhotoUrl.startsWith('blob:')) {
      console.log('检测到主图Blob URL，需要上传...')
      ElMessage.info('正在上传测试图片...')
      try {
        const response = await fetch(userPhotoUrl)
        const blob = await response.blob()
        const file = new File([blob], 'test-photo.jpg', { type: blob.type })
        const uploadRes = await uploadTestImage(file, 'test-photo.jpg')
        if (uploadRes.success && uploadRes.data) {
          userPhotoUrl = uploadRes.data.tempFileURL
        } else {
          throw new Error(uploadRes.message || '图片上传失败')
        }
      } catch (uploadErr) {
        throw new Error('主图上传失败: ' + uploadErr.message)
      }
    }

    // 2. 上传服饰图
    if (clothingImageUrl && clothingImageUrl.startsWith('blob:')) {
      console.log('检测到服饰图Blob URL，需要上传...')
      try {
        const response = await fetch(clothingImageUrl)
        const blob = await response.blob()
        const file = new File([blob], 'test-clothing.png', { type: blob.type })
        const uploadRes = await uploadTestImage(file, 'test-clothing.png')
        if (uploadRes.success && uploadRes.data) {
          clothingImageUrl = uploadRes.data.tempFileURL
        } else {
          throw new Error(uploadRes.message || '服饰图上传失败')
        }
      } catch (uploadErr) {
        throw new Error('服饰图上传失败: ' + uploadErr.message)
      }
    }

    taskProgress.value = 10

    // 构建测试数据（参考套系测试）
    const testData = {}
    
    // 遍历所有配置参数
    for (const param of currentConfigParams.value) {
      let value = aiParams.value[param.key]
      
      if (param.type === 'image') {
        // 图片类型参数
        if (param.key === 'image') {
          // image 参数使用用户上传的照片
          testData[param.key] = userPhotoUrl
        } else if (Array.isArray(value) && value.length > 0) {
          // 其他图片参数（如image2, image3）使用配置的图片
          testData[param.key] = value[0]
        }
      } else if (param.type === 'textarea' && typeof value === 'string') {
        // 文本类型：替换变量
        testData[param.key] = value
          .replace(/\{prompt\}/g, testParams.value.prompt)
          .replace(/\{gender\}/g, testParams.value.gender === 'male' ? '男' : '女')
          .replace(/\{style\}/g, testParams.value.style)
          .replace(/\{scene\}/g, testParams.value.scene)
          .replace(/\{theme\}/g, testParams.value.theme || '即时生成')
      } else {
        testData[param.key] = value
      }
    }
    
    // 添加提示词（即时生成特有）
    testData.prompt = testParams.value.prompt
    
    // 添加用户照片和服饰图
    testData.userPhoto = userPhotoUrl
    testData.clothingImage = clothingImageUrl

    console.log('========================================')
    console.log('【前端-步骤3】最终测试参数')
    console.log('========================================')
    console.log('测试数据:', JSON.stringify(testData, null, 2))

    taskProgress.value = 15

    const startTime = Date.now()

    // 创建异步任务
    console.log('========================================')
    console.log('【前端-步骤4】创建异步任务')
    console.log('========================================')
    console.log('任务类型: test_instant_generation')
    console.log('AI配置ID:', selectedConfig.value)
    
    ElMessage.info('正在创建生成任务...')
    const createRes = await createAITask(
      'test_instant_generation',
      selectedConfig.value,
      testData,
      'admin'
    )

    console.log('创建任务响应:', createRes)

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

    console.log('========================================')
    console.log('【前端-步骤5】轮询任务状态')
    console.log('========================================')

    // 轮询任务状态
    let pollCount = 0
    const maxPolls = 60 // 最多轮询60次

    const pollTask = async () => {
      if (!generating.value) return

      pollCount++
      console.log(`⏰ 第${pollCount}次查询任务状态 (${new Date().toLocaleTimeString()})`)

      try {
        const taskRes = await getAITask(currentTaskId.value)

        if (!taskRes.success || !taskRes.data) {
          console.error('  ❌ 查询任务失败:', taskRes.message)
          throw new Error(taskRes.message || '查询任务失败')
        }

        const task = taskRes.data
        console.log(`  ← 状态: ${task.status}, 进度: ${task.progress}%`)

        taskStatus.value = task.status
        taskProgress.value = task.progress || 0

        if (task.status === 'completed') {
          console.log('========================================')
          console.log('✅✅✅ 任务完成! ✅✅✅')
          console.log('========================================')
          console.log('任务ID:', currentTaskId.value)
          console.log('总耗时:', task.duration, 'ms')
          console.log('结果:', task.result)
          
          generating.value = false
          
          if (task.result && task.result.images) {
            testResults.value = task.result.images
            lastGenerateTime.value = task.result.duration || Math.floor((Date.now() - startTime) / 1000)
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
          console.log('========================================')
          console.log('❌❌❌ 任务失败! ❌❌❌')
          console.log('========================================')
          console.log('任务ID:', currentTaskId.value)
          console.log('错误信息:', task.error)
          
          generating.value = false
          
          const errorMsg = task.error || '生成失败'
          console.error('任务失败详情:', task.error)
          ElMessage.error('生成失败: ' + errorMsg)
          testResults.value = []
        } else if (pollCount >= maxPolls) {
          console.error('❌ 轮询超时')
          throw new Error('任务超时，请稍后重试')
        } else {
          // 继续轮询
          console.log('  ⏳ 继续轮询...')
          setTimeout(pollTask, 2000)
        }
      } catch (err) {
        console.error('❌ 查询任务状态失败:', err)
        generating.value = false
        taskStatus.value = 'failed'
        taskProgress.value = 0
        ElMessage.error(err.message || '查询任务失败')
      }
    }

    // 开始轮询
    setTimeout(pollTask, 2000)

  } catch (err) {
    console.log('========================================')
    console.error('❌❌❌ 生成过程发生异常! ❌❌❌')
    console.log('========================================')
    console.error('错误类型:', err.name)
    console.error('错误信息:', err.message)
    console.error('错误堆栈:', err.stack)
    ElMessage.error('生成失败: ' + (err.message || '未知错误'))
    testResults.value = []
    generating.value = false
    taskStatus.value = 'failed'
    taskProgress.value = 0
  }
}

// 重新生成
const handleRegenerateTest = () => {
  testResults.value = []
  runGeneration()
}

// 发布配置
const handlePublish = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要发布即时生成配置到小程序吗？发布后用户即可使用即时生成功能。',
      '确认发布',
      {
        confirmButtonText: '确定发布',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    publishing.value = true

    // 调用发布API
    const { callCloudFunction } = await import('@/api/cloudFunction')
    await callCloudFunction('adminTools', {
      action: 'publishInstantConfig'
    })

    ElMessage.success('发布成功！')
    emit('published')
    handleClose()

  } catch (err) {
    if (err !== 'cancel') {
      console.error('发布失败:', err)
      ElMessage.error(err.message || '发布失败')
    }
  } finally {
    publishing.value = false
  }
}

// 步骤控制
const handleNext = async () => {
  if (!canGoNext.value) return
  
  // 从步骤2（配置参数）进入步骤3（测试）时，保存配置到数据库
  if (currentStep.value === 1) {
    try {
      // 清理参数：只保存技术参数，排除用户输入的参数
      const cleanedParams = {}
      
      console.log('--- Debug: Start Saving Instant Config ---')
      console.log('Original AI Params:', JSON.parse(JSON.stringify(aiParams.value)))

      currentConfigParams.value.forEach(param => {
        // 对于被排除的参数（通常是动态输入的参数），写入特定的占位符
        if (EXCLUDE_PARAMS.includes(param.key)) {
          if (param.key === 'image' || param.key === 'user_photo') {
             cleanedParams[param.key] = '{userPhoto}'
          }
          return
        }
        
        const value = aiParams.value[param.key]
        console.log(`Processing param [${param.key}]:`, value, 'Type:', param.type)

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
      
      console.log('Cleaned Params to Save:', JSON.parse(JSON.stringify(cleanedParams)))
      
      const { callCloudFunction } = await import('@/api/cloudFunction')
      await callCloudFunction('adminTools', {
        action: 'saveInstantAIConfig',
        configData: {
          providerId: selectedConfig.value,
          params: cleanedParams,
          generateCount: generateCount.value,
          timeout: timeout.value,
          enabled: true,
          published: false,
          tested: false
        }
      })
      
      // 更新本地参数为清理后的参数
      aiParams.value = cleanedParams
      
      ElMessage.success('配置已保存')
    } catch (err) {
      console.error('保存配置失败:', err)
      ElMessage.error('保存配置失败')
      return
    }
  }
  
  currentStep.value++
}

const handleBack = () => {
  if (currentStep.value > 0) {
    currentStep.value--
  }
}

const handleClose = () => {
  visible.value = false
  currentStep.value = 0
  selectedConfig.value = null
  testResults.value = []
  generating.value = false
}

// 加载已有配置
const loadExistingConfig = async () => {
  try {
    const { callCloudFunction } = await import('@/api/cloudFunction')
    const res = await callCloudFunction('adminTools', {
      action: 'getInstantAIConfig'
    })
    
    if (res.data) {
      const config = res.data
      
      // 选中已配置的AI服务商
      selectedConfig.value = config.providerId
      
      // 加载配置参数
      if (config.params) {
        aiParams.value = { ...config.params }
      }
      
      // 加载基本设置
      generateCount.value = config.generateCount || 4
      timeout.value = config.timeout || 120
      
      // 选中配置后，加载该配置的详细信息
      const selectedConfigInfo = aiConfigs.value.find(c => c.id === config.providerId)
      if (selectedConfigInfo) {
        // 先初始化默认值（从 AI Provider 配置中读取，应该是干净的）
        handleConfigSelect(selectedConfigInfo)
        
        // 然后用已保存的值覆盖（但需要清洗脏数据）
        if (config.params) {
          console.log('--- Debug: Loading Existing Config ---')
          console.log('Saved params from DB:', JSON.parse(JSON.stringify(config.params)))
          
          Object.keys(config.params).forEach(key => {
            // 跳过用户输入的参数
            if (EXCLUDE_PARAMS.includes(key)) {
              return
            }
            
            const param = selectedConfigInfo.parameters?.find(p => p.key === key)
            const savedValue = config.params[key]
            
            if (param && param.type === 'image') {
              // 如果是空字符串，转换为空数组
              if (savedValue === '' || !Array.isArray(savedValue)) {
                aiParams.value[key] = []
              } else {
                aiParams.value[key] = savedValue
              }
            } else if (param && param.type === 'select') {
              // 对于 select 类型，需要验证值是否在 options 中
              const option = param.options?.find(opt => {
                const optValue = typeof opt === 'string' ? opt : opt.value
                return optValue === savedValue
              })
              
              if (option) {
                // 找到了匹配的选项，使用纯净的 value
                const cleanValue = typeof option === 'string' ? option : option.value
                console.log(`✅ 参数 ${key}: 找到匹配选项，使用纯净值: "${cleanValue}"`)
                aiParams.value[key] = cleanValue
              } else {
                // 没找到匹配项，可能是脏数据，尝试提取纯净值
                console.warn(`⚠️ 参数 ${key} 的值 "${savedValue}" 不在选项列表中，尝试清洗...`)
                // 尝试从脏数据中提取纯净值（例如：从 "1024*1024 (1:1 方形)" 提取 "1024*1024"）
                const cleanMatch = String(savedValue).match(/^([\d\*xk]+)/i)
                if (cleanMatch) {
                  const cleanValue = cleanMatch[1].toLowerCase().replace('x', '*')
                  console.log(`🧹 清洗 ${key}: "${savedValue}" -> "${cleanValue}"`)
                  aiParams.value[key] = cleanValue
                } else {
                  // 提取失败，使用默认值
                  console.warn(`⚠️ 无法清洗 ${key}，使用默认值: ${param.defaultValue}`)
                  aiParams.value[key] = param.defaultValue
                }
              }
            } else {
              // 其他类型直接使用保存的值
              aiParams.value[key] = savedValue
            }
          })
          
          console.log('Final aiParams after loading:', JSON.parse(JSON.stringify(aiParams.value)))
        }
      }
    }
  } catch (err) {
    console.error('加载已有配置失败:', err)
  }
}

// 监听对话框打开
watch(visible, async (val) => {
  if (val) {
    await loadAIConfigs()
    await loadExistingConfig()
  }
})
</script>

<style scoped>
.step-content {
  margin-top: 30px;
  min-height: 400px;
}

.config-card {
  margin-bottom: 15px;
  transition: all 0.3s;
}

.config-card:hover {
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.config-card.selected {
  border: 2px solid #409EFF;
  box-shadow: 0 2px 12px 0 rgba(64, 158, 255, 0.3);
}

.flex-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.test-result-item {
  margin-bottom: 15px;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s;
}

.test-result-item:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.test-result-item :deep(.el-image) {
  width: 100%;
  height: 200px;
  display: block;
}
</style>

