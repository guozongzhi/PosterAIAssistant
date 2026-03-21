'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Input'
import { LoadingState, EmptyState } from '@/components/ui/Spinner'
import { ModelBadge } from '@/components/ui/ModelBadge'
import { Card, CardHeader, CardTitle, CardBody } from '@/components/ui/Card'
import { Textarea } from '@/components/ui/Textarea'

const FORMATS = ['读书笔记', '金句摘录', '思维导图', '小红书文案']
const CHAPTERS = [
  { num: '第一章', title: '拥抱现实，应对现实' },
  { num: '第二章', title: '用五步流程实现目标' },
  { num: '第三章', title: '做到头脑极度开放' },
  { num: '第四章', title: '理解人与人大不相同' },
  { num: '第五章', title: '学习如何有效决策' },
]

export function BookBreakdownView() {
  const [state, setState] = useState<'empty' | 'searched' | 'generating' | 'done'>('empty')
  const [query, setQuery] = useState('')
  const [activeChapter, setActiveChapter] = useState('第一章')
  const [format, setFormat] = useState('读书笔记')

  const handleSearch = () => {
    if (!query.trim()) return
    setState('searched')
  }

  const handleGenerate = () => {
    setState('generating')
    setTimeout(() => {
      setState('done')
    }, 2500)
  }

  return (
    <div className="flex xl:grid xl:grid-cols-[270px_1fr] h-full overflow-hidden w-full">
      {/* Left Panel */}
      <div className="bg-white border-r border-border overflow-y-auto p-4 flex flex-col gap-[20px] w-[270px] xl:w-full shrink-0">
        
        {/* Search Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">搜索书籍</span>
          <div className="flex gap-[7px] mb-[9px]">
            <Input 
              placeholder="输入书名、作者 or ISBN" 
              className="flex-1"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
            <Button variant="primary" className="whitespace-nowrap !py-1 !px-[14px] !text-[12px]" onClick={handleSearch}>
              搜索
            </Button>
          </div>
          <div className="flex flex-wrap gap-[5px] items-center">
            <span className="text-[10.5px] text-text-muted">热门：</span>
            {['原则', '认知觉醒', '被讨厌的勇气'].map((hot, idx) => (
              <React.Fragment key={hot}>
                <span 
                  className="text-[10.5px] text-primary cursor-pointer hover:underline"
                  onClick={() => { setQuery(hot); setState('searched') }}
                >
                  {hot}
                </span>
                {idx < 2 && <span className="text-[10.5px] text-text-muted">·</span>}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Info Section */}
        {(state === 'searched' || state === 'generating' || state === 'done') && (
          <div className="animate-in fade-in slide-in-from-top-4 duration-300">
            <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">书籍信息</span>
            <div className="flex gap-3 mb-2">
              <div 
                className="w-[68px] h-[96px] rounded-[6px] text-white text-[13px] font-bold p-2.5 flex items-end leading-[1.2] shadow-[2px_2px_8px_rgba(0,0,0,0.15)] shrink-0 break-all"
                style={{ background: 'linear-gradient(135deg, #FF6B6B, #FF2442)' }}
              >
                原则<br />Principles
              </div>
              <div>
                <div className="text-[15px] font-semibold mb-1">原则</div>
                <div className="text-[11px] text-text-muted mb-2">瑞·达利欧 / 2018年 / 中信出版社</div>
                <div className="flex gap-1 flex-wrap">
                  {['管理', '哲学', '投资', '传记'].map(tag => (
                    <span key={tag} className="text-[9px] bg-secondary text-text-secondary py-[1px] px-1.5 rounded">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Chapters Section */}
        {(state === 'searched' || state === 'generating' || state === 'done') && (
          <div className="animate-in fade-in slide-in-from-top-4 duration-500">
            <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">目录章节</span>
            <div className="flex flex-col gap-1.5 max-h-[150px] overflow-y-auto pr-1 custom-scrollbar">
              {CHAPTERS.map(ch => (
                <div 
                  key={ch.num} 
                  onClick={() => setActiveChapter(ch.num)}
                  className={`flex justify-between items-center py-2 px-3 border rounded-lg cursor-pointer transition-all duration-150 bg-white hover:border-[#FFD6DC]
                    ${activeChapter === ch.num ? 'border-primary bg-primary-light' : 'border-border'}`}
                >
                  <div>
                    <div className="text-[10px] text-primary font-semibold mb-[2px]">{ch.num}</div>
                    <div className="text-[12px] font-medium text-text-main">{ch.title}</div>
                  </div>
                  <span className={`text-[14px] ${activeChapter === ch.num ? 'text-primary' : 'text-text-muted'}`}>
                    ›
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Format Section */}
        {(state === 'searched' || state === 'generating' || state === 'done') && (
          <div className="animate-in fade-in slide-in-from-top-4 duration-700">
            <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">输出格式</span>
            <div className="grid grid-cols-2 gap-1.5 mb-[10px]">
              {FORMATS.map(f => (
                <Chip key={f} active={format === f} onClick={() => setFormat(f)}>
                  {f}
                </Chip>
              ))}
            </div>
            <Button variant="action" onClick={handleGenerate} isLoading={state === 'generating'}>
              📖 生成拆解内容
            </Button>
          </div>
        )}
      </div>

      {/* Right Panel */}
      <div className="bg-background flex flex-col flex-1 min-w-0 h-full overflow-hidden">
        {state === 'done' && (
          <div className="bg-white border-b border-border px-6 py-3 flex items-center justify-between shrink-0 animate-in fade-in duration-300">
            <div className="flex items-center gap-3">
              <h2 className="text-[15px] font-bold text-text-main">书籍拆解</h2>
              <div className="h-4 w-[1px] bg-border mx-1" />
              <span className="text-[11px] text-text-muted flex items-center gap-1.5 select-none">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                就绪 · 已领悟
              </span>
            </div>
            <div className="flex items-center gap-4">
              <ModelBadge category="llm" />
              <div className="h-5 w-[1px] bg-border" />
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" className="!h-8 !px-3 text-[12px]">💾 保存笔记</Button>
                <Button variant="primary" size="sm" className="!h-8 !px-4 text-[12px]">🚀 发布到小红书</Button>
              </div>
            </div>
          </div>
        )}

        <div className="overflow-y-auto p-4 flex flex-col gap-3.5 flex-1 custom-scrollbar">
          {(state === 'empty' || state === 'searched') ? (
            <EmptyState 
              icon="📖" 
              title="搜索一本书开始拆解" 
              subTitle="精华提炼 · 金句摘录 一键生成小红书笔记"
              className="bg-white rounded-[10px] border border-border" 
            />
          ) : state === 'generating' ? (
            <LoadingState text="AI 正在深度拆书，提取核心原理与金句..." className="bg-white rounded-[10px] border border-border" />
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-4 flex flex-col gap-3.5 h-full">

              {/* Title */}
              <Card>
                <CardHeader className="flex flex-row justify-between items-center">
                  <CardTitle>📌 笔记标题</CardTitle>
                  <div className="flex gap-1.5 items-center">
                    <Button variant="ghost" size="sm">换一版</Button>
                  </div>
                </CardHeader>
                <CardBody padding="sm">
                  <Textarea bare rows={2} className="text-[15px] font-semibold text-text-main" defaultValue={'读完这本豆瓣8.1分的《原则》，我真的顿悟了！💡'} />
                </CardBody>
              </Card>

              {/* Body */}
              <Card className="flex-1 flex flex-col">
                <CardHeader>
                  <CardTitle>📝 拆解正文 ({activeChapter})</CardTitle>
                  <div className="flex gap-1.5 items-center">
                    <Button variant="ghost" size="sm">AI 润色</Button>
                    <Button variant="primary" size="sm" onClick={() => navigator.clipboard.writeText('...')} >复制全文</Button>
                  </div>
                </CardHeader>
                <CardBody className="flex-1">
                  <Textarea 
                    bare 
                    rows={10} 
                    className="text-[13px] text-[#444] leading-[1.85] h-full" 
                    defaultValue={`《原则》不仅是一本商业书，更是一本人生指南！特别是第一章“拥抱现实，应对现实”，真的让我醍醐灌顶！\n\n🎯 核心思考：\n达利欧认为，做一个极度求真、极度透明的人，是实现目标的关键。\n\n💡 3个让你顿悟的金句：\n1️⃣ “真相（或者说精准理解现实）是任何良好结果的根本依据。”\n2️⃣ “痛苦+反思=进步。”（这句话建议狠狠打在公屏上！）\n3️⃣ “不要让痛苦妨碍进步。”\n\n📌 我的感悟：\n之前遇到挫折总是下意识逃避，但现在明白，直面现实的痛苦，去反思，这才是进化的垫脚石！大家冲呀！`} 
                  />
                </CardBody>
                <div className="flex flex-wrap gap-1.5 py-[11px] px-[15px] border-t border-border-light">
                  {['#原则', '#读书笔记', '#个人成长', '#认知觉醒', '#好书推荐'].map(tag => (
                    <Chip key={tag} variant="tag">{tag}</Chip>
                  ))}
                </div>
              </Card>

              <div className="h-4" />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
