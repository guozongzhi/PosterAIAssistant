'use client'

import React, { useState, useRef } from 'react'
import { ContentService, MCPService } from '@/services/api'
import { GeneratePostRequest, GeneratePostResponse } from '@/types/api'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardBody } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { Textarea } from '@/components/ui/Textarea'
import { useAppStore } from '@/stores/appStore'
import { Search, RefreshCw, ImagePlus, Globe, Lock, Save, Send, Check, Upload, X, ExternalLink, AlertCircle, CheckCircle2, ChevronRight, ChevronLeft, Plus, Trash2, ZoomIn } from 'lucide-react'
import clsx from 'clsx'

const TOPICS = [
  { text: '夏日防晒攻略', heat: '2340万 浏览 · ↑ 28%', hot: true },
  { text: '平价护肤好物分享', heat: '1892万 浏览 · ↑ 15%', hot: false },
  { text: '职场穿搭灵感', heat: '4120万 浏览 · ↑ 63%', hot: true },
  { text: '咖啡探店打卡', heat: '1560万 浏览 · ↑ 41%', hot: false },
]

const STYLES = [
  { text: '种草安利', emoji: '🌸' },
  { text: '深度测评', emoji: '🔬' },
  { text: '教程干货', emoji: '📖' },
  { text: '搞笑轻松', emoji: '😂' },
]

