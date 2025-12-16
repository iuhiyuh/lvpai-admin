<template>
  <div class="provider-templates">
    <el-card>
      <template #header>
        <div class="card-header flex-between">
          <span>AI服务商模板配置</span>
          <el-button type="primary" @click="handleAddProvider">
            <el-icon><Plus /></el-icon> 添加服务商配置
          </el-button>
        </div>
      </template>

      <el-table :data="providerTemplates" stripe>
        <el-table-column prop="name" label="服务商名称" width="180" />
        <el-table-column prop="provider" label="类型" width="150">
          <template #default="{ row }">
            <el-tag :type="getProviderType(row.provider)">{{ row.provider }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="支持的参数" width="400">
          <template #default="{ row }">
            <el-space wrap>
              <el-tag v-for="param in row.parameters" :key="param.key" size="small">
                {{ param.label }}
                <el-icon v-if="param.required"><StarFilled /></el-icon>
              </el-tag>
            </el-space>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.enabled" type="success">启用</el-tag>
            <el-tag v-else type="info">禁用</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button size="small" type="primary" @click="handleTest(row)">测试</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 配置对话框 -->
    <el-dialog
      v-model="configDialog.visible"
      :title="configDialog.isEdit ? '编辑服务商配置' : '添加服务商配置'"
      width="900px"
      destroy-on-close
    >
      <el-form :model="configDialog.form" label-width="120px">
        <el-form-item label="服务商名称" required>
          <el-input v-model="configDialog.form.name" placeholder="例如：通义万相-人物写真" />
        </el-form-item>

        <el-form-item label="服务商类型" required>
          <el-select 
            v-model="configDialog.form.provider" 
            style="width: 300px;" 
            @change="handleProviderChange"
            filterable
            allow-create
            default-first-option
            placeholder="选择或输入服务商类型"
          >
            <el-option label="方舟 Ark (volc-ark)" value="volc-ark" />
            <el-option label="硅基流动 (siliconflow)" value="siliconflow" />
            <el-option label="通义万相 (tongyi)" value="tongyi" />
            <el-option label="Stable Diffusion (stable-diffusion)" value="stable-diffusion" />
            <el-option label="Midjourney (midjourney)" value="midjourney" />
            <el-option label="ControlNet (controlnet)" value="controlnet" />
            <el-option label="ComfyUI (comfyui)" value="comfyui" />
            <el-option label="DALL-E (dalle)" value="dalle" />
            <el-option label="文心一格 (wenxin)" value="wenxin" />
            <el-option label="自定义 (custom)" value="custom" />
          </el-select>
          <div style="margin-top: 8px; font-size: 12px; color: #909399;">
            💡 可以选择预设服务商，或直接输入自定义类型（如：your-ai-service）
          </div>
        </el-form-item>

        <el-divider content-position="left">API配置</el-divider>

        <el-form-item label="API接口地址" required>
          <el-input
            v-model="configDialog.form.endpoint"
            placeholder="https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis"
          />
        </el-form-item>

        <el-form-item label="请求方法">
          <el-radio-group v-model="configDialog.form.method">
            <el-radio value="POST">POST</el-radio>
            <el-radio value="GET">GET</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="认证方式">
          <el-select v-model="configDialog.form.authType" style="width: 200px;">
            <el-option label="API Key (Header)" value="header" />
            <el-option label="Bearer Token" value="bearer" />
            <el-option label="Basic Auth" value="basic" />
            <el-option label="Query参数" value="query" />
            <el-option label="无认证" value="none" />
          </el-select>
        </el-form-item>

        <el-divider content-position="left">参数配置</el-divider>

        <div style="margin-bottom: 20px;">
          <el-button size="small" @click="handleAddParameter">
            <el-icon><Plus /></el-icon> 添加参数
          </el-button>
        </div>

        <el-table :data="configDialog.form.parameters" border style="margin-bottom: 20px;">
          <el-table-column label="参数名称" width="150">
            <template #default="{ row, $index }">
              <el-input v-model="row.key" placeholder="例如: prompt" size="small" />
            </template>
          </el-table-column>
          
          <el-table-column label="显示名称" width="120">
            <template #default="{ row }">
              <el-input v-model="row.label" placeholder="提示词" size="small" />
            </template>
          </el-table-column>

          <el-table-column label="类型" width="120">
            <template #default="{ row }">
              <el-select v-model="row.type" size="small" style="width: 100%;">
                <el-option label="文本" value="text" />
                <el-option label="长文本" value="textarea" />
                <el-option label="图片" value="image" />
                <el-option label="数字" value="number" />
                <el-option label="选择器" value="select" />
                <el-option label="开关" value="switch" />
                <el-option label="滑块" value="slider" />
              </el-select>
            </template>
          </el-table-column>

          <el-table-column label="默认值" width="160">
            <template #default="{ row }">
              <!-- 根据参数类型选择合适的默认值编辑控件，避免类型不匹配 -->
              <!-- 文本 / 长文本 默认仍用输入框 -->
              <el-input
                v-if="row.type === 'text' || row.type === 'textarea' || !row.type"
                v-model="row.defaultValue"
                size="small"
              />
              <!-- 数字默认值 -->
              <el-input-number
                v-else-if="row.type === 'number'"
                v-model="row.defaultValue"
                size="small"
                :min="row.min ?? 0"
                :max="row.max ?? 9999"
                style="width: 100%;"
              />
              <!-- 选择器默认值 -->
              <el-select
                v-else-if="row.type === 'select'"
                v-model="row.defaultValue"
                size="small"
                style="width: 100%;"
                clearable
                filterable
                allow-create
                default-first-option
                placeholder="选择或输入自定义值"
              >
                <el-option
                  v-for="(opt, idx) in row.options || []"
                  :key="idx"
                  :label="typeof opt === 'string' ? opt : opt.label"
                  :value="typeof opt === 'string' ? opt : opt.value"
                />
              </el-select>
              <!-- 开关类型默认值：使用 ElSwitch，避免传 boolean 给 ElInput -->
              <el-switch
                v-else-if="row.type === 'switch'"
                v-model="row.defaultValue"
                size="small"
              />
              <!-- 其他类型兜底为输入框（转成字符串） -->
              <el-input
                v-else
                v-model="row.defaultValue"
                size="small"
              />
            </template>
          </el-table-column>

          <el-table-column label="必填" width="80" align="center">
            <template #default="{ row }">
              <el-checkbox v-model="row.required" />
            </template>
          </el-table-column>

          <el-table-column label="描述" width="180">
            <template #default="{ row }">
              <el-input v-model="row.description" placeholder="参数说明" size="small" />
            </template>
          </el-table-column>

          <el-table-column label="操作" width="80" fixed="right">
            <template #default="{ $index }">
              <el-button
                size="small"
                type="danger"
                text
                @click="handleRemoveParameter($index)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <el-divider content-position="left">返回数据解析</el-divider>

        <el-form-item label="图片URL路径">
          <el-input
            v-model="configDialog.form.responseImagePath"
            placeholder="例如: data.images[0].url 或 result.output.image_url"
          />
          <div style="margin-top: 8px; color: #909399; font-size: 12px;">
            使用JSONPath格式，支持数组访问
          </div>
        </el-form-item>

        <el-form-item label="错误信息路径">
          <el-input
            v-model="configDialog.form.responseErrorPath"
            placeholder="例如: error.message 或 msg"
          />
        </el-form-item>

        <el-divider content-position="left">高级配置</el-divider>

        <el-form-item label="超时时间">
          <el-input-number v-model="configDialog.form.timeout" :min="30" :max="600" />
          <span style="margin-left: 10px;">秒</span>
        </el-form-item>

        <el-form-item label="重试次数">
          <el-input-number v-model="configDialog.form.retryTimes" :min="0" :max="5" />
        </el-form-item>

        <el-form-item label="启用状态">
          <el-switch v-model="configDialog.form.enabled" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="configDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="handleSave">保存配置</el-button>
      </template>
    </el-dialog>

    <!-- 测试对话框 -->
    <el-dialog v-model="testDialog.visible" title="测试API配置" width="800px">
      <el-form :model="testDialog.form" label-width="120px">
        <el-form-item
          v-for="param in testDialog.parameters"
          :key="param.key"
          :label="param.label"
          :required="param.required"
        >
          <!-- 文本输入 -->
          <el-input
            v-if="param.type === 'text'"
            v-model="testDialog.form[param.key]"
            :placeholder="param.description"
          />
          
          <!-- 长文本 -->
          <el-input
            v-else-if="param.type === 'textarea'"
            v-model="testDialog.form[param.key]"
            type="textarea"
            :rows="4"
            :placeholder="param.description"
          />
          
          <!-- 图片上传 -->
          <ImageUpload
            v-else-if="param.type === 'image'"
            v-model="testDialog.form[param.key]"
            :limit="1"
          />
          
          <!-- 数字 -->
          <el-input-number
            v-else-if="param.type === 'number'"
            v-model="testDialog.form[param.key]"
            :min="param.min || 0"
            :max="param.max || 100"
          />
          
          <!-- 选择器 -->
          <el-select
            v-else-if="param.type === 'select'"
            v-model="testDialog.form[param.key]"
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
            v-model="testDialog.form[param.key]"
          />
        </el-form-item>
      </el-form>

      <div v-if="testDialog.result" style="margin-top: 20px;">
        <el-divider content-position="left">测试结果</el-divider>
        <el-alert
          v-if="testDialog.result.success"
          title="测试成功"
          type="success"
          :closable="false"
        />
        <el-alert
          v-else
          :title="'测试失败: ' + testDialog.result.error"
          type="error"
          :closable="false"
        />
        
        <div v-if="testDialog.result.images" style="margin-top: 20px;">
          <el-image
            v-for="(img, index) in testDialog.result.images"
            :key="index"
            :src="img"
            style="width: 200px; height: 200px; margin-right: 10px;"
            fit="cover"
            :preview-src-list="testDialog.result.images"
          />
        </div>
      </div>

      <template #footer>
        <el-button @click="testDialog.visible = false">关闭</el-button>
        <el-button type="primary" @click="runTest" :loading="testDialog.loading">
          开始测试
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import ImageUpload from '@/components/ImageUpload.vue'
import {
  getAllAIProviders,
  createAIProvider,
  updateAIProvider,
  deleteAIProvider,
  testAIProvider
} from '@/api/aiConfig'

const loading = ref(false)
const providerTemplates = ref([])

const configDialog = reactive({
  visible: false,
  isEdit: false,
  form: {
    name: '',
    provider: 'tongyi',
    endpoint: '',
    method: 'POST',
    authType: 'header',
    parameters: [],
    responseImagePath: '',
    responseErrorPath: '',
    timeout: 120,
    retryTimes: 3,
    enabled: true
  }
})

const testDialog = reactive({
  visible: false,
  loading: false,
  parameters: [],
  form: {},
  result: null,
  currentProviderId: null
})

const getProviderType = (provider) => {
  const types = {
    siliconflow: 'primary',
    tongyi: 'success',
    'volc-ark': 'success',
    'stable-diffusion': 'primary',
    midjourney: 'warning',
    controlnet: 'danger',
    comfyui: 'info'
  }
  return types[provider] || ''
}

const handleAddProvider = () => {
  configDialog.form = {
    name: '',
    provider: 'tongyi',
    endpoint: '',
    method: 'POST',
    authType: 'header',
    parameters: [
      { key: 'prompt', label: '提示词', type: 'textarea', required: true, defaultValue: '', description: '图片生成提示词' }
    ],
    responseImagePath: 'output.results[0].url',
    responseErrorPath: 'message',
    timeout: 120,
    retryTimes: 3,
    enabled: true
  }
  configDialog.isEdit = false
  configDialog.visible = true
}

const handleEdit = (row) => {
  configDialog.form = JSON.parse(JSON.stringify(row))
  configDialog.isEdit = true
  configDialog.visible = true
}

const handleProviderChange = (provider) => {
  // 根据不同服务商预填充默认参数
  const presets = {
    'volc-ark': {
      endpoint: 'https://ark.cn-beijing.volces.com/api/v3/images/generations',
      authType: 'bearer',
      parameters: [
        { key: 'model', label: '模型', type: 'text', required: true, defaultValue: 'doubao-seedream-4-0-250828', description: '方舟模型名称，例如 doubao-seedream-4-0-250828' },
        { key: 'prompt', label: '提示词', type: 'textarea', required: true, defaultValue: '请为第一张图的宠物，穿上第二张图的衣服，背景替换为{scene}，请不要将第二张图的多余内容带入到第一张图中，比例固定为3:4。', description: '图像生成提示词，支持根据套系主题配置变量' },
        { key: 'image', label: '主图（用户照片）', type: 'image', required: true, defaultValue: '', description: '用户上传的主照片，业务层会自动使用 userPhoto 填充' },
        { 
          key: 'size', 
          label: '图片尺寸', 
          type: 'select', 
          required: false, 
          defaultValue: '2k', 
          description: '方舟 size 参数，例如 2k 或具体分辨率', 
          options: [
            { label: '2k (自适应)', value: '2k' },
            { label: '1024x1024 (1:1 方形)', value: '1024*1024' },
            { label: '960x1280 (3:4 竖屏)', value: '960*1280' },
            { label: '1280x720 (16:9 横屏)', value: '1280*720' },
            { label: '512x768 (3:4 小图)', value: '512*768' },
            { label: '768x512 (16:9 小图)', value: '768*512' }
          ] 
        },
        { key: 'sequential_image_generation', label: '顺序生成模式', type: 'text', required: false, defaultValue: 'disabled', description: '是否开启顺序生成，默认 disabled' },
        { key: 'watermark', label: '开启水印', type: 'switch', required: false, defaultValue: false, description: '是否开启方舟自带水印，通常关闭，使用小程序自家水印' }
      ],
      responseImagePath: 'data[0].url',
      responseErrorPath: 'message',
      timeout: 120
    },
    siliconflow: {
      endpoint: 'https://api.siliconflow.cn/v1/images/generations',
      authType: 'bearer',
      parameters: [
        { key: 'model', label: '模型', type: 'text', required: true, defaultValue: 'black-forest-labs/FLUX.1-schnell', description: 'AI模型名称' },
        { key: 'prompt', label: '提示词', type: 'textarea', required: true, defaultValue: '', description: '图像生成提示词，支持变量' },
        { key: 'negative_prompt', label: '负面提示词', type: 'textarea', required: false, defaultValue: '', description: '不希望出现的内容' },
        { key: 'image_size', label: '图片尺寸', type: 'text', required: false, defaultValue: '1024x1024', description: '如：1024x1024, 1280x720' },
        { key: 'batch_size', label: '生成数量', type: 'number', required: false, defaultValue: 1, description: '一次生成的图片数量' },
        { key: 'num_inference_steps', label: '推理步数', type: 'number', required: false, defaultValue: 20, description: '越高质量越好' },
        { key: 'guidance_scale', label: '引导比例', type: 'number', required: false, defaultValue: 7.5, description: '提示词引导强度' },
        { key: 'seed', label: '随机种子', type: 'number', required: false, defaultValue: null, description: '固定种子可复现' }
      ],
      responseImagePath: 'images[0].url',
      responseErrorPath: 'message',
      timeout: 120
    },
    tongyi: {
      endpoint: 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis',
      parameters: [
        { key: 'prompt', label: '提示词', type: 'textarea', required: true },
        { key: 'negative_prompt', label: '负面提示词', type: 'textarea', required: false },
        { key: 'n', label: '生成数量', type: 'number', defaultValue: 1 }
      ],
      responseImagePath: 'output.results[0].url'
    },
    'stable-diffusion': {
      endpoint: 'http://localhost:7860/sdapi/v1/txt2img',
      parameters: [
        { key: 'prompt', label: '提示词', type: 'textarea', required: true },
        { key: 'negative_prompt', label: '负面提示词', type: 'textarea', required: false },
        { key: 'steps', label: '步数', type: 'number', defaultValue: 20 },
        { key: 'cfg_scale', label: 'CFG Scale', type: 'number', defaultValue: 7 }
      ],
      responseImagePath: 'images[0]'
    },
    controlnet: {
      endpoint: 'http://localhost:7860/sdapi/v1/txt2img',
      parameters: [
        { key: 'prompt', label: '提示词', type: 'textarea', required: true },
        { key: 'negative_prompt', label: '负面提示词', type: 'textarea', required: false },
        { key: 'reference_image', label: '参考图', type: 'image', required: true },
        { key: 'controlnet_model', label: 'ControlNet模型', type: 'select', defaultValue: 'control_v11p_sd15_canny' }
      ],
      responseImagePath: 'images[0]'
    }
  }

  if (presets[provider]) {
    Object.assign(configDialog.form, presets[provider])
  }
}

const handleAddParameter = () => {
  configDialog.form.parameters.push({
    key: '',
    label: '',
    type: 'text',
    defaultValue: '',
    required: false,
    description: ''
  })
}

const handleRemoveParameter = (index) => {
  configDialog.form.parameters.splice(index, 1)
}

const handleSave = async () => {
  if (!configDialog.form.name || !configDialog.form.endpoint) {
    ElMessage.warning('请填写必填项')
    return
  }

  try {
    let res
    if (configDialog.isEdit) {
      res = await updateAIProvider(configDialog.form._id, configDialog.form)
    } else {
      res = await createAIProvider(configDialog.form)
    }
    
    if (res.success) {
      ElMessage.success(configDialog.isEdit ? '更新成功' : '创建成功')
      configDialog.visible = false
      await loadProviders()
  } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (err) {
    console.error('保存失败:', err)
    ElMessage.error('保存失败')
  }
}

const handleTest = (row) => {
  testDialog.currentProviderId = row._id
  testDialog.parameters = row.parameters || []
  testDialog.form = {}
  
  // 填充默认值
  testDialog.parameters.forEach(param => {
    testDialog.form[param.key] = param.defaultValue || param.default || ''
  })
  
  testDialog.result = null
  testDialog.visible = true
}

const runTest = async () => {
  testDialog.loading = true
  
  try {
    const res = await testAIProvider(testDialog.currentProviderId, testDialog.form)
    if (res.success && res.data) {
    testDialog.result = {
      success: true,
        message: res.data.message || '测试成功',
        details: res.data.details
    }
    ElMessage.success('测试成功')
    } else {
      testDialog.result = {
        success: false,
        error: res.message || '测试失败'
      }
      ElMessage.error('测试失败')
    }
  } catch (err) {
    console.error('测试失败:', err)
    testDialog.result = {
      success: false,
      error: err.message || '测试失败'
    }
    ElMessage.error('测试失败')
  } finally {
    testDialog.loading = false
  }
}

// 加载AI服务商列表
const loadProviders = async () => {
  loading.value = true
  try {
    const res = await getAllAIProviders()
    if (res.success && res.data) {
      providerTemplates.value = res.data
    } else {
      ElMessage.error(res.message || '加载失败')
    }
  } catch (err) {
    console.error('加载AI服务商配置失败:', err)
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

// 初始化
onMounted(() => {
  loadProviders()
})
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>

