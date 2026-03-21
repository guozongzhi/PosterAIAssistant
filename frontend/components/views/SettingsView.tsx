'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardHeader, CardTitle, CardBody } from '@/components/ui/Card'
import { Textarea } from '@/components/ui/Textarea'
import { useAppStore, ModelCategory } from '@/stores/appStore'

const CATEGORIES: { id: ModelCategory; label: string; icon: string }[] = [
  { id: 'copywriting', label: '文案生成', icon: '📝' },
  { id: 'podcast', label: '播客生成', icon: '🎙️' },
  { id: 'video', label: '视频创作', icon: '🎬' },
  { id: 'image', label: '图片 AI', icon: '🖼️' },
  { id: 'llm', label: '通用 LLM', icon: '🧠' },
]

const AVAILABLE_MODELS = [
  { id: 'claude', name: 'Claude Sonnet 3.5', provider: 'Anthropic', icon: '🟢', color: '#D4F0E5', badgeColor: '#0A6E43' },
  { id: 'gpt4o', name: 'GPT-4o', provider: 'OpenAI', icon: '💙', color: '#D8EBFF', badgeColor: '#0055CC' },
  { id: 'qwen', name: '通义千问 Max', provider: 'Alibaba', icon: '🔶', color: '#FFE8D0', badgeColor: '#B45309' },
  { id: 'flux', name: 'Flux.1 Pro', provider: 'BFL', icon: '✨', color: '#E8DFF5', badgeColor: '#6B46C1' },
]

