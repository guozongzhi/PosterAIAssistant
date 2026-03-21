'use client'

import React, { useState } from 'react'
import { ContentService, MCPService } from '@/services/api'
import { GeneratePostRequest, GeneratePostResponse } from '@/types/api'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardBody } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { LoadingState, EmptyState } from '@/components/ui/Spinner'
import { Textarea } from '@/components/ui/Textarea'
import { ModelBadge } from '@/components/ui/ModelBadge'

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
  const [topic, setTopic] = useState("加载中...")
  const [style, setStyle] = useState("种草安利")
  const [length, setLength] = useState<'short' | 'medium' | 'long'>("medium")
  const [autoTags, setAutoTags] = useState(true)
  const [hitElements, setHitElements] = useState(true)
  
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<GeneratePostResponse | null>(null)
  const [dynamicTopics, setDynamicTopics] = useState<any[]>([])

  // 1. 初始化时抓取实时热门主题
  React.useEffect(() => {
    const fetchTopics = async () => {
      try {
        const res = await MCPService.getInspireFeed("全部")
        if (res.code === 200 && res.data && res.data.length > 0) {
          const formatted = res.data.slice(0, 4).map((item: any) => ({
            text: item.title,
            heat: `${(item.likes / 10000).toFixed(1)}w 赞 · 实时`,
            hot: item.likes > 50000
          }))
          setDynamicTopics(formatted)
          setTopic(formatted[0].text)
        } else {
            // 回退到默认值
            setDynamicTopics(TOPICS)
            setTopic(TOPICS[0].text)
        }
      } catch (e) {
        setDynamicTopics(TOPICS)
        setTopic(TOPICS[0].text)
      }
    }
    fetchTopics()
  }, [])

  const handleGenerate = async () => {
    try {
      setIsLoading(true)
      const req: GeneratePostRequest = {
        topic,
        style,
        length,
        auto_tags: autoTags,
        hit_elements: hitElements
      }
      const res = await ContentService.generatePost(req)
      if (res.code === 200 && res.data) {
        setResult(res.data)
      } else {
        alert(res.message || '生成失败')
      }
    } catch (err) {
      console.error('Failed to generate post', err)
      alert('服务请求失败')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex xl:grid xl:grid-cols-[270px_1fr] h-full overflow-hidden w-full">
      {/* Left Panel */}
      <div className="bg-white border-r border-border overflow-y-auto p-4 flex flex-col gap-5 w-[270px] xl:w-full shrink-0">
        
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">选择主题 (实时热门)</span>
          <div className="flex flex-col gap-2">
            {dynamicTopics.length === 0 ? (
              <div className="text-[11px] text-text-muted p-4 text-center bg-gray-50 rounded-lg animate-pulse">正在同步全网热榜...</div>
            ) : dynamicTopics.map(t => (
              <div 
                key={t.text}
                onClick={() => setTopic(t.text)}
                className={`border rounded-[9px] py-2.5 px-3 cursor-pointer transition-all duration-150 relative overflow-hidden bg-white hover:border-[#FFD6DC]
                  before:content-[''] before:absolute before:left-0 before:top-0 before:bottom-0 before:w-[3px] before:bg-transparent before:transition-all duration-150
                  hover:before:bg-primary
                  ${topic === t.text ? 'border-primary bg-primary-light before:bg-primary' : 'border-border'}`}
              >
                <div className="flex items-start justify-between mb-1">
                  <div className="text-[12.5px] font-semibold leading-[1.4] text-text-main line-clamp-1">#{t.text}</div>
                  {t.hot && <div className="text-[10px] text-[#EF4444] font-semibold flex items-center gap-[3px]">热</div>}
                </div>
                <div className="text-[10.5px] text-text-muted">{t.heat}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Style Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">笔记风格</span>
          <div className="grid grid-cols-2 gap-1.5">
            {STYLES.map(s => (
              <Chip key={s.text} active={style === s.text} emoji={s.emoji} onClick={() => setStyle(s.text)}>
                {s.text}
              </Chip>
            ))}
          </div>
        </div>

        {/* Length Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">文章长度</span>
          <div className="flex gap-[5px]">
            <Chip variant="len" active={length === 'short'} onClick={() => setLength('short')}>
              短篇<div className="text-[9px] text-text-muted mt-[1px]">150字</div>
            </Chip>
            <Chip variant="len" active={length === 'medium'} onClick={() => setLength('medium')}>
              中篇<div className="text-[9px] text-text-muted mt-[1px]">350字</div>
            </Chip>
            <Chip variant="len" active={length === 'long'} onClick={() => setLength('long')}>
              长篇<div className="text-[9px] text-text-muted mt-[1px]">600字</div>
            </Chip>
          </div>
        </div>

        {/* Settings Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">发布设置</span>
          <div className="flex flex-col gap-2">
            <label className="flex items-center justify-between text-xs text-text-secondary cursor-pointer">
              <span>自动添加话题标签</span>
              <div 
                className={`w-[34px] h-[18px] rounded-full relative transition-all duration-200 ${autoTags ? 'bg-primary' : 'bg-[#E5E5E5]'}`}
                onClick={() => setAutoTags(!autoTags)}
              >
                <div className={`w-3.5 h-3.5 bg-white rounded-full absolute top-[2px] transition-all duration-200 ${autoTags ? 'right-[2px]' : 'left-[2px]'}`} />
              </div>
            </label>
            <label className="flex items-center justify-between text-xs text-text-secondary cursor-pointer">
              <span>加入爆款元素</span>
              <div 
                className={`w-[34px] h-[18px] rounded-full relative transition-all duration-200 ${hitElements ? 'bg-primary' : 'bg-[#E5E5E5]'}`}
                onClick={() => setHitElements(!hitElements)}
              >
                <div className={`w-3.5 h-3.5 bg-white rounded-full absolute top-[2px] transition-all duration-200 ${hitElements ? 'right-[2px]' : 'left-[2px]'}`} />
              </div>
            </label>
          </div>
        </div>

        <div className="mt-auto pt-4">
          <Button variant="action" onClick={handleGenerate} isLoading={isLoading}>
            ✨ 一键生成爆款笔记
          </Button>
        </div>
      </div>

      {/* Right Panel */}
      <div className="bg-background flex flex-col flex-1 min-w-0 h-full overflow-hidden">
        {!isLoading && !!result && (
          <div className="bg-white border-b border-border px-6 py-3 flex items-center justify-between shrink-0 animate-in fade-in duration-300">
            <div className="flex items-center gap-3">
              <h2 className="text-[15px] font-bold text-text-main">生成笔记</h2>
              <div className="h-4 w-[1px] bg-border mx-1" />
              <span className="text-[11px] text-text-muted flex items-center gap-1.5 select-none">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                就绪 · 爆款预警
              </span>
            </div>
            <div className="flex items-center gap-4">
              <ModelBadge category="copywriting" />
              <div className="h-5 w-[1px] bg-border" />
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" className="!h-8 !px-3 text-[12px]">💾 保存草稿</Button>
                <Button variant="primary" size="sm" className="!h-8 !px-4 text-[12px]">🚀 发布笔记</Button>
              </div>
            </div>
          </div>
        )}

        <div className="overflow-y-auto p-4 flex flex-col gap-3.5 flex-1 custom-scrollbar">
        {isLoading ? (
          <LoadingState text="AI 正在深度思考并撰写爆款文案..." className="bg-white rounded-[10px] border border-border" />
        ) : !result ? (
          <EmptyState title="准备就绪" subTitle="在左侧选择主题和风格后，点击生成按钮" className="bg-white rounded-[10px] border border-border" />
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-white border border-border rounded-[10px] py-3 px-3.5">
                <div className="text-[22px] font-bold text-primary mb-0.5">{result.predict_score}</div>
                <div className="text-[10.5px] text-text-muted">预估爆款分</div>
              </div>
              <div className="bg-white border border-border rounded-[10px] py-3 px-3.5">
                <div className="text-[22px] font-bold text-primary mb-0.5">{result.word_count}</div>
                <div className="text-[10.5px] text-text-muted">字数</div>
              </div>
              <div className="bg-white border border-border rounded-[10px] py-3 px-3.5">
                <div className="text-[22px] font-bold text-primary mb-0.5">{result.tags?.length || 0}</div>
                <div className="text-[10.5px] text-text-muted">话题标签数</div>
              </div>
            </div>

            {/* Title */}
            <Card>
              <CardHeader className="flex flex-row justify-between items-center">
                <CardTitle>📌 标题</CardTitle>
                <div className="flex gap-1.5 items-center">
                  <Button variant="ghost" size="sm">换一版</Button>
                </div>
              </CardHeader>
              <CardBody padding="sm">
                <Textarea bare rows={2} className="text-[15px] font-semibold text-text-main" defaultValue={result.title} />
              </CardBody>
            </Card>

            {/* Body */}
            <Card>
              <CardHeader>
                <CardTitle>📝 正文</CardTitle>
                <div className="flex gap-1.5 items-center">
                  <Button variant="ghost" size="sm">重写段落</Button>
                  <Button variant="ghost" size="sm">AI 润色</Button>
                  <Button variant="primary" size="sm" onClick={() => navigator.clipboard.writeText(result.body)}>复制全文</Button>
                </div>
              </CardHeader>
              <CardBody>
                <Textarea bare rows={11} className="text-[13px] text-[#444] leading-[1.85]" defaultValue={result.body} />
              </CardBody>
              {result.tags && result.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 py-[11px] px-[15px] border-t border-border-light">
                  {result.tags.map(tag => (
                    <Chip key={tag} variant="tag">{tag}</Chip>
                  ))}
                </div>
              )}
            </Card>

            {/* Cover Suggestions */}
            <Card>
              <CardHeader>
                <CardTitle>🖼️ 封面风格建议</CardTitle>
                <div className="flex gap-1.5 items-center">
                  <Button variant="ghost" size="sm" onClick={() => alert('跳转到图片AI...')}>去生成封面</Button>
                </div>
              </CardHeader>
              <CardBody>
                <div className="grid grid-cols-3 gap-[9px]">
                  {/* Mock image placeholders with exact DOM structure of V5 prototype */}
                  {[1, 2, 3].map((idx) => (
                    <div key={idx} className={`relative rounded-[9px] overflow-hidden cursor-pointer border-2 transition-all duration-150 aspect-[3/4] group ${idx === 1 ? 'border-primary' : 'border-transparent hover:border-primary'}`}>
                      <div className="absolute inset-0 bg-gradient-to-br from-[#FFD6DC] to-[#FFF0F2] flex items-center justify-center text-primary font-bold text-2xl opacity-60">
                        风格 {idx}
                      </div>
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center justify-center flex-col gap-1.5">
                        <button className="bg-white/90 hover:bg-white border-none rounded-[6px] py-1.5 px-3 text-[11.5px] font-semibold cursor-pointer transition-all duration-120 text-text-main">
                          选用此风格
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>

            <div className="h-4" />
          </>
        )}
        </div>
      </div>
    </div>
  )
}
