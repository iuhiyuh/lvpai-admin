/**
 * 数据导出工具
 */

/**
 * 导出为Excel
 * @param {Array} data - 数据数组
 * @param {string} filename - 文件名
 * @param {Array} columns - 列配置 [{label: '列名', key: '字段名'}]
 */
export const exportToExcel = (data, filename, columns) => {
  // 简化版：导出为CSV格式
  if (!data || data.length === 0) {
    return
  }

  // 构建CSV内容
  let csvContent = '\uFEFF' // UTF-8 BOM
  
  // 表头
  const headers = columns.map(col => col.label).join(',')
  csvContent += headers + '\n'
  
  // 数据行
  data.forEach(row => {
    const values = columns.map(col => {
      let value = row[col.key]
      
      // 格式化处理
      if (col.formatter) {
        value = col.formatter(value, row)
      }
      
      // 处理包含逗号的值
      if (typeof value === 'string' && value.includes(',')) {
        value = `"${value}"`
      }
      
      return value || ''
    })
    csvContent += values.join(',') + '\n'
  })
  
  // 创建下载
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  
  link.setAttribute('href', url)
  link.setAttribute('download', `${filename}_${Date.now()}.csv`)
  link.style.visibility = 'hidden'
  
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * 导出JSON
 * @param {Object|Array} data - 数据
 * @param {string} filename - 文件名
 */
export const exportToJSON = (data, filename) => {
  const jsonStr = JSON.stringify(data, null, 2)
  const blob = new Blob([jsonStr], { type: 'application/json' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  
  link.setAttribute('href', url)
  link.setAttribute('download', `${filename}_${Date.now()}.json`)
  link.style.visibility = 'hidden'
  
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * 批量导出图片
 * @param {Array} urls - 图片URL数组
 * @param {string} prefix - 文件名前缀
 */
export const exportImages = async (urls, prefix = 'image') => {
  for (let i = 0; i < urls.length; i++) {
    try {
      const response = await fetch(urls[i])
      const blob = await response.blob()
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      
      link.setAttribute('href', url)
      link.setAttribute('download', `${prefix}_${i + 1}.jpg`)
      link.style.visibility = 'hidden'
      
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      
      // 延迟避免浏览器阻止批量下载
      await new Promise(resolve => setTimeout(resolve, 500))
    } catch (err) {
      console.error('下载图片失败:', urls[i], err)
    }
  }
}

