'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardHeader, CardTitle, CardBody } from '@/components/ui/Card'
import { useAppStore, ModelCategory, MODEL_OPTIONS, ModelConfig } from '@/stores/appStore'
import { Check, ChevronDown, Sparkles, LogOut, RefreshCw, Smartphone, Key, QrCode, ShieldCheck, Mail } from 'lucide-react'
import clsx from 'clsx'
import { UserAuthModal } from '@/components/modals/UserAuthModal'
import { MCPService } from '@/services/api'

const CATEGORIES: { id: ModelCategory; label: string; icon: string }[] = [
  { id: 'copywriting', label: '文案生成', icon: '📝' },
  { id: 'podcast', label: '播客生成', icon: '🎙️' },
  { id: 'video', label: '视频创作', icon: '🎬' },
  { id: 'image', label: '图片 AI', icon: '🖼️' },
  { id: 'llm', label: '通用 LLM', icon: '🧠' },
]

// 用于行内 Popover 选择器的独立组件（受控版）
function ModelSelectDropdown({ 
  category, 
  currentConfig, 
  onSelect,
  isOpen,
  onToggle,
  onClose
}: { 
  category: ModelCategory; 
  currentConfig: ModelConfig; 
  onSelect: (c: ModelCategory, m: ModelConfig) => void;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}) {
  const popoverRef = useRef<HTMLDivElement>(null)
  const options = MODEL_OPTIONS[category] || []

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isOpen && popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen, onClose])

  return (
    <div className="relative flex items-center" ref={popoverRef}>
      <button
        onClick={onToggle}
        className="flex items-center gap-2 px-3 py-1.5 rounded-[8px] bg-bg-main hover:bg-bg-hover border border-border text-[12.5px] font-medium transition-colors"
      >
        <span>{currentConfig.name}</span>
        <ChevronDown className={clsx("w-3.5 h-3.5 text-text-muted transition-transform", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <div className="absolute top-[calc(100%+8px)] right-0 w-64 bg-white/50 backdrop-blur-xl/60 backdrop-blur-md rounded-xl shadow-xl border border-border py-1 z-50 animate-in fade-in zoom-in-95 duration-200 origin-top-right">
          <div className="px-3 py-2 border-b border-border/50 mb-1">
            <h4 className="text-[12px] font-bold text-text-main">挑选该场景的最佳引擎</h4>
          </div>
          <div className="max-h-[320px] overflow-y-auto custom-scrollbar p-1.5 space-y-0.5">
            {options.map((model) => {
              const isActive = model.id === currentConfig.id
              return (
                <button
                  key={model.id}
                  onClick={() => {
                    onSelect(category, model)
                    onClose()
                  }}
                  className={clsx(
                    "w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-left transition-colors",
                    isActive ? "bg-platform/5 border border-platform/20" : "hover:bg-bg-hover border border-transparent"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-[18px] w-6 text-center">{model.icon}</span>
                    <div className="flex flex-col">
                      <span className={clsx("text-[13px] font-bold leading-tight mb-0.5", isActive ? "text-platform" : "text-text-main")}>
                        {model.name}
                      </span>
                      <span className="text-[10px] text-text-muted capitalize">
                        {model.provider}
                      </span>
                    </div>
                  </div>
                  {isActive && <Check className="w-4 h-4 text-platform shrink-0" />}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export function SettingsView() {
  const { modelConfigs, setModelConfig, loadModelConfigsFromBackend } = useAppStore()
  // 记录当前展开了独立配置面板的类别组合
  const [expandedRow, setExpandedRow] = useState<ModelCategory | null>(null)
  // 记录当前打开的模型选择下拉单类组合，以解决级联和 z-index 层叠问题
  const [openDropdownId, setOpenDropdownId] = useState<ModelCategory | null>(null)

  // 账户登录弹窗状态
  const [isCookieModalOpen, setIsCookieModalOpen] = useState(false)
  const { currentPlatform, accounts, updateAccount } = useAppStore()
  const xhsAccount = accounts['xiaohongshu']

  // 用于捕捉每个领域的配置项 (endpoint, key, model, temperature, max_tokens)
  const [fieldValues, setFieldValues] = useState<Record<string, string | number>>({})
  
  const [testStatus, setTestStatus] = useState<Record<ModelCategory, 'idle' | 'testing' | 'success' | 'error'>>({
    copywriting: 'idle', podcast: 'idle', video: 'idle', image: 'idle', llm: 'idle'
  })
  const [testError, setTestError] = useState<Record<ModelCategory, string | null>>({
    copywriting: null, podcast: null, video: null, image: null, llm: null
  })
  
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // 页面加载时主动拉取后端配置，并回填至前端表单与全局 Store
    const initConfigs = async () => {
      try {
        const ConfigService = (await import('@/services/api')).ConfigService
        const res: any = await ConfigService.getModelConfigs()
        const data = res.data || res
        
        if (data) {
          // 触发 store 全局模型名称同步
          loadModelConfigsFromBackend()
          
          const newFieldValues: Record<string, string | number> = {}
          const domains: ModelCategory[] = ['copywriting', 'podcast', 'video', 'image', 'llm']
          
          domains.forEach(domain => {
            const cfg = data[domain]
            if (cfg) {
              if (cfg.model) newFieldValues[`${domain}_model`] = cfg.model
              // 敏感信息 api_key 不返回明文，但如果是 has_endpoint 可以做占位回显，为保护安全留空让用户重新输入或保留修改逻辑
              if (cfg.temperature !== undefined) newFieldValues[`${domain}_temperature`] = cfg.temperature
              if (cfg.max_tokens !== undefined) newFieldValues[`${domain}_max_tokens`] = cfg.max_tokens
            }
          })
          
          setFieldValues(prev => ({ ...prev, ...newFieldValues }))
        }
      } catch (e) {
        console.error("Failed to fetch initial model configs:", e)
      }
    }
    
    initConfigs()
  }, [])

  const handleExport = () => {
    const dataStr = JSON.stringify(modelConfigs, null, 2)
    const blob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `poster_ai_models_${new Date().toISOString().slice(0,10)}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string)
        if (typeof json === 'object' && json !== null) {
          Object.keys(json).forEach((key) => {
            if (['copywriting', 'podcast', 'video', 'image', 'llm'].includes(key)) {
              setModelConfig(key as ModelCategory, json[key])
            }
          })
          // 这里可以使用真实的 Toast 替代 alert，简单起见先使用系统弹窗
          alert('✅ 大模型参数导入成功！已全局重载网络设置。')
        }
      } catch (err) {
        alert('❌ 错误：模型序列化文件格式解析失败')
      }
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
    reader.readAsText(file)
  }

  const toggleRow = (catId: ModelCategory) => {
    setExpandedRow(prev => prev === catId ? null : catId)
  }

  const handleTestConnection = async (catId: ModelCategory, conf: ModelConfig) => {
    setTestStatus(prev => ({ ...prev, [catId]: 'testing' }))
    setTestError(prev => ({ ...prev, [catId]: null }))
    
    try {
      const provider = conf.provider
      const model = String(fieldValues[`${catId}_model`] || conf.id)
      const apiEndpoint = String(fieldValues[`${catId}_endpoint`] || "")
      const apiKey = String(fieldValues[`${catId}_key`] || "")
      const temperature = Number(fieldValues[`${catId}_temperature`] ?? 0.7)
      const maxTokens = Number(fieldValues[`${catId}_max_tokens`] ?? 4096)

      if (!apiKey) {
        throw new Error("请先填写有效的专属密钥 (API Key)")
      }

      // 1. 调用后端路由：保存到 .env 并热重载
      const ConfigService = (await import('@/services/api')).ConfigService
      const saveRes = await ConfigService.saveModelConfig({
        domain: catId,
        provider,
        api_endpoint: apiEndpoint,
        api_key: apiKey,
        model,
        temperature,
        max_tokens: maxTokens
      })
      
      if ((saveRes as any).status === "error" || (saveRes.code && saveRes.code !== 200)) {
        throw new Error(saveRes.message || "后端配置持久化失败")
      }

      // 2. 将修改后的模型名同步回前端全局商店
      setModelConfig(catId, { ...conf, id: model, name: model })

      // 3. 开始执行连通性测试 (Test Connection)
      const testRes = await ConfigService.testModelConnection(catId)
      if ((testRes as any).status === "error" || (testRes.code && testRes.code !== 200)) {
         throw new Error(testRes.data?.error || testRes.message || "连接测试失败")
      }

      setTestStatus(prev => ({ ...prev, [catId]: 'success' }))
      setTimeout(() => setTestStatus(prev => ({ ...prev, [catId]: 'idle' })), 4000)
    } catch (err: any) {
      setTestStatus(prev => ({ ...prev, [catId]: 'error' }))
      setTestError(prev => ({ ...prev, [catId]: err.message || "连接异常，请检查配置或网络状态。" }))
    }
  }

  const handleLogout = async () => {
    if (!confirm('确定要退出当前小红书账号并清除浏览器缓存吗？')) return
    try {
      // 这里的退出是异步的，不阻塞前端状态清理
      MCPService.logout().catch(err => console.error('Logout API Error:', err))
      
      // 核心：强制清理前端账户状态，确保 UI 立即归零
      updateAccount('xiaohongshu', null)
      
      // 可选：如果需要彻底重置，可以考虑 reload
      // window.location.reload()
    } catch (e) {
      console.error('Logout error:', e)
    }
  }

  const handleSync = async () => {
    try {
      updateAccount('xiaohongshu', { isSyncing: true })
      const res = await MCPService.syncProfile()
      if (res.code === 200 && res.data) {
        updateAccount('xiaohongshu', {
            id: res.data.userBasicInfo?.redId,
            nickname: res.data.userBasicInfo?.nickname,
            avatar: res.data.userBasicInfo?.images,
            isConnected: true,
            isSyncing: false,
            details: res.data
        })
      }
    } catch (e) {
      updateAccount('xiaohongshu', { isSyncing: false })
      alert('同步失败，请检查网络')
    }
  }

  return (
    <div className="flex flex-col h-full  overflow-hidden w-full">
      {/* Header */}
      <div className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md border-b border-border px-8 py-5 shrink-0 flex items-center justify-between">
        <div>
          <h2 className="text-[20px] font-bold text-text-main mb-1">大模型独立赋能中心</h2>
          <p className="text-[13px] text-text-muted">集中但互不干扰地管理各项核心业务的模型资源与连接密钥。</p>
        </div>
        <div className="flex items-center gap-2">
          <input 
            type="file" 
            accept=".json" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleImport} 
          />
          <Button 
            variant="ghost" 
            className="h-8 px-3.5 text-[12px] text-text-muted hover:text-text-main hover:bg-bg-hover" 
            onClick={() => fileInputRef.current?.click()}
          >
            📥 从 JSON 导入
          </Button>
          <Button 
            variant="ghost" 
            className="h-8 px-3.5 text-[12px] text-text-muted hover:text-text-main hover:bg-bg-hover" 
            onClick={handleExport}
          >
            📤 生成导出备份
          </Button>
        </div>
      </div>

      <div className="p-8 pb-32 overflow-y-auto space-y-8 flex-1 custom-scrollbar">
        {/* Tasks Matrix */}
        <Card className="max-w-5xl shadow-sm border-border/60 !overflow-visible">
          <CardHeader className="bg-bg-main/50 border-b border-border/50 pb-4 rounded-t-[10px]">
            <div className="flex flex-col">
              <CardTitle className="text-[15px] mb-1">独立业务模型配置表 (Sandboxed Matrix)</CardTitle>
              <p className="text-[12px] text-text-muted font-normal">点击右侧的设置图标，可针对该业务独立配置 API 端点、密钥、创作温度等细节。</p>
            </div>
          </CardHeader>
          <div className="p-0">
            {/* Table Header */}
            <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-bg-main text-[12px] font-bold text-text-secondary border-b border-border/50 uppercase tracking-wider">
              <div className="col-span-3">核心业务板块</div>
              <div className="col-span-4">当前挂载引擎</div>
              <div className="col-span-2">宿主生态</div>
              <div className="col-span-3 text-right">热切与参调 (Action)</div>
            </div>

            {/* Table Rows */}
            <div className="divide-y divide-border/50">
              {CATEGORIES.map((cat) => {
                const conf = modelConfigs[cat.id]
                const isExpanded = expandedRow === cat.id
                const currentTestStatus = testStatus[cat.id]
                const currentTestError = testError[cat.id]

                if (!conf) return null

                // 取出该分类下的局部受控状态
                const endpoint = (fieldValues[`${cat.id}_endpoint`] as string) ?? ""
                const key = (fieldValues[`${cat.id}_key`] as string) ?? ""
                const modelName = (fieldValues[`${cat.id}_model`] as string) ?? conf.id
                const temperature = (fieldValues[`${cat.id}_temperature`] as number) ?? 0.7
                const maxTokens = (fieldValues[`${cat.id}_max_tokens`] as number) ?? 4096

                return (
                  <div key={cat.id} className={clsx("flex flex-col relative", openDropdownId === cat.id ? "z-50" : "z-10", isExpanded ? "z-20" : "")}>
                    <div className="grid grid-cols-12 gap-4 px-6 py-4 items-center hover:bg-bg-hover/40 transition-colors bg-white/50 backdrop-blur-xl/60 backdrop-blur-md relative rounded-sm">
                      {/* Feature */}
                      <div className="col-span-3 flex items-center gap-2.5">
                        <span className="text-[18px]">{cat.icon}</span>
                        <span className="text-[13px] font-bold text-text-main">{cat.label}</span>
                      </div>

                      {/* Active Engine */}
                      <div className="col-span-4 flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full flex items-center justify-center text-[12px] shrink-0" style={{ background: conf.color }}>
                          {conf.icon}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[13px] font-bold text-text-main">{conf.name}</span>
                          <span className="text-[10px] text-text-muted font-mono">{conf.id}</span>
                        </div>
                      </div>

                      {/* Provider */}
                      <div className="col-span-2">
                        <span className="inline-flex px-2 py-0.5 rounded-[6px] bg-bg-main border border-border text-[11px] font-bold text-text-secondary capitalize">
                          {conf.provider}
                        </span>
                      </div>

                      {/* Action */}
                      <div className="col-span-3 flex justify-end gap-2">
                        <ModelSelectDropdown
                          category={cat.id}
                          currentConfig={conf}
                          onSelect={setModelConfig}
                          isOpen={openDropdownId === cat.id}
                          onToggle={() => setOpenDropdownId(prev => prev === cat.id ? null : cat.id)}
                          onClose={() => setOpenDropdownId(null)}
                        />
                        <button 
                          onClick={() => {
                            toggleRow(cat.id)
                            setOpenDropdownId(null) // 切换设置面板时，关闭选择模型菜单
                          }}
                          className={clsx(
                            "flex items-center justify-center p-1.5 rounded-[8px] border transition-colors",
                            isExpanded ? "bg-platform text-white border-platform" : "bg-bg-main text-text-muted hover:text-text-main border-border hover:bg-border/60"
                          )}
                          title="独立参数配置"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
                        </button>
                      </div>
                    </div>

                    {/* Inline Settings Panel */}
                    <div className={clsx(
                      "overflow-hidden transition-all duration-300 ease-in-out bg-bg-main/30 border-t border-border/40",
                      isExpanded ? "max-h-[800px] opacity-100" : "max-h-0 opacity-0 border-t-0"
                    )}>
                      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* 左侧：网络认证 */}
                        <div className="space-y-5">
                          <div>
                            <div className="text-[12px] font-bold text-text-secondary mb-1.5 flex items-center justify-between">
                              <span>专属 API 端点 (Endpoint)</span>
                              <span className="text-[10px] font-normal text-platform bg-platform/10 px-1.5 py-0.5 rounded capitalize">{conf.provider} 生态</span>
                            </div>
                            <Input 
                              value={endpoint} 
                              onChange={(e) => setFieldValues(p => ({...p, [`${cat.id}_endpoint`]: e.target.value}))} 
                              placeholder={`填写 ${conf.provider} 的代理/直连地址...`} 
                              className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md" 
                            />
                          </div>
                          <div>
                            <div className="text-[12px] font-bold text-text-secondary mb-1.5">专属模型名称 (Model ID)</div>
                            <Input 
                              type="text" 
                              value={modelName} 
                              onChange={(e) => setFieldValues(p => ({...p, [`${cat.id}_model`]: e.target.value}))} 
                              placeholder="例如: gpt-4o, claude-3.5-sonnet..." 
                              className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md" 
                            />
                          </div>
                          <div>
                            <div className="text-[12px] font-bold text-text-secondary mb-1.5">专属密钥 (API Key)</div>
                            <Input 
                              type="password" 
                              value={key} 
                              onChange={(e) => setFieldValues(p => ({...p, [`${cat.id}_key`]: e.target.value}))} 
                              placeholder="sk-..." 
                              className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md" 
                            />
                          </div>
                          <div className="pt-2">
                            <Button 
                              variant="primary" 
                              className="px-6 h-9 text-[12px] w-auto shadow-sm" 
                              onClick={() => handleTestConnection(cat.id, conf)}
                              isLoading={currentTestStatus === 'testing'}
                            >
                              保存并验证此链路
                            </Button>
                            
                            {currentTestStatus === 'success' && (
                              <div className="mt-3 text-[12px] text-green-600 font-bold flex items-center gap-1.5 animate-in fade-in slide-in-from-left-2 bg-green-500/10 px-3 py-2 rounded-lg">
                                ✅ &quot;{cat.label}&quot; 节点线路已打通
                              </div>
                            )}

                            {currentTestStatus === 'error' && (
                              <div className="mt-3 bg-red-50 border-[1.5px] border-red-100 rounded-lg p-3 text-[12px] text-red-600 animate-in shake-in shadow-sm">
                                <div className="font-bold flex items-center gap-1.5 leading-none">
                                  <span className="w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px]">!</span>
                                  <span>测试受阻</span>
                                </div>
                                <div className="mt-1.5 opacity-90 leading-tight">{currentTestError}</div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* 右侧：超参设定 */}
                        <div className="space-y-6">
                           <div className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md p-4 rounded-xl border border-border/60 shadow-sm">
                              <div className="flex justify-between items-center mb-3">
                                <span className="text-[12px] font-bold text-text-secondary">输出热度 (Temperature)</span>
                                <span className="text-[12px] font-mono font-bold text-platform">{temperature.toFixed(1)}</span>
                              </div>
                              <input 
                                type="range" 
                                min="0" max="20" 
                                value={temperature * 10} 
                                onChange={(e) => setFieldValues(p => ({...p, [`${cat.id}_temperature`]: Number(e.target.value)/10}))}
                                className="w-full accent-platform h-1 bg-border rounded-full appearance-none cursor-pointer" 
                              />
                              <p className="text-[10px] text-text-muted mt-2 leading-tight">数值越高创造力与随机性越强；数值越低内容风格越刻板求稳。</p>
                           </div>

                           <div className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md p-4 rounded-xl border border-border/60 shadow-sm">
                              <div className="flex justify-between items-center mb-3">
                                <span className="text-[12px] font-bold text-text-secondary">承载窗口 (Max Tokens)</span>
                                <span className="text-[12px] font-mono font-bold text-platform">{maxTokens}</span>
                              </div>
                              <input 
                                type="range" 
                                min="1024" max="8192" step="128"
                                value={maxTokens} 
                                onChange={(e) => setFieldValues(p => ({...p, [`${cat.id}_max_tokens`]: Number(e.target.value)}))}
                                className="w-full accent-platform h-1 bg-border rounded-full appearance-none cursor-pointer" 
                              />
                           </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </Card>

        {/* XHS Engine & Account Status Card */}
        <Card className="max-w-5xl shadow-sm border-border/60">
          <CardHeader className="bg-bg-main/50 border-b border-border/50 pb-4 rounded-t-[10px]">
            <div className="flex flex-col">
              <CardTitle className="text-[15px] mb-1">内容创作平台引擎与分发状态 (Engine Sync)</CardTitle>
              <p className="text-[12px] text-text-muted font-normal">管理自动化分发信道的登录令牌。只有当此处显示“已连接”时，图文创作的“立即发布”功能方可生效。</p>
            </div>
          </CardHeader>
          <CardBody className="p-8">
            <div className="flex items-center justify-between p-6 rounded-2xl bg-white border border-border/60 shadow-sm transition-all hover:border-platform/20">
              <div className="flex items-center gap-5">
                {/* 账号头像态 */}
                <div className="relative">
                  {xhsAccount?.isConnected ? (
                    <img 
                      src={xhsAccount.avatar || 'https://via.placeholder.com/64'} 
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-full border-2 border-platform/20 object-cover shadow-sm" 
                      alt="avatar" 
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-bg-secondary flex items-center justify-center border-2 border-border/50 shadow-inner">
                      <Smartphone className="w-8 h-8 text-text-muted opacity-30" />
                    </div>
                  )}
                  {xhsAccount?.isConnected && (
                    <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-platform rounded-full border-2 border-white flex items-center justify-center text-white text-[10px] shadow-sm">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>

                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-bold text-text-main">
                        {xhsAccount?.isConnected ? xhsAccount.nickname : '小红书助手 (未建立连接)'}
                      </span>
                      {xhsAccount?.isConnected && (
                        <span className="px-2 py-0.5 rounded-full bg-platform/10 text-platform text-[10px] font-bold uppercase tracking-wider">
                          已认证信道
                        </span>
                      )}
                    </div>
                  <p className="text-[12px] text-text-muted">
                    {xhsAccount?.isConnected 
                      ? (xhsAccount.isSyncing ? '正在拉取最新交互数据...' : `账号 ID: ${xhsAccount.id || '未知'} · 通信信道解析正常`)
                      : '检测到当前环境未建立登录会话，无法执自动化发帖与数据采集任务。'
                    }
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {xhsAccount?.isConnected ? (
                  <>
                    <button 
                      onClick={handleSync}
                      disabled={xhsAccount.isSyncing}
                      className="flex items-center gap-1.5 px-4 h-9 rounded-xl border border-border text-[12.5px] font-medium text-text-secondary hover:bg-bg-hover transition-all"
                    >
                      <RefreshCw className={clsx("w-3.5 h-3.5", xhsAccount.isSyncing && "animate-spin")} />
                      {xhsAccount.isSyncing ? '同步中' : '刷新状态'}
                    </button>
                    <button 
                      onClick={handleLogout}
                      className="flex items-center gap-1.5 px-4 h-9 rounded-xl border border-red-100 text-[12.5px] font-medium text-red-500 hover:bg-red-50 transition-all"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      退出登录
                    </button>
                  </>
                ) : (
                  <>
                  <button 
                    onClick={() => setIsCookieModalOpen(true)}
                    className="flex items-center gap-2 px-6 h-11 rounded-xl bg-platform text-white text-[14px] font-bold shadow-glow hover:bg-platform-hover transition-all active:scale-95 group"
                  >
                    <Key className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                    连接小红书账号 (Cookie 同步)
                  </button>
                  </>
                )}
              </div>
            </div>
            
            {/* Usage Tips */}
            <div className="mt-8 grid grid-cols-3 gap-6">
               <div className="p-4 rounded-xl bg-bg-main/40 border border-border/40">
                  <h5 className="text-[11px] font-bold text-text-secondary uppercase mb-2 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-green-500" />
                    安全性保证
                  </h5>
                  <p className="text-[10.5px] text-text-muted leading-relaxed italic">所有的 Session 文件均本地加密存储在 Docker 挂载目录中，我们绝不会将其长传至第三方云服务器。</p>
               </div>
               <div className="p-4 rounded-xl bg-bg-main/40 border border-border/40">
                  <h5 className="text-[11px] font-bold text-text-secondary uppercase mb-2">发布声明引导</h5>
                  <p className="text-[10.5px] text-text-muted leading-relaxed overflow-hidden">当前版本默认开启【原创声明】。发帖前请确保内容已通过“爆款对标”模块完成语义级去重，降低限流风险。</p>
               </div>
               <div className="p-4 rounded-xl bg-bg-main/40 border border-border/40">
                  <h5 className="text-[11px] font-bold text-text-secondary uppercase mb-2">信道稳定性</h5>
                  <p className="text-[10.5px] text-text-muted leading-relaxed">小红书会定期清理非合规自动化信道。如遇发布失败，请尝试先“退出登录”并重新扫码建立连接。</p>
               </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Modals */}

      <UserAuthModal 
        isOpen={isCookieModalOpen} 
        onClose={() => setIsCookieModalOpen(false)} 
      />
    </div>
  )
}