export function GenerateView() {
  const [topic, setTopic] = useState("")
  const [style, setStyle] = useState("种草安利")
  const [length, setLength] = useState<'short' | 'medium' | 'long'>("medium")
  const [autoTags, setAutoTags] = useState(true)
  const [hitElements, setHitElements] = useState(true)
  const [showSettings, setShowSettings] = useState(false)
  
  const [isGenerating, setIsGenerating] = useState(false)
  const [isPublishing, setIsPublishing] = useState(false)
  const [result, setResult] = useState<GeneratePostResponse>({
    title: '护发黑科技！原来这才是炸毛星人的救星✨',
    body: '最近发现好多姐妹还在为头发毛躁发愁...\n其实选对方法，你也可以拥有发廊级别的柔顺感！\n\n1️⃣ 核心成分要看懂\n重点看是否含有氨基酸和角蛋白，这俩是发丝修复的神器！\n\n2️⃣ 搭配手法更重要\n洗发后不要使劲搓揉，用毛巾轻轻按压吸水，然后顺着毛鳞片方向吹干。\n\n这里整理了一份洗护清单，赶紧试试这个新思路，下次回购就照着这个标准买吧～',
    tags: ['护发教程', '好物分享', '平价护发', '炸毛星人'],
    predict_score: 98,
    word_count: 142
  } as unknown as GeneratePostResponse)
  const [dynamicTopics, setDynamicTopics] = useState<any[]>([])
  
  const [isDockCollapsed, setIsDockCollapsed] = useState(false)
  const [isAddingTag, setIsAddingTag] = useState(false)
  const [newTagVal, setNewTagVal] = useState('')
  
  // 新增：允许用户在右侧输入的额外关键词/提示信息
  const [userPrompt, setUserPrompt] = useState("")

  const { setCurrentView } = useAppStore()

  // 局部润色专用状态
  const [isPolishing, setIsPolishing] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // 图片推荐专属状态（带勾选能力）
  const [imageSearchQuery, setImageSearchQuery] = useState('')
  const [previewImage, setPreviewImage] = useState<string | null>(null)
  const [recommendedImages, setRecommendedImages] = useState<{url: string; selected: boolean; isLocal?: boolean; source?: string}[]>([
    { url: 'https://loremflickr.com/400/500/haircare?lock=101', selected: true, source: '极速体验图库' },
    { url: 'https://loremflickr.com/400/500/shampoo?lock=102', selected: false, source: '极速体验图库' },
    { url: 'https://loremflickr.com/400/500/beauty?lock=103', selected: false, source: '极速体验图库' },
    { url: 'https://loremflickr.com/400/500/salon?lock=104', selected: false, source: '极速体验图库' }
  ])
  const [isGeneratingImages, setIsGeneratingImages] = useState(false)
  const [useAIGenImages, setUseAIGenImages] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  // 新增：发布设置状态
  const [visibility, setVisibility] = useState<'public' | 'private'>('public')
  const [isSavingDraft, setIsSavingDraft] = useState(false)

  // 新增：发布结果反馈卡片
  const [publishResult, setPublishResult] = useState<{status: 'success'|'error'; message: string; link?: string} | null>(null)
  
  // 新增：系统提示词配置
  const [systemPrompt, setSystemPrompt] = useState('')
  const [showPromptEditor, setShowPromptEditor] = useState(false)

  // 生成/发布过程中的实时计时器与阶段提示
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [stageIndex, setStageIndex] = useState(0)
  const [ragReferences, setRagReferences] = useState<{title: string, likes: string|number, desc: string}[]>([])
  const [dynamicStages, setDynamicStages] = useState<string[]>([
    '🔍 正在初始化全网实时热点检索...',
    '✨ 连接底层知识库寻找对标数据...'
  ])
  
  const PUBLISH_STAGES = [
    '🚀 正在通过自动化引擎发布至小红书...',
  ]
  
  React.useEffect(() => {
    if (!isGenerating && !isPublishing) {
      setElapsedSeconds(0)
      setStageIndex(0)
      return
    }
    const timer = setInterval(() => {
      setElapsedSeconds(prev => prev + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [isGenerating, isPublishing])

  React.useEffect(() => {
    if (!isGenerating && !isPublishing) return
    const stages = isGenerating ? dynamicStages : PUBLISH_STAGES
    const interval = setInterval(() => {
      setStageIndex(prev => (prev + 1) % stages.length)
    }, 5000)
    return () => clearInterval(interval)
  }, [isGenerating, isPublishing, dynamicStages])

  const refreshImages = async (customKeyword?: string, forceAI?: boolean) => {
    setIsGeneratingImages(true)
    const rawKeyword = customKeyword || imageSearchQuery || userPrompt || topic || 'lifestyle'
    const isModeAI = forceAI !== undefined ? forceAI : useAIGenImages
    
    try {
      const res = await ContentService.searchImages(rawKeyword, 4, isModeAI)
      if (res.code === 200 && res.data?.images) {
        const newImages = res.data.images.map((img: {url: string; source: string}, i: number) => ({
          url: img.url,
          source: img.source,
          selected: i === 0 // 默认推荐选中第一张高质量配图
        }))
        
        setRecommendedImages(prev => {
          // 保留用户已上传的本地图片
          const localImages = prev.filter(img => img.isLocal)
          return [...newImages, ...localImages]
        })
      }
    } catch (err) {
      console.error('获取高质量配图失败，请检查网络或配置', err)
    } finally {
      setIsGeneratingImages(false)
    }
  }

  // 草稿状态监听与自动恢复
  React.useEffect(() => {
    try {
      const draftInfo = localStorage.getItem('poster_ai_draft')
      if (draftInfo) {
        const parsed = JSON.parse(draftInfo)
        if (parsed && parsed.body) {
          setResult(parsed)
        }
      }
    } catch (e) {
      console.error("加载本地自动化草稿失败", e)
    }
  }, [])

  // 监听内容变化实时回存草稿
  React.useEffect(() => {
    if (result && result.body) {
      localStorage.setItem('poster_ai_draft', JSON.stringify(result))
    }
  }, [result])

  // 1. 初始化时抓取实时热门主题
  React.useEffect(() => {
    const fetchTopics = async () => {
      try {
        const res = await MCPService.getInspireFeed("全部")
        if (res.code === 200 && res.data && res.data.length > 0) {
          const formatted = res.data.slice(0, 8).map((item: any) => ({
            text: item.title,
            desc: item.content || item.desc || "", // 尝试抓取正文摘要
            heat: `${(item.likes / 10000).toFixed(1)}w 赞 · 实时`,
            hot: item.likes > 50000
          }))
          setDynamicTopics(formatted)
          // 取消强占式的默认设置
          // setTopic(formatted[0].text)
        } else {
            // 回退到默认值
            setDynamicTopics(TOPICS)
        }
      } catch (e) {
        setDynamicTopics(TOPICS)
      }
    }
    fetchTopics()
  }, [])

  // 加载默认提示词
  React.useEffect(() => {
    ContentService.getDefaultPrompt().then(res => {
      if (res.code === 200 && res.data?.prompt) {
        setSystemPrompt(res.data.prompt)
      }
    }).catch(() => {})
  }, [])

  // 图片勾选切换
  const toggleImageSelect = (idx: number) => {
    setRecommendedImages(prev => prev.map((img, i) => i === idx ? { ...img, selected: !img.selected } : img))
  }

  // 本地图片上传
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files) return
    for (const file of Array.from(files)) {
      try {
        const res = await ContentService.uploadImage(file)
        if (res.code === 200 && res.data?.url) {
          const fullUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000'}${res.data.url}`
          setRecommendedImages(prev => [...prev, { url: fullUrl, selected: true, isLocal: true }])
        }
      } catch (err) {
        console.error('图片上传失败', err)
      }
    }
    // 清空 input 以便再次选择同一文件
    e.target.value = ''
  }

  const handleGenerate = async () => {
    try {
      setIsGenerating(true)
      setStageIndex(0)
      setRagReferences([]) // 清空上次记录
      setDynamicStages([
        '🔍 正在初始化全网实时热点检索...',
        '🔍 正在连接小红书底层获取爆款数据...'
      ])

      const finalTopic = userPrompt.trim() 
        ? `参考主题设为【${topic}】，附加专属诉求素材：${userPrompt}`
        : topic

      let refContext = ""
      try {
        const searchRes = await ContentService.searchContext(topic || "通用主题")
        if (searchRes.code === 200 && searchRes.data?.references?.length > 0) {
          refContext = searchRes.data.context_string
          const refs = searchRes.data.references
          setRagReferences(refs)
          const newStages = refs.map((r: any) => `🎯 锁定对标爆款: ${r.title.slice(0, 15)}...`)
          newStages.push('✨ AI 吸取爆款精髓，正在深度思考生成中...')
          newStages.push('🚀 强化小红书网感与排版格式...')
          setDynamicStages(newStages)
        } else {
          setDynamicStages([
            '⚠️ 暂无精准对标数据，AI 正在依靠自有知识库思考中...',
            '🚀 正在优化金句与结构...'
          ])
        }
      } catch (err) {
         setDynamicStages([
            '⚠️ 检索热点超时，AI 正在依靠自有模型能力生成中...',
            '🚀 正在优化内容排版...'
          ])
      }

      const req: GeneratePostRequest = {
        topic: finalTopic,
        style,
        length,
        auto_tags: autoTags,
        hit_elements: hitElements,
        system_prompt: systemPrompt || undefined,
        reference_context: refContext
      }
      const res = await ContentService.generatePost(req)
      if (res.code === 200 && res.data) {
        setResult(res.data)
        refreshImages(topic || userPrompt || 'creative poster')
      } else {
        alert(res.message || '生成失败')
      }
    } catch (err: any) {
      console.error('Failed to generate post', err)
      const detail = err?.response?.data?.detail || err?.response?.data?.message || err?.message || '服务请求失败'
      alert(`生成失败: ${detail}`)
    } finally {
      setIsGenerating(false)
    }
  }

  const handlePolish = async () => {
    if (!result || !textareaRef.current) return
    const textarea = textareaRef.current
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    
    if (start === end) {
      alert("请先在正文框内划选一段需要润色的文字")
      return
    }
    
    const selectedText = result.body.substring(start, end)
    
    try {
      setIsPolishing(true)
      const res = await ContentService.polishText(selectedText)
      if (res.code === 200 && res.data) {
        const polishedText = res.data.text
        const newBody = result.body.substring(0, start) + polishedText + result.body.substring(end)
        setResult({ ...result, body: newBody })
        
        // 恢复选中状态（需推迟到 React 渲染重绘后）
        setTimeout(() => {
          if (textareaRef.current) {
            textareaRef.current.focus()
            textareaRef.current.setSelectionRange(start, start + polishedText.length)
          }
        }, 10)
      } else {
        alert(res.message || '润色失败，请重试')
      }
    } catch (err) {
      console.error('Failed to polish', err)
      alert('润色请求出错')
    } finally {
      setIsPolishing(false)
    }
  }

  const handleSaveDraft = async () => {
    if (!result) return
    setIsSavingDraft(true)
    try {
      const res = await ContentService.saveDraft({
        title: result.title,
        body: result.body,
        tags: result.tags,
        visibility: visibility
      })
      if (res.code === 200) {
        alert("草稿保存成功！可以在后台草稿箱查看")
      }
    } catch (e) {
      alert("草稿保存失败，请检查网络")
    } finally {
      setIsSavingDraft(false)
    }
  }

  const handlePublish = async () => {
    if (!result) return
    setIsPublishing(true)
    setPublishResult(null)
    try {
      const selectedImages = recommendedImages.filter(img => img.selected).map(img => img.url)
      const res = await ContentService.publishPost({
        title: result.title,
        body: result.body,
        tags: result.tags,
        visibility: visibility,
        image_urls: selectedImages
      })
      if (res.code === 200) {
        localStorage.removeItem('poster_ai_draft')
        // 尝试从返回数据中提取链接
        const link = res.data?.url || res.data?.link || (res.data?.title ? `https://creator.xiaohongshu.com/publish/manage` : undefined)
        setPublishResult({ status: 'success', message: res.message || '发布成功！', link })
      } else {
        setPublishResult({ status: 'error', message: res.message || '小红书发布失败' })
      }
    } catch (e: any) {
      console.error('Publish error:', e)
      const isTimeout = e.message?.toLowerCase().includes('timeout') || e.code === 'ECONNABORTED'
      if (isTimeout) {
        setPublishResult({ 
          status: 'error', 
          message: '发布请求响应超时（超过 5 分钟），但小红书后台可能仍在异步处理中。建议您前往创作中心手动确认状态。',
          link: 'https://creator.xiaohongshu.com/new/note-manager'
        })
      } else {
        setPublishResult({ status: 'error', message: e?.message || e?.response?.data?.message || '发布服务响应异常，请检查配置' })
      }
    } finally {
      setIsPublishing(false)
    }
  }

  const handleClearNote = () => {
    if (window.confirm('确定要彻底清空当前笔记及草稿记录吗？此操作无法恢复。')) {
      setResult({
        title: '',
        body: '',
        tags: [],
        predict_score: 0,
        word_count: 0
      } as unknown as GeneratePostResponse)
      setRecommendedImages([])
      localStorage.removeItem('poster_ai_draft')
    }
  }

  return (
    <div className="flex h-full overflow-hidden w-full gap-2">
      {/* Left Panel - Context Dock */}
      <div className={clsx(
        "panel-left group h-full min-h-0 shrink-0 relative z-40 mx-2 my-2 transition-all duration-300 !overflow-visible",
        isDockCollapsed ? "w-[48px] px-1 py-4 flex flex-col items-center" : "w-[280px]"
      )}>
        {/* 折叠/展开悬浮控制手柄 */}
        <button
          onClick={() => setIsDockCollapsed(!isDockCollapsed)}
          className="absolute -right-3.5 top-1/2 -translate-y-1/2 z-50 w-3.5 h-12 bg-white/95 border border-border/80 border-l-0 rounded-r-md flex items-center justify-center shadow-md text-text-muted hover:text-platform transition-all opacity-100 hover:w-4 hover:-right-4 cursor-pointer"
          title={isDockCollapsed ? "展开侧边栏" : "收起侧边栏"}
        >
          {isDockCollapsed ? <ChevronRight size={12} className="-ml-0.5" /> : <ChevronLeft size={12} className="-ml-0.5" />}
        </button>

        {isDockCollapsed ? (
          <div className="flex flex-col items-center text-text-muted mt-2 opacity-60 pointer-events-none">
            <div className="[writing-mode:vertical-rl] tracking-widest text-[12px] font-bold text-text-secondary mt-8">创作参数</div>
          </div>
        ) : (
          <div className="flex flex-col h-full min-h-0 w-full animate-in fade-in duration-300">
            <div className="flex justify-between items-center mb-1 shrink-0">
              <span className="text-[11px] font-bold tracking-[0.08em] uppercase text-text-muted flex items-center gap-1">
                <button onClick={() => setIsDockCollapsed(true)} className="p-0.5 rounded hover:bg-black/5 text-text-muted transition-colors">
                  <ChevronLeft size={14} />
                </button>
                选择主题 (实时热门)
              </span>
              <Button variant="ghost" className="!h-6 !px-2 !text-[10.5px] text-platform hover:bg-platform/10 shrink-0" onClick={() => setShowSettings(!showSettings)}>
                ⚙️ 高级配置
              </Button>
            </div>

        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar flex flex-col gap-2.5 pr-1 -mr-1">
          {dynamicTopics.length === 0 ? (
            <div className="text-[11px] text-text-muted p-4 text-center bg-gray-50 rounded-lg animate-pulse border border-border/50 shrink-0">正在同步全网热榜...</div>
          ) : dynamicTopics.map(t => (
            <div 
              key={t.text}
              onClick={() => setTopic(topic === t.text ? "" : t.text)}
              className={`shrink-0 glow-card py-3 px-3.5 transition-all duration-200 relative
                before:content-[''] before:absolute before:left-0 before:top-0 before:bottom-0 before:w-[3px] before:bg-transparent before:transition-all duration-200
                hover:before:bg-platform/50
                ${topic === t.text ? 'border-platform !bg-background shadow-[0_2px_12px_rgba(255,36,66,0.08)] before:bg-platform scale-[1.01]' : 'border-border/60'}`}
            >
              <div className="flex items-start justify-between mb-1.5 gap-2">
                <div className="text-[13px] font-bold leading-[1.4] text-text-main line-clamp-2">#{t.text}</div>
                {t.hot && <div className="text-[10px] text-white bg-[#EF4444] px-1.5 py-0.5 rounded-[4px] font-bold shrink-0 shadow-sm">热</div>}
              </div>
              {t.desc && (
                <div className="text-[11.5px] text-text-secondary line-clamp-2 leading-[1.6] mb-2 opacity-80">{t.desc}</div>
              )}
              <div className="text-[10px] text-text-muted font-medium flex items-center justify-between mt-1 pt-1 border-t border-border/30">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-platform/40" />
                  {t.heat}
                </div>
                <div 
                  className="text-platform/80 hover:text-platform font-semibold flex items-center gap-0.5 transition-colors"
                  onClick={(e) => {
                    e.stopPropagation()
                    // 构造出精准跳转至小红书话题或者全局搜索的链接
                    const targetKeyword = t.text.replace(/#/g, '')
                    window.open(`https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(targetKeyword)}&source=web_explore_feed`, '_blank')
                  }}
                >
                  探索源文 <span className="text-[12px] leading-none">↗</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="shrink-0 pt-2 pb-1">
          <span className="text-[10.5px] font-bold tracking-[0.05em] uppercase text-text-secondary mb-1.5 block">✍️ 补充附加诉求 (可选)</span>
          <Textarea 
            className="w-full text-[12px] !bg-white/40 focus:!bg-white min-h-[80px]" 
            placeholder="例如：突出产品去角质卖点、目标健身人群等..." 
            value={userPrompt}
            onChange={(e) => setUserPrompt(e.target.value)}
          />
        </div>

        <div className="mt-auto pt-3 border-t border-border/50 shrink-0">
          <Button variant="action" onClick={handleGenerate} isLoading={isGenerating}>
            ✨ 一键生成爆款笔记
          </Button>
        </div>

        {/* Floating Settings Popover */}
        {showSettings && (
          <div className="absolute left-[295px] top-6 w-[280px] glass-panel shadow-float rounded-[16px] p-5 z-50 animate-in fade-in slide-in-from-left-2 duration-200">
            <div className="flex justify-between items-center mb-5 pb-3 border-b border-border/50">
              <h3 className="font-bold text-[14px] text-text-main flex items-center gap-2"><span>⚙️</span> 生成参数配置</h3>
              <button onClick={() => setShowSettings(false)} className="text-text-muted hover:text-text-main transition-colors text-lg leading-none">✕</button>
            </div>

            <div className="flex flex-col gap-6">
              {/* Style Section */}
              <div>
                <span className="text-[10.5px] font-bold tracking-[0.05em] uppercase text-text-secondary mb-2.5 block">笔记风格</span>
                <div className="grid grid-cols-2 gap-2">
                  {STYLES.map(s => (
                    <Chip key={s.text} active={style === s.text} onClick={() => setStyle(s.text)}>
                      {s.emoji} {s.text}
                    </Chip>
                  ))}
                </div>
              </div>

              {/* Length Section */}
              <div>
                <span className="text-[10.5px] font-bold tracking-[0.05em] uppercase text-text-secondary mb-2.5 block">文章长度</span>
                <div className="flex gap-2">
                  <Chip variant="len" active={length === 'short'} onClick={() => setLength('short')} className="flex-1">
                    短篇<div className="text-[9px] text-text-muted mt-[2px]">150字</div>
                  </Chip>
                  <Chip variant="len" active={length === 'medium'} onClick={() => setLength('medium')} className="flex-1">
                    中篇<div className="text-[9px] text-text-muted mt-[2px]">350字</div>
                  </Chip>
                  <Chip variant="len" active={length === 'long'} onClick={() => setLength('long')} className="flex-1">
                    长篇<div className="text-[9px] text-text-muted mt-[2px]">600字</div>
                  </Chip>
                </div>
              </div>

              {/* Settings Section */}
              <div>
                <span className="text-[10.5px] font-bold tracking-[0.05em] uppercase text-text-secondary mb-2.5 block">发布挂载</span>
                <div className="flex flex-col gap-3.5 bg-gray-50/50 p-3 rounded-xl border border-border/40">
                  <label className="flex items-center justify-between text-[12.5px] font-medium text-text-main cursor-pointer select-none">
                    <span>自动提取特征标签</span>
                    <div 
                      className={`w-[36px] h-[20px] rounded-full relative transition-all duration-300 ${autoTags ? 'bg-platform shadow-inner' : 'bg-[#E5E5E5]'}`}
                      onClick={() => setAutoTags(!autoTags)}
                    >
                      <div className={`w-4 h-4 bg-white rounded-full absolute top-[2px] transition-all duration-300 shadow-sm ${autoTags ? 'right-[2px]' : 'left-[2px]'}`} />
                    </div>
                  </label>
                  <label className="flex items-center justify-between text-[12.5px] font-medium text-text-main cursor-pointer select-none">
                    <span>强制注入爆款体例</span>
                    <div 
                      className={`w-[36px] h-[20px] rounded-full relative transition-all duration-300 ${hitElements ? 'bg-platform shadow-inner' : 'bg-[#E5E5E5]'}`}
                      onClick={() => setHitElements(!hitElements)}
                    >
                      <div className={`w-4 h-4 bg-white rounded-full absolute top-[2px] transition-all duration-300 shadow-sm ${hitElements ? 'right-[2px]' : 'left-[2px]'}`} />
                    </div>
                  </label>
                </div>
              </div>

              {/* 系统提示词编辑 */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[10.5px] font-bold tracking-[0.05em] uppercase text-text-secondary">系统提示词</span>
                  <button 
                    onClick={() => setShowPromptEditor(!showPromptEditor)}
                    className="text-[10px] text-platform font-semibold hover:underline"
                  >
                    {showPromptEditor ? '收起' : '展开编辑'}
                  </button>
                </div>
                {showPromptEditor && (
                  <textarea
                    value={systemPrompt}
                    onChange={(e) => setSystemPrompt(e.target.value)}
                    rows={6}
                    className="w-full text-[11px] leading-relaxed p-2.5 bg-white border border-border/60 rounded-lg focus:outline-none focus:border-platform focus:ring-1 focus:ring-platform/30 resize-y custom-scrollbar font-mono"
                    placeholder="在此输入自定义的系统提示词..."
                  />
                )}
              </div>
            </div>
          </div>
        )}
          </div>
        )}
      </div>

       {/* Right Panel */}
      <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden mr-2 my-2">
        {/* The result object is now always present, so we only check for loading states */}
        {/* 顶部操作栏 - 粘性定位 */}
        {(!isGenerating && !isPublishing) && (
          <div className="result-topbar sticky top-0 z-30 animate-in fade-in duration-300 mt-0 mx-0 rounded-t-xl rounded-b-none border-b border-border/50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-platform/10 flex items-center justify-center">
                <Send size={16} className="text-platform" />
              </div>
              <div className="flex flex-col">
                <h2 className="text-h3 text-text-main leading-tight">笔记已就绪</h2>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-xs text-text-muted font-medium">状态正常</span>
                  <span className="text-[10px] text-text-muted/30 mx-0.5">|</span>
                  <span className="text-xs text-text-muted font-medium">字数缩略：{result.body?.length || 0}</span>
                  <span className="text-[10px] text-text-muted/30 mx-0.5">|</span>
                  <span className="text-xs text-text-muted font-medium">话题标签：{result.tags?.length || 0}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* 可见度切换器 */}
              <div className="flex p-1 bg-gray-100/50 rounded-xl border border-border/40 mr-2">
                <button
                  onClick={() => setVisibility('public')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${visibility === 'public' ? 'bg-white shadow-sm text-platform' : 'text-text-muted hover:text-text-main'}`}
                >
                  <Globe size={13} /> 公开
                </button>
                <button
                  onClick={() => setVisibility('private')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${visibility === 'private' ? 'bg-white shadow-sm text-text-main' : 'text-text-muted hover:text-text-main'}`}
                >
                  <Lock size={13} /> 私密
                </button>
              </div>

              <div className="h-6 w-[1px] bg-border mx-1" />

              <Button variant="ghost" size="sm" className="!h-8 !px-3 font-semibold text-xs gap-1.5 text-text-muted hover:bg-red-50 hover:text-red-500 transition-colors" onClick={handleClearNote}>
                <Trash2 size={13} /> 清空
              </Button>
              <Button variant="ghost" size="sm" className="!h-8 !px-3 font-semibold text-xs gap-1.5 hover:bg-gray-100" onClick={handleSaveDraft} isLoading={isSavingDraft}>
                <Save size={14} /> 存草稿
              </Button>
              <Button variant="action" size="sm" className="!h-8 !px-5 font-bold text-xs gap-1.5 shadow-platform/20" onClick={handlePublish} isLoading={isPublishing}>
                <Send size={14} className="group-hover:translate-x-0.5 transition-transform" /> 立即发布
              </Button>
            </div>
          </div>
        )}

        <div className="overflow-y-auto p-4 flex flex-col gap-3.5 flex-1 custom-scrollbar">
        {isGenerating ? (
          <div className="glass-panel rounded-2xl flex-1 flex flex-col items-center justify-center gap-6 p-8">
            {/* 脉冲动画圈 */}
            <div className="relative w-20 h-20">
              <div className="absolute inset-0 rounded-full border-4 border-platform/20 animate-ping" />
              <div className="absolute inset-2 rounded-full border-4 border-platform/30 animate-pulse" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-platform/20 to-platform/5 flex items-center justify-center shadow-lg shadow-platform/10">
                  <span className="text-[24px] animate-bounce">✨</span>
                </div>
              </div>
            </div>

            {/* 动态阶段文案（带淡入动画） */}
            <div className="text-center">
              <div key={stageIndex} className="text-h3 text-text-main animate-in fade-in slide-in-from-bottom-2 duration-500">
                {dynamicStages[stageIndex % dynamicStages.length]}
              </div>
              <div className="text-caption text-text-muted mt-2 font-medium">
                大模型正在全力运转中，通常需要 20-60 秒
              </div>
            </div>

            {/* RAG Reference List during generation */}
            {ragReferences.length > 0 && (
              <div className="mt-4 w-full max-w-md text-left bg-white/50 p-4 rounded-xl border border-border/40 animate-in fade-in slide-in-from-bottom-2 duration-500 shadow-sm">
                <div className="text-caption font-bold text-platform mb-3 flex items-center gap-1.5"><Search size={14} /> 🎯 正在被系统深度拆解的对标爆款：</div>
                <div className="flex flex-col gap-2.5">
                  {ragReferences.slice(0, 5).map((ref, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-xs leading-tight group">
                      <span className="shrink-0 w-4 h-4 rounded-full bg-platform/10 text-platform flex items-center justify-center font-bold text-[9px] mt-0.5">{i+1}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-text-main font-semibold truncate group-hover:text-platform transition-colors">{ref.title}</div>
                        <div className="text-text-muted mt-1 flex items-center gap-3">
                          <span className="bg-white px-1.5 py-0.5 rounded shadow-sm">👍 {ref.likes} 互动</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 实时计时器 */}
            <div className="flex items-center gap-3 bg-bg-main/80 px-5 py-2.5 rounded-full border border-border/50 shadow-sm">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-sm font-mono font-bold text-text-main tabular-nums">
                已等待 {Math.floor(elapsedSeconds / 60).toString().padStart(2, '0')}:{(elapsedSeconds % 60).toString().padStart(2, '0')}
              </span>
            </div>

            {/* 进度条动画 */}
            <div className="w-full max-w-xs h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-platform/60 via-platform to-platform/60 rounded-full transition-all duration-1000 ease-linear"
                style={{
                  width: `${Math.min(95, (elapsedSeconds / 60) * 100)}%`,
                  animation: 'shimmer 2s infinite linear'
                }}
              />
            </div>
            <style jsx>{`
              @keyframes shimmer {
                0% { background-position: -200% 0; }
                100% { background-position: 200% 0; }
              }
            `}</style>
          </div>
        ) : isPublishing ? (
          <div className="glass-panel rounded-2xl flex-1 flex flex-col items-center justify-center gap-6 p-8">
            {/* 发布动画 */}
            <div className="relative w-20 h-20">
              <div className="absolute inset-0 rounded-full border-4 border-orange-200 animate-spin" style={{ animationDuration: '3s', borderTopColor: 'transparent' }} />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-100 to-orange-50 flex items-center justify-center shadow-lg">
                  <Send size={20} className="text-platform animate-pulse" />
                </div>
              </div>
            </div>

            <div className="text-center">
              <div key={stageIndex} className="text-h3 text-text-main animate-in fade-in slide-in-from-bottom-2 duration-500">
                {PUBLISH_STAGES[stageIndex % PUBLISH_STAGES.length]}
              </div>
              <div className="text-caption text-text-muted mt-2 font-medium">
                自动化引擎正在与小红书交互，请耐心等待
              </div>

              {/* 长时间等待引导提示 */}
              {elapsedSeconds > 30 && (
                <div className="mt-6 p-4 bg-orange-50 border border-orange-100 rounded-2xl animate-in fade-in zoom-in-95 duration-500 max-w-[320px]">
                  <div className="flex items-start gap-3">
                    <div className="bg-orange-100 p-1.5 rounded-lg shrink-0">
                      <ExternalLink size={14} className="text-orange-600" />
                    </div>
                    <div className="text-left">
                      <p className="text-caption font-bold text-orange-800 mb-0.5">发布时间较长？</p>
                      <p className="text-xs text-orange-700/80 leading-relaxed">
                        由于包含多图上传及严谨校验，响应可能较慢。您可以先去
                        <a href="https://creator.xiaohongshu.com/new/note-manager" target="_blank" rel="noreferrer" className="mx-1 underline font-bold hover:text-orange-900 transition-colors">小红书创作后台</a>
                        看看是否已经成功发布。
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 bg-bg-main/80 px-5 py-2.5 rounded-full border border-border/50 shadow-sm">
              <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
              <span className="text-sm font-mono font-bold text-text-main tabular-nums">
                已等待 {Math.floor(elapsedSeconds / 60).toString().padStart(2, '0')}:{(elapsedSeconds % 60).toString().padStart(2, '0')}
              </span>
            </div>
          </div>
        ) : (
          <div className="animate-in fade-in duration-500">

            {/* 标题 */}
            <Card>
              <CardHeader className="flex flex-row justify-between items-center">
                <CardTitle>📌 标题</CardTitle>
                <div className="flex gap-1.5 items-center">
                  <Button variant="ghost" size="sm" onClick={handleGenerate}>换一版</Button>
                </div>
              </CardHeader>
              <CardBody padding="sm">
                <Textarea bare rows={2} className="text-h3 font-semibold text-text-main custom-scrollbar overflow-y-auto" value={result.title} onChange={(e) => setResult({ ...result, title: e.target.value })} />
              </CardBody>
            </Card>

            {/* 正文 */}
            <Card className="!overflow-visible flex-1 mt-1 glass-panel !border-none !bg-transparent">
              <CardHeader className="flex flex-row justify-between items-center sticky top-[70px] z-20 glass-panel rounded-t-xl border-b border-border/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)]">
                <CardTitle>📝 正文</CardTitle>
                <div className="flex gap-1.5 items-center">
                  <Button variant="ghost" size="sm" onClick={handleGenerate}>重写全文</Button>
                  <Button variant="ghost" size="sm" onClick={handlePolish} disabled={isPolishing}>AI 局部润色</Button>
                  <Button variant="primary" size="sm" onClick={() => navigator.clipboard.writeText(result.body)}>复制全文</Button>
                </div>
              </CardHeader>
              <CardBody className="relative !pb-4">
                <Textarea bare ref={textareaRef} className="text-body leading-relaxed min-h-[400px] !pb-2 !resize-y drop-shadow-sm transition-all" value={result.body} onChange={(e) => setResult({ ...result, body: e.target.value })} />

                {/* 增加显眼的底部吸附或提示，引导用户编辑 */}
                <div className="absolute bottom-2 right-4 flex items-center gap-3">
                  {isPolishing && (
                    <div className="text-xs text-platform font-bold flex items-center gap-2 py-1.5 px-3 bg-white/90 backdrop-blur-md rounded-full shadow-sm border border-platform/30 animate-in fade-in slide-in-from-bottom-2">
                      <span className="w-2 h-2 rounded-full bg-platform animate-ping absolute opacity-80" />
                      <span className="w-1.5 h-1.5 rounded-full bg-platform relative z-10" />
                      ✨ AI 正在深度润色选段...
                    </div>
                  )}
                  <div className={`text-xs select-none pointer-events-none transition-opacity duration-300 ${isPolishing ? 'text-text-muted/30' : 'text-text-muted'}`}>
                    支持直接在此区域自由修改编辑，或<strong className="font-semibold text-platform/70 px-1">划选文字</strong>进行局部润色
                  </div>
                </div>
              </CardBody>
              <div className="flex flex-wrap items-center gap-2 py-[11px] px-[15px] border-t border-border-light min-h-[48px]">
                {result.tags?.map(tag => (
                  <Chip key={tag} variant="tag" className="group flex items-center pr-1.5 cursor-default transition-all hover:bg-platform/10">
                    {tag}
                    <button
                      onClick={(e) => { e.stopPropagation(); setResult({...result, tags: result.tags?.filter(t => t !== tag)}) }}
                      className="ml-1 opacity-0 group-hover:opacity-100 p-0.5 rounded-full hover:bg-black/10 transition-all"
                    >
                      <X size={10} className="text-text-muted hover:text-platform" />
                    </button>
                  </Chip>
                ))}

                {isAddingTag ? (
                  <input
                    autoFocus
                    className="text-xs px-2 py-0.5 w-[100px] bg-white border border-platform rounded-md focus:outline-none focus:ring-1 focus:ring-platform/30"
                    value={newTagVal}
                    onChange={(e) => setNewTagVal(e.target.value)}
                    onBlur={() => {
                      if (newTagVal.trim() && !result.tags?.includes(newTagVal.trim())) {
                        setResult({...result, tags: [...(result.tags || []), newTagVal.trim()]})
                      }
                      setIsAddingTag(false)
                      setNewTagVal('')
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        if (newTagVal.trim() && !result.tags?.includes(newTagVal.trim())) {
                          setResult({...result, tags: [...(result.tags || []), newTagVal.trim()]})
                        }
                        setIsAddingTag(false)
                        setNewTagVal('')
                      } else if (e.key === 'Escape') {
                        setIsAddingTag(false)
                        setNewTagVal('')
                      }
                    }}
                  />
                ) : (
                  <button
                    onClick={() => setIsAddingTag(true)}
                    className="flex items-center justify-center w-[20px] h-[20px] rounded-full border border-dashed border-border-light hover:border-platform hover:text-platform transition-colors text-text-muted shrink-0"
                    title="自定义标签"
                  >
                    <Plus size={12} />
                  </button>
                )}
              </div>
            </Card>

            {/* 🖼️ 智能推荐配图区 */}
            <div className="glass-panel shadow-sm rounded-xl p-5 mb-2 mt-2 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-gradient-to-br from-platform/20 to-platform/5 flex items-center justify-center">
                    <ImagePlus size={14} className="text-platform" />
                  </div>
                  <h3 className="text-h3 text-text-main">智能推荐配图</h3>
                  <label className="flex items-center gap-1.5 ml-2 cursor-pointer bg-white px-2.5 py-1 rounded-md text-[11px] font-bold text-text-secondary hover:text-platform border border-border/80 shadow-sm transition-all hover:border-platform/30 hover:bg-platform/5">
                    <input 
                      type="checkbox" 
                      className="accent-platform w-3.5 h-3.5 cursor-pointer rounded-sm" 
                      checked={useAIGenImages} 
                      onChange={(e) => {
                        setUseAIGenImages(e.target.checked)
                        refreshImages(undefined, e.target.checked)
                      }} 
                    />
                    ✨ 使用 AI 灵感生成
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
                    <input
                      type="text"
                      placeholder="输入关键词搜图..."
                      value={imageSearchQuery}
                      onChange={(e) => setImageSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') refreshImages()
                      }}
                      className="w-[160px] pl-[26px] pr-3 py-1.5 bg-white border border-border rounded-lg text-xs focus:outline-none focus:border-platform focus:ring-1 focus:ring-platform transition-all shadow-sm"
                    />
                  </div>
                  <Button variant="ghost" className="h-8 px-2.5 bg-white border border-border shadow-sm hover:bg-gray-50" onClick={() => refreshImages()}>
                    <RefreshCw size={13} className={`text-text-secondary ${isGeneratingImages ? 'animate-spin' : ''}`} />
                    <span className="ml-1.5 text-xs text-text-secondary font-medium">换一换</span>
                  </Button>
                </div>
              </div>

              {isGeneratingImages ? (
                <div className="h-[140px] flex items-center justify-center bg-gray-50/50 rounded-xl border border-dashed border-border/60">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-5 h-5 border-2 border-platform border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs text-text-muted">正在检索高质量配图...</span>
                  </div>
                </div>
              ) : (
                <div className="flex overflow-x-auto gap-3 pb-2 custom-scrollbar">
                  {recommendedImages.map((img, idx) => (
                    <div
                      key={idx}
                      className={`group shrink-0 relative w-[130px] rounded-xl overflow-hidden border-2 shadow-sm cursor-pointer bg-bg-hover transition-all
                        ${img.selected ? 'border-platform shadow-platform/10' : 'border-border/40 opacity-50'}`}
                      onClick={() => toggleImageSelect(idx)}
                    >
                      <div className="aspect-[3/4]">
                        <img
                          src={img.url}
                          alt="配图"
                          referrerPolicy={(!img.url.includes('pollinations.ai') && !img.url.includes('loremflickr.com')) ? "no-referrer" : undefined}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                        />
                        {/* 悬浮放大手柄 */}
                        <div 
                          className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100 z-20 pointer-events-none"
                        >
                          <div 
                            className="w-8 h-8 rounded-full bg-white/95 backdrop-blur-sm shadow-md flex items-center justify-center text-text-main hover:scale-110 transition-transform pointer-events-auto cursor-pointer"
                            onClick={(e) => { e.stopPropagation(); setPreviewImage(img.url); }}
                            title="放大查看原图"
                          >
                            <ZoomIn size={16} />
                          </div>
                        </div>
                      </div>
                      <div className={`absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center transition-all shadow-sm
                        ${img.selected ? 'bg-platform text-white' : 'bg-white/80 text-gray-400 border border-gray-200'}`}>
                        <Check size={14} />
                      </div>
                      {img.isLocal && (
                        <div className="absolute top-2 left-2 bg-blue-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded z-10">本地</div>
                      )}
                      {img.source && !img.isLocal && (
                        <div className="absolute top-2 left-2 bg-black/50 backdrop-blur-md text-white px-2 py-0.5 rounded-br-lg rounded-tl-xl text-[10px] font-bold z-10">
                          {img.source}
                        </div>
                      )}
                    </div>
                  ))}
                  <div
                    className="shrink-0 w-[130px] rounded-xl border-2 border-dashed border-border/60 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-platform/40 hover:bg-platform/5 transition-all aspect-[3/4]"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={20} className="text-text-muted" />
                    <span className="text-xs text-text-muted font-medium">上传图片</span>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </div>
              )}
              {recommendedImages.length > 0 && (
                <div className="text-xs text-text-muted mt-2 flex items-center gap-1">
                  <Check size={12} className="text-platform" />
                  已选 {recommendedImages.filter(i => i.selected).length}/{recommendedImages.length} 张图片
                </div>
              )}
            </div>

            {/* Cover Suggestions */}
            <div className="glass-panel shadow-sm rounded-xl p-5 mb-2 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-gradient-to-br from-platform/20 to-platform/5 flex items-center justify-center">
                    <ImagePlus size={14} className="text-platform" />
                  </div>
                  <h3 className="text-h3 text-text-main">封面风格建议</h3>
                  <span className="text-xs text-platform bg-platform/10 px-2 py-0.5 rounded-full font-medium">AIGC</span>
                </div>
                <Button variant="ghost" className="h-8 px-2.5 bg-white border border-border shadow-sm hover:bg-gray-50 text-platform hover:text-platform/80" onClick={() => setCurrentView('image_ai')}>
                  <span className="text-xs font-bold">去定制封面</span>
                </Button>
              </div>

              <div className="flex overflow-x-auto gap-3 pb-2 custom-scrollbar">
                {[
                  {title: "极简风", desc: "大字报加亮", color: "from-[#FDFBFB] to-[#EBEDEE]"},
                  {title: "杂志风", desc: "时尚感拉满", color: "from-[#FFD6DC] to-[#FFF0F2]"},
                  {title: "高定风", desc: "质感与低调", color: "from-[#cfd9df] to-[#e2ebf0]"}
                ].map((style, idx) => (
                  <div
                    key={idx}
                    className={`group shrink-0 relative w-[130px] rounded-xl overflow-hidden border-2 shadow-sm cursor-pointer transition-all aspect-[3/4]
                      ${idx === 0 ? 'border-platform shadow-platform/10' : 'border-border/40 hover:border-platform'}`}
                    onClick={() => setCurrentView('image_ai')}
                  >
                    <div className={`absolute inset-0 bg-gradient-to-br ${style.color} flex flex-col items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity`}>
                      <div className="text-lg mb-1 font-black tracking-wider text-text-main drop-shadow-sm">{style.title}</div>
                      <div className="text-xs font-medium text-text-muted">{style.desc}</div>
                    </div>
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center justify-center">
                      <button className="bg-white/90 backdrop-blur-md border border-white/20 rounded-[6px] py-1.5 px-3 text-[11px] font-bold text-platform shadow-sm scale-95 group-hover:scale-100 transition-transform">
                        选用生成
                      </button>
                    </div>
                  </div>
                ))}
                <div
                  className="shrink-0 w-[130px] rounded-xl border-2 border-dashed border-border/60 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-platform/40 hover:bg-platform/5 transition-all aspect-[3/4] text-text-muted hover:text-platform"
                  onClick={() => setCurrentView('image_ai')}
                >
                  <Plus size={20} />
                  <span className="text-xs font-medium">更多风格</span>
                </div>
              </div>
            </div>

            {/* RAG References Card */}
            {ragReferences.length > 0 && (
              <Card className="mt-2 glass-panel border-border/60 overflow-hidden mb-2">
                <CardHeader className="py-2.5 px-4 border-b border-border/40 bg-gray-50/50 rounded-t-xl">
                  <CardTitle className="text-xs flex items-center gap-2"><Search size={14} className="text-platform" /> 🔗 检索对标记录 (RAG Context)</CardTitle>
                </CardHeader>
                <CardBody className="p-0">
                  <div className="flex flex-col max-h-[250px] overflow-y-auto custom-scrollbar">
                    {ragReferences.map((ref, i) => (
                      <div key={i} className="p-3 border-b border-border/30 last:border-b-0 hover:bg-gray-50/50 transition-colors">
                        <div className="flex items-start gap-2.5">
                          <span className="shrink-0 w-5 h-5 rounded-md bg-platform/10 text-platform flex items-center justify-center font-bold text-[11px]">{i+1}</span>
                          <div className="flex-1 min-w-0">
                            <div className="text-caption text-text-main font-bold truncate">{ref.title}</div>
                            {ref.desc && <div className="text-xs text-text-muted mt-1.5 leading-relaxed line-clamp-2">{ref.desc}</div>}
                            <div className="text-[10px] text-platform/80 font-semibold mt-2 bg-platform/5 inline-block px-1.5 py-0.5 rounded border border-platform/10">
                              👍 {ref.likes} 原帖互动量
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardBody>
              </Card>
            )}

            <div className="h-4" />
          </div>
        )}
        </div>
      </div>

      {/* 图片放大预览面罩 (Lightbox) */}
      {previewImage && (
        <div 
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setPreviewImage(null)}
        >
          {/* 高亮退出控制球/药丸 */}
          <div 
            className="absolute top-8 right-8 px-5 h-12 bg-white/95 hover:bg-white rounded-full flex items-center justify-center gap-1.5 text-text-main cursor-pointer hover:scale-105 transition-all shadow-[0_8px_32px_rgba(255,255,255,0.15)] z-50 pointer-events-auto"
            onClick={(e) => { e.stopPropagation(); setPreviewImage(null); }}
            title="关闭预览 (或点击外侧空白处)"
          >
            <X size={18} className="text-text-secondary" />
            <span className="text-[14px] font-bold tracking-widest">关闭</span>
          </div>
          <img 
            src={previewImage} 
            alt="预览放大图" 
            className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg shadow-2xl pointer-events-auto"
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()} 
          />
        </div>
      )}

      {/* 发布结果确认叠加层 */}
      {publishResult && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[24px] shadow-2xl border border-border w-full max-w-[400px] overflow-hidden animate-in zoom-in-95 duration-300">
            <div className={`h-2 ${publishResult.status === 'success' ? 'bg-green-500' : 'bg-platform'}`} />
            <div className="p-8 flex flex-col items-center text-center">
              <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-6 ${publishResult.status === 'success' ? 'bg-green-50 text-green-500' : 'bg-red-50 text-platform'}`}>
                {publishResult.status === 'success' ? <CheckCircle2 size={32} /> : <AlertCircle size={32} />}
              </div>
              
              <h3 className="text-[20px] font-bold text-text-main mb-2">
                {publishResult.status === 'success' ? '发布成功' : '发布遇到问题'}
              </h3>
              
              <p className="text-[14px] text-text-secondary leading-relaxed mb-8">
                {publishResult.message}
              </p>

              <div className="flex flex-col gap-3 w-full">
                {publishResult.status === 'success' && publishResult.link && (
                  <Button 
                    variant="action" 
                    className="w-full h-11 font-bold gap-2"
                    onClick={() => window.open(publishResult.link, '_blank')}
                  >
                    <ExternalLink size={16} /> 前往小红书确认
                  </Button>
                )}
                <Button 
                  variant="ghost" 
                  className="w-full h-11 font-bold bg-gray-50 border border-border/60 hover:bg-gray-100"
                  onClick={() => setPublishResult(null)}
                >
                  确认并收起
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
