'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Input'
import { LoadingState, EmptyState } from '@/components/ui/Spinner'
import { Card, CardHeader, CardTitle, CardBody } from '@/components/ui/Card'
import { Textarea } from '@/components/ui/Textarea'
import { ModelBadge } from '@/components/ui/ModelBadge'

const PODCAST_TYPES = [
  { icon: '🎤', name: '主题讲解' },
  { icon: '🗣️', name: '访谈对话' },
  { icon: '📰', name: '新闻评述' },
  { icon: '💬', name: '圆桌讨论' },
  { icon: '📖', name: '故事叙述' },
  { icon: '🔥', name: '辩论激辩' },
]

const DURATIONS = [
  { label: '5分钟', sub: '速览版' },
  { label: '15分钟', sub: '常规版' },
  { label: '30分钟', sub: '深度版' },
  { label: '60分钟', sub: '完整版' },
]

const STYLES = ['🧘 沉稳深度', '😄 轻松有趣', '🔥 激情犀利', '🌱 温暖治愈']

export function PodcastView() {
  const [state, setState] = useState<'empty' | 'generating' | 'done'>('empty')
  const [topic, setTopic] = useState('')
  const [podcastType, setPodcastType] = useState('主题讲解')
  const [duration, setDuration] = useState('15分钟')
  const [activeStyle, setActiveStyle] = useState('🧘 沉稳深度')
  const [guests, setGuests] = useState([
    { id: 1, name: '主持人', role: '负责人引导话题与提问', isHost: true },
    { id: 2, name: '嘉宾 A', role: '行业专家 / 经历分享者', isHost: false },
  ])

  const handleGenerate = () => {
    if (!topic.trim()) return
    setState('generating')
    setTimeout(() => {
      setState('done')
    }, 3000)
  }

  const removeGuest = (id: number) => {
    setGuests(guests.filter(g => g.id !== id))
  }

  const addGuest = () => {
    const nextId = guests.length + 1
    setGuests([...guests, { id: nextId, name: `嘉宾 ${String.fromCharCode(64 + nextId - 1)}`, role: '分享者 / 评论家', isHost: false }])
  }

  return (
    <div className="flex xl:grid xl:grid-cols-[276px_1fr] h-full overflow-hidden w-full">
      {/* Left Panel */}
      <div className="bg-white border-r border-border overflow-y-auto p-4 flex flex-col gap-5 w-[276px] xl:w-full shrink-0">
        
        {/* Topic Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">播客主题</span>
          <Input 
            placeholder="例：如何在30岁重新定义职业方向" 
            className="mb-2"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
          <div className="flex flex-wrap gap-1 items-center">
            <span className="text-[10px] text-text-muted">热门：</span>
            {['AI创业', '财务自由', '大厂故事'].map((hot, idx) => (
              <React.Fragment key={hot}>
                <span 
                  className="text-[10.5px] text-primary cursor-pointer hover:underline"
                  onClick={() => setTopic(hot)}
                >
                  {hot}
                </span>
                {idx < 2 && <span className="text-[10.5px] text-text-muted">·</span>}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Podcast Type Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">播客类型</span>
          <div className="grid grid-cols-2 gap-2">
            {PODCAST_TYPES.map(t => (
              <div 
                key={t.name}
                onClick={() => setPodcastType(t.name)}
                className={`flex flex-col items-center py-2.5 px-2 border rounded-xl cursor-pointer transition-all duration-150 bg-white hover:border-[#FFD6DC]
                  ${podcastType === t.name ? 'border-primary bg-primary-light text-primary' : 'border-border'}`}
              >
                <div className="text-lg mb-0.5">{t.icon}</div>
                <div className="text-[11px] font-medium text-text-secondary">{t.name}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Duration Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">节目时长</span>
          <div className="grid grid-cols-2 gap-1.5">
            {DURATIONS.map(d => (
              <div 
                key={d.label}
                onClick={() => setDuration(d.label)}
                className={`flex flex-col items-center py-2 rounded-lg border cursor-pointer transition-all duration-150 bg-white hover:border-[#FFD6DC]
                  ${duration === d.label ? 'border-primary bg-primary-light' : 'border-border'}`}
              >
                <div className="text-[12px] font-medium text-text-main">{d.label}</div>
                <div className="text-[9px] text-text-muted">{d.sub}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Guests Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">节目角色</span>
          <div className="flex flex-col gap-2.5">
            {guests.map(g => (
              <div key={g.id} className="flex items-center gap-3 p-2.5 bg-secondary rounded-[10px] border border-border group">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white text-[13px] shrink-0
                  ${g.isHost ? 'bg-primary' : 'bg-[#1E6BB8]'}`}>
                  {g.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[12px] font-semibold text-text-main">{g.name}</div>
                  <div className="text-[10px] text-text-muted truncate">{g.role}</div>
                </div>
                {g.isHost ? (
                  <span className="text-[10px] font-bold text-primary/60 px-2">必选</span>
                ) : (
                  <button 
                    onClick={() => removeGuest(g.id)}
                    className="text-[10px] text-[#EF4444] font-medium hover:underline opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    移除
                  </button>
                )}
              </div>
            ))}
            <button 
              onClick={addGuest}
              className="py-2.5 border-2 border-dashed border-border rounded-[10px] text-[12px] text-text-muted hover:border-primary hover:text-primary hover:bg-primary/5 transition-all font-medium"
            >
              ＋ 添加嘉宾
            </button>
          </div>
        </div>

        {/* Style Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">播客风格</span>
          <div className="grid grid-cols-2 gap-1.5">
            {STYLES.map(s => (
              <Chip key={s} active={activeStyle === s} onClick={() => setActiveStyle(s)}>
                {s}
              </Chip>
            ))}
          </div>
        </div>

        {/* Output Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">输出内容</span>
          <div className="flex flex-col gap-2">
            {[
              { id: 'script', label: '完整对话台词稿', checked: true },
              { id: 'questions', label: '分段问题清单', checked: true },
              { id: 'bgm', label: '背景音乐建议', checked: true },
              { id: 'srt', label: 'SRT 字幕文件', checked: false },
            ].map(opt => (
              <label key={opt.id} className="flex items-center justify-between group cursor-pointer">
                <span className="text-[12px] text-text-secondary group-hover:text-text-main transition-colors">{opt.label}</span>
                <input type="checkbox" defaultChecked={opt.checked} className="accent-primary w-3.5 h-3.5" />
              </label>
            ))}
          </div>
        </div>

        <Button variant="action" onClick={handleGenerate} isLoading={state === 'generating'}>
          🎙️ 生成播客脚本
        </Button>
      </div>

      {/* Right Panel */}
      <div className="bg-background flex flex-col flex-1 min-w-0 h-full overflow-hidden">
        {state !== 'empty' && (
          <div className="bg-white border-b border-border px-6 py-3 flex items-center justify-between shrink-0 animate-in fade-in duration-300">
            <div className="flex items-center gap-3">
              <h2 className="text-[15px] font-bold text-text-main">生成结果</h2>
              <div className="h-4 w-[1px] bg-border mx-1" />
              <span className="text-[11px] text-text-muted flex items-center gap-1.5 select-none">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                就绪 · 分角色脚本
              </span>
            </div>
            <div className="flex items-center gap-4">
              <ModelBadge category="podcast" />
              <div className="h-5 w-[1px] bg-border" />
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" className="!h-8 !px-3 text-[12px]">💾 保存草稿</Button>
                <Button variant="primary" size="sm" className="!h-8 !px-4 text-[12px]">🚀 发布节目</Button>
              </div>
            </div>
          </div>
        )}

        <div className="overflow-y-auto p-4 flex flex-col gap-3.5 flex-1 custom-scrollbar">
        {state === 'empty' ? (
          <EmptyState 
            icon="🎙️" 
            title="填写主题，AI 生成完整播客" 
            subTitle="对话台词 · 问题清单 · 配乐方案 支持多嘉宾角色"
            className="bg-white rounded-[10px] border border-border" 
          />
        ) : state === 'generating' ? (
          <LoadingState text="AI 正在分饰多角，撰写带有场景感的播客脚本..." className="bg-white rounded-[10px] border border-border" />
        ) : (
          <div className="animate-in fade-in slide-in-from-bottom-4 flex flex-col gap-3.5 h-full pb-4">
            
            {/* Playback Controls */}
            <Card className="bg-[#111] text-white">
              <CardBody padding="sm" className="flex items-center gap-4">
                <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-white cursor-pointer hover:scale-105 transition-transform">
                  ▶
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-semibold mb-1 truncate">AI 播客试听预览 - {topic}</div>
                  <div className="h-1 bg-white/20 rounded-full w-full">
                    <div className="h-full bg-primary rounded-full w-[20%]" />
                  </div>
                </div>
                <div className="text-[11px] font-mono text-white/60">02:45 / 15:00</div>
              </CardBody>
            </Card>

            {/* Script Card */}
            <Card className="flex-1 flex flex-col">
              <CardHeader className="flex justify-between items-center">
                <CardTitle>🎙️ 对话台词稿</CardTitle>
                <div className="flex gap-1.5 items-center">
                  <Button variant="ghost" size="sm">润色</Button>
                  <Button variant="primary" size="sm">导出脚本</Button>
                </div>
              </CardHeader>
              <CardBody className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                <div className="space-y-6">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-[11px] font-bold text-white shrink-0">主</div>
                    <div className="flex-1 bg-secondary p-3 rounded-r-[12px] rounded-bl-[12px]">
                      <div className="text-[11px] font-bold text-primary mb-1">主持人</div>
                      <div className="text-[12.5px] leading-[1.7] text-text-main">
                        （背景音乐渐入）欢迎收听本期节目。今天我们要聊的话题非常现实，但也充满希望 —— 30岁，职场的下半场，我们该如何重新定义自己的职业方向？
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3 flex-row-reverse">
                    <div className="w-8 h-8 rounded-full bg-[#1E6BB8] flex items-center justify-center text-[11px] font-bold text-white shrink-0">嘉</div>
                    <div className="flex-1 bg-[#F0F7FF] p-3 rounded-l-[12px] rounded-br-[12px]">
                      <div className="text-[11px] font-bold text-[#1E6BB8] mb-1 text-right">嘉宾 A</div>
                      <div className="text-[12.5px] leading-[1.7] text-text-main">
                        主持人好，听众朋友们好。其实，30岁并不是终点，相反，基于过去几年的职场积累，现在的我们反而更有底气去做真正的选择。
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-[11px] font-bold text-white shrink-0">主</div>
                    <div className="flex-1 bg-secondary p-3 rounded-r-[12px] rounded-bl-[12px]">
                      <div className="text-[11px] font-bold text-primary mb-1">主持人</div>
                      <div className="text-[12.5px] leading-[1.7] text-text-main">
                        很有道理。那么对于一个在大厂待了五年的年轻人来说，转向初创型公司，或者是尝试副业创业，你觉得最大的挑战是什么？
                      </div>
                    </div>
                  </div>
                </div>
              </CardBody>
            </Card>

            <div className="h-4" />
          </div>
        )}
      </div></div>
    </div>
  )
}