export function SettingsView() {
  const { modelConfigs, setModelConfig } = useAppStore()
  const [activeCategory, setActiveCategory] = useState<ModelCategory>('copywriting')
  
  const currentConfig = modelConfigs[activeCategory]
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle')
  const [testError, setTestError] = useState<string | null>(null)
  const [lastTestCategory, setLastTestCategory] = useState<ModelCategory | null>(null)

  // 切换分类时重置局部测试状态，确保报错与分类对齐
  React.useEffect(() => {
    setTestStatus('idle')
    setTestError(null)
  }, [activeCategory])

  const handleModelSelect = (m: (typeof AVAILABLE_MODELS)[0]) => {
    setModelConfig(activeCategory, {
      id: m.id,
      name: m.name,
      provider: m.provider,
      icon: m.icon,
      color: m.color
    })
  }

  const handleTestConnection = async () => {
    setTestStatus('testing')
    setTestError(null)
    setLastTestCategory(activeCategory)
    
    try {
      // 模拟测试网络延迟
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      // 此处逻辑可替换为真实的后端 API 连接测试
      const isMockError = Math.random() > 0.6 
      if (isMockError) {
        throw new Error("API 认证失败: 无效的 API Key。\n错误详情: 资源访问受限，请确保您的令牌在 one-api 中已启用并具备访问权限。")
      }
      
      setTestStatus('success')
      // 成功后保持 5s 展示，然后退回 idle
      const timer = setTimeout(() => setTestStatus('idle'), 5000)
      return () => clearTimeout(timer)
    } catch (err: any) {
      console.error('Model Connection Test Failed:', err)
      setTestStatus('error')
      setTestError(err.message || "连接超时，请检查您的 Endpoint 地址或网络防火墙设置。")
    }
  }

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden w-full">
      {/* Category Tabs */}
      <div className="bg-white border-b border-border px-6 pt-4 shrink-0">
        <h2 className="text-[18px] font-bold text-text-main mb-4">大模型配置中心</h2>
        <div className="flex gap-8">
          {CATEGORIES.map(cat => (
            <div 
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`pb-3 text-[14px] font-medium cursor-pointer transition-all relative
                ${activeCategory === cat.id ? 'text-primary' : 'text-text-muted hover:text-text-secondary'}`}
            >
              <span className="flex items-center gap-2">
                <span>{cat.icon}</span>
                {cat.label}
              </span>
              {activeCategory === cat.id && (
                <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-primary rounded-t-full" />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex xl:grid xl:grid-cols-[320px_1fr] flex-1 overflow-hidden">
        {/* Left Panel */}
        <div className="bg-white border-r border-border overflow-y-auto p-5 flex flex-col gap-6 w-[320px] xl:w-full shrink-0">
          <div>
            <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-4 block">
              为「{CATEGORIES.find(c => c.id === activeCategory)?.label}」选择模型
            </span>
            <div className="flex flex-col gap-3">
              {AVAILABLE_MODELS.map(m => (
                <div 
                  key={m.id}
                  onClick={() => handleModelSelect(m)}
                  className={`p-3.5 rounded-[12px] border-[1.5px] cursor-pointer transition-all duration-200 flex items-center gap-3.5
                    ${currentConfig?.id === m.id ? 'border-primary bg-primary-light shadow-sm' : 'border-border bg-white hover:border-[#FFD6DC]'}`}
                >
                  <div 
                    className="w-10 h-10 rounded-[10px] flex items-center justify-center text-[20px] shrink-0"
                    style={{ background: m.color }}
                  >
                    {m.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-bold text-text-main mb-0.5">{m.name}</div>
                    <div className="text-[10px] text-text-muted truncate">{m.provider}</div>
                  </div>
                  {currentConfig?.id === m.id && (
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded-full" style={{ background: m.color, color: m.badgeColor }}>
                      已选
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-auto pt-4 border-t border-border-light">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[11px] font-medium text-text-secondary">AI 代理网关连接正常</span>
            </div>
          </div>
        </div>

        {/* Right Panel */}
        <div className="overflow-y-auto p-6 space-y-6 flex-1 min-w-0 custom-scrollbar">
          <Card>
            <CardHeader>
              <CardTitle>⚙️ {CATEGORIES.find(c => c.id === activeCategory)?.label} · 实时参数</CardTitle>
            </CardHeader>
            <CardBody className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <div className="text-[11.5px] font-semibold text-text-secondary mb-1.5">API Endpoint</div>
                  <Input defaultValue="https://api.oneapi.com/v1" />
                </div>
                <div>
                  <div className="text-[11.5px] font-semibold text-text-secondary mb-1.5">API Key</div>
                  <Input type="password" defaultValue="sk-••••••••••••••••••••••" />
                </div>
              </div>

              <div>
                <div className="text-[11.5px] font-semibold text-text-secondary mb-1.5">模型部署标识符 (Deployment Name)</div>
                <Input defaultValue={currentConfig?.id === 'claude' ? 'claude-3-5-sonnet' : 'gpt-4o'} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[11.5px] font-semibold text-text-secondary">Temperature (温度)</span>
                    <span className="text-[11.5px] font-mono font-bold text-primary">0.7</span>
                  </div>
                  <input type="range" min="0" max="20" defaultValue="7" className="w-full accent-primary h-1 bg-border rounded-full appearance-none cursor-pointer" />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[11.5px] font-semibold text-text-secondary">Max Tokens</span>
                    <span className="text-[11.5px] font-mono font-bold text-primary">4096</span>
                  </div>
                  <input type="range" min="1024" max="8192" defaultValue="4096" className="w-full accent-primary h-1 bg-border rounded-full appearance-none cursor-pointer" />
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-4">
                <div className="flex items-center gap-4">
                  <Button 
                    variant="primary" 
                    className="px-8 !h-10 text-[13px]" 
                    onClick={handleTestConnection}
                    isLoading={testStatus === 'testing'}
                  >
                    验证配置并保存
                  </Button>
                  
                  {testStatus === 'success' && lastTestCategory === activeCategory && (
                    <span className="text-[12px] text-green-600 font-bold flex items-center gap-1.5 animate-in fade-in slide-in-from-left-2">
                      ✅ 测试通过，已实时同步至 {CATEGORIES.find(c => c.id === activeCategory)?.label}
                    </span>
                  )}
                </div>

                {testStatus === 'error' && lastTestCategory === activeCategory && (
                  <div className="bg-red-50 border-[1.5px] border-red-100 rounded-xl p-4 text-[12.5px] text-red-600 animate-in shake-in duration-300 relative group shadow-sm">
                    <div className="font-bold mb-1.5 flex items-center gap-1.5 leading-none">
                      <span className="w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px]">!</span>
                      <span>模型测试异常</span>
                      <button 
                         onClick={() => setTestStatus('idle')} 
                         className="ml-auto text-[11px] hover:bg-red-200/50 px-2 py-0.5 rounded transition-colors"
                      >
                        隐藏报告
                      </button>
                    </div>
                    <div className="leading-relaxed whitespace-pre-wrap font-medium opacity-90">{testError}</div>
                  </div>
                )}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>📋 领域 System Prompt</CardTitle>
            </CardHeader>
            <CardBody>
              <Textarea 
                rows={4} 
                defaultValue={`你是一位专注于「${CATEGORIES.find(c => c.id === activeCategory)?.label}」的顶级创作专家。请遵循爆款内容生成的逻辑，在回复中体现极强的情绪价值和实用价值。`}
                className="text-[13px] leading-[1.8] text-text-main"
              />
              <div className="mt-4 flex gap-2">
                <Button variant="ghost" size="sm" className="!h-8 text-[11px]">✨ AI 智能调优</Button>
                <Button variant="ghost" size="sm" className="!h-8 text-[11px]">💾 仅更新 Prompt</Button>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  )
}
