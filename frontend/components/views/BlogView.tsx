'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Input'
import { LoadingState, EmptyState } from '@/components/ui/Spinner'
import { Card, CardHeader, CardTitle, CardBody } from '@/components/ui/Card'
import { Textarea } from '@/components/ui/Textarea'
import { ModelBadge } from '@/components/ui/ModelBadge'

const BLOG_TYPES = [
  { icon: '📚', name: '经验分享' },
  { icon: '🔧', name: '技术教程' },
  { icon: '💡', name: '观点评论' },
  { icon: '🔍', name: '深度测评' },
  { icon: '📖', name: '生活随笔' },
  { icon: '🗞️', name: '行业报告' },
]

const PLATFORMS = [
  { name: '微信公众号', color: '#07C160' },
  { name: '知乎', color: '#0084FF' },
  { name: '掘金', color: '#F60' },
  { name: 'CSDN', color: '#D03B2F' },
  { name: '个人网站', color: '#555' },
]

const LENGTHS = [
  { label: '短文', sub: '800字' },
  { label: '中篇', sub: '2000字' },
  { label: '长文', sub: '5000字' },
]

const STYLES = ['📐 专业严谨', '😊 轻松口语', '🔬 深度分析', '📖 故事叙述']

export function BlogView() {
  const [state, setState] = useState<'empty' | 'generating' | 'done'>('empty')
  const [topic, setTopic] = useState('')
  const [blogType, setBlogType] = useState('经验分享')
  const [platform, setPlatform] = useState('微信公众号')
  const [length, setLength] = useState('中篇')
  const [activeStyle, setActiveStyle] = useState('📐 专业严谨')

  const handleGenerate = () => {
    if (!topic.trim()) return
    setState('generating')
    setTimeout(() => {
      setState('done')
    }, 3000)
  }

  return (
    <div className="flex xl:grid xl:grid-cols-[280px_1fr] h-full overflow-hidden w-full">
      {/* Left Panel */}
      <div className="bg-white border-r border-border overflow-y-auto p-4 flex flex-col gap-5 w-[280px] xl:w-full shrink-0">
        
        {/* Topic Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">博客主题</span>
          <Input 
            placeholder="输入你想写的主题..." 
            className="mb-2"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
          <div className="flex flex-wrap gap-1 items-center">
            <span className="text-[10.5px] text-text-muted">热门：</span>
            {['职场晋升', 'AI效率', '极简生活'].map((hot, idx) => (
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

        {/* Blog Type Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">博客类型</span>
          <div className="grid grid-cols-2 gap-2">
            {BLOG_TYPES.map(t => (
              <div 
                key={t.name}
                onClick={() => setBlogType(t.name)}
                className={`flex flex-col items-center py-2.5 px-2 border rounded-xl cursor-pointer transition-all duration-150 bg-white hover:border-[#FFD6DC]
                  ${blogType === t.name ? 'border-primary bg-primary-light text-primary' : 'border-border'}`}
              >
                <div className="text-lg mb-0.5">{t.icon}</div>
                <div className="text-[11px] font-medium text-text-secondary">{t.name}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Platform Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">目标平台</span>
          <div className="flex flex-wrap gap-1.5">
            {PLATFORMS.map(p => (
              <div 
                key={p.name}
                onClick={() => setPlatform(p.name)}
                className={`flex items-center gap-1.5 py-1.5 px-3 border-[1.5px] rounded-full cursor-pointer transition-all duration-150 text-[11px] font-medium
                  ${platform === p.name ? 'border-primary bg-primary-light text-primary' : 'border-border bg-white text-text-secondary hover:border-[#FFD6DC]'}`}
              >
                <div className="w-1.5 h-1.5 rounded-full" style={{ background: p.color }} />
                {p.name}
              </div>
            ))}
          </div>
        </div>

        {/* Length Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">文章长度</span>
          <div className="grid grid-cols-3 gap-1.5">
            {LENGTHS.map(l => (
              <div 
                key={l.label}
                onClick={() => setLength(l.label)}
                className={`flex flex-col items-center py-2 rounded-lg border cursor-pointer transition-all duration-150 bg-white hover:border-[#FFD6DC]
                  ${length === l.label ? 'border-primary bg-primary-light' : 'border-border'}`}
              >
                <div className="text-[12px] font-medium text-text-main">{l.label}</div>
                <div className="text-[9px] text-text-muted">{l.sub}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Style Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">写作风格</span>
          <div className="grid grid-cols-2 gap-1.5">
            {STYLES.map(s => (
              <Chip key={s} active={activeStyle === s} onClick={() => setActiveStyle(s)}>
                {s}
              </Chip>
            ))}
          </div>
        </div>

        {/* Options Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">生成选项</span>
          <div className="flex flex-col gap-2.5">
            {[
              { id: 'outline', label: '先生成大纲预览', defaultChecked: true },
              { id: 'seo', label: '自动优化 SEO', defaultChecked: true },
              { id: 'data', label: '加入数据引用', defaultChecked: false },
              { id: 'img', label: '生成配图建议', defaultChecked: true },
            ].map(opt => (
              <label key={opt.id} className="flex items-center justify-between group cursor-pointer">
                <span className="text-[12px] text-text-secondary group-hover:text-text-main transition-colors">{opt.label}</span>
                <input type="checkbox" defaultChecked={opt.defaultChecked} className="accent-primary w-3.5 h-3.5" />
              </label>
            ))}
          </div>
        </div>

        <Button variant="action" onClick={handleGenerate} isLoading={state === 'generating'}>
          ✒️ 生成博客文章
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
                就绪 · 已保存
              </span>
            </div>
            <div className="flex items-center gap-4">
              <ModelBadge category="copywriting" />
              <div className="h-5 w-[1px] bg-border" />
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" className="!h-8 !px-3 text-[12px]">💾 保存草稿</Button>
                <Button variant="primary" size="sm" className="!h-8 !px-4 text-[12px]">🚀 发布文章</Button>
              </div>
            </div>
          </div>
        )}

        <div className="overflow-y-auto p-4 flex flex-col gap-3.5 flex-1 custom-scrollbar">
        {state === 'empty' ? (
          <EmptyState 
            icon="✒️" 
            title="输入主题，AI 生成完整博客" 
            subTitle="大纲规划 · 分段写作 · SEO 优化 支持多平台分发"
            className="bg-white rounded-[10px] border border-border" 
          />
        ) : state === 'generating' ? (
          <LoadingState text="AI 正在构思大纲并分段撰写万字长文..." className="bg-white rounded-[10px] border border-border" />
        ) : (
          <div className="animate-in fade-in slide-in-from-bottom-4 flex flex-col gap-3.5 h-full pb-4">
            <Card className="flex-1 flex flex-col min-h-0">
              <CardHeader className="flex justify-between items-center">
                <CardTitle>📖 文章正文</CardTitle>
                <div className="flex gap-1.5 items-center">
                   <Button variant="ghost" size="sm">润色全文</Button>
                   <Button variant="primary" size="sm">复制全文</Button>
                </div>
              </CardHeader>
              <CardBody className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                <div className="max-w-[700px] mx-auto">
                  <h1 className="text-[24px] font-bold mb-6 text-text-main">职场晋升的10个底层逻辑：为什么努力不一定有结果？</h1>
                  
                  <div className="prose prose-sm text-text-secondary leading-[1.8] space-y-4">
                    <p>在充满竞争的职场环境中，很多人都面临着一个巨大的困惑：为什么我已经拼尽全力，工作完成得无懈可击，却在晋升的机会面前屡屡碰壁？</p>
                    <p>事实上，职场晋升不仅仅是关于技能的磨炼，更是一场关于认知与策略的博弈。以下是为你提炼的10个底层逻辑：</p>
                    
                    <h2 className="text-[18px] font-bold text-text-main mt-8 mb-4">1. 结果导向 vs 过程导向</h2>
                    <p>老板在乎的永远是你的产出，而不是你加班到凌晨几点。学会汇报你的核心贡献，而不是罗列琐碎的过程。</p>
                    
                    <h2 className="text-[18px] font-bold text-text-main mt-8 mb-4">2. 可复用的能力才是壁垒</h2>
                    <p>如果你的技能只能在现在的岗位上生效，那你永远无法适应更高级别的挑战。建立自己的方法论体系，让你在不同部门甚至不同公司都能快速立足。</p>
                    
                    <p className="border-l-4 border-primary/20 pl-4 py-2 italic text-text-muted bg-primary/5 rounded-r-md">
                      “职场的核心逻辑，就是不断提升你解决不确定性问题的能力。”
                    </p>
                    
                    <h2 className="text-[18px] font-bold text-text-main mt-8 mb-4">3. 软实力的隐形权重</h2>
                    <p>当大家的技术水平不相上下时，沟通能力、协调能力和抗压能力就成了决定胜负的关键因子。</p>
                  </div>
                </div>
              </CardBody>
            </Card>

            <div className="grid grid-cols-2 gap-3.5">
              <Card>
                <CardHeader>
                  <CardTitle>🔍 SEO 关键词优化</CardTitle>
                </CardHeader>
                <CardBody padding="sm">
                  <div className="flex flex-wrap gap-1.5">
                    {['职场进阶', '底层逻辑', '职业规划', '晋升机会', '效能管理'].map(k => (
                      <span key={k} className="bg-secondary text-primary font-medium text-[10.5px] px-2 py-0.5 rounded-md">
                        {k}
                      </span>
                    ))}
                  </div>
                </CardBody>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>💡 配图建议</CardTitle>
                </CardHeader>
                <CardBody padding="sm">
                  <p className="text-[11.5px] text-text-secondary">
                    建议使用职场简约风、插画感强的背景，文字醒目清晰，突出「底层逻辑」核心词。
                  </p>
                </CardBody>
              </Card>
            </div>
            
            <div className="h-4" />
          </div>
        )}
      </div></div>
    </div>
  )
}
