'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Input } from '@/components/ui/Input'
import { LoadingState, EmptyState } from '@/components/ui/Spinner'
import { Card, CardHeader, CardTitle, CardBody } from '@/components/ui/Card'
import { Textarea } from '@/components/ui/Textarea'

const VIDEO_TYPES = [
  '📱 短视频 60s', '⚡ 快剪 15s', '🎥 中视频 5min', '📺 长视频 20min', '📷 Vlog', '🔧 教程视频', '🔍 测评视频'
]

const PLATFORMS = [
  { icon: '🎵', name: '抖音' },
  { icon: '📺', name: 'B站' },
  { icon: '📕', name: '小红书' },
  { icon: '▶️', name: 'YouTube' },
  { icon: '💚', name: '视频号' },
  { icon: '🔵', name: '快手' },
]

const RHYTHMS = [
  { label: '快节奏', sub: '爽感强' },
  { label: '中节奏', sub: '均衡' },
  { label: '慢节奏', sub: '深度感' },
]

const STYLES = ['🎙️ 口播解说', '🎬 画面叙事', '✂️ 混剪节奏', '👤 真人出镜']

export function VideoScriptView() {
  const [state, setState] = useState<'empty' | 'generating' | 'done'>('empty')
  const [topic, setTopic] = useState('')
  const [videoType, setVideoType] = useState('📱 短视频 60s')
  const [platform, setPlatform] = useState('📕 小红书')
  const [rhythm, setRhythm] = useState('中节奏')
  const [activeStyle, setActiveStyle] = useState('🎙️ 口播解说')

  const handleGenerate = () => {
    if (!topic.trim()) return
    setState('generating')
    setTimeout(() => {
      setState('done')
    }, 3000)
  }

  return (
    <div className="flex xl:grid xl:grid-cols-[276px_1fr] h-full overflow-hidden w-full gap-2">
      {/* Left Panel */}
      <div className="panel-left w-[276px] xl:w-full shrink-0 flex flex-col mx-2 my-2 transition-all duration-300">
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-5 custom-scrollbar pr-1 -mr-1">
        {/* Topic Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">视频主题</span>
          <Input 
            placeholder="例：10个让你睡得更好的科学方法" 
            className="mb-2"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
          <div className="flex flex-wrap gap-1 items-center">
            <span className="text-[10px] text-text-muted">热门：</span>
            {['晨间routine', 'Excel技巧', '好物开箱'].map((hot, idx) => (
              <React.Fragment key={hot}>
                <span 
                  className="text-[10.5px] text-platform cursor-pointer hover:underline"
                  onClick={() => setTopic(hot)}
                >
                  {hot}
                </span>
                {idx < 2 && <span className="text-[10.5px] text-text-muted">·</span>}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Video Type Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">视频类型</span>
          <div className="flex flex-wrap gap-1.5">
            {VIDEO_TYPES.map(t => (
              <div 
                key={t}
                onClick={() => setVideoType(t)}
                className={`py-1.5 px-3 border rounded-full text-[11px] font-medium cursor-pointer transition-all duration-150
                  ${videoType === t ? 'border-platform bg-platform text-white shadow-sm' : 'border-border/60 bg-white/40 backdrop-blur-md text-text-secondary hover:border-platform/30'}`}
              >
                {t}
              </div>
            ))}
          </div>
        </div>

        {/* Platform Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">目标平台</span>
          <div className="grid grid-cols-2 gap-2">
            {PLATFORMS.map(p => (
              <div 
                key={p.name}
                onClick={() => setPlatform(`${p.icon} ${p.name}`)}
                className={`flex flex-col items-center py-2 px-2 border rounded-xl cursor-pointer transition-all duration-150 bg-white/40 backdrop-blur-md shadow-sm hover:border-platform/30
                  ${platform.includes(p.name) ? 'border-platform bg-platform-light text-platform' : 'border-border/60'}`}
              >
                <div className="text-[18px] mb-0.5">{p.icon}</div>
                <div className="text-[11px] font-medium text-text-secondary">{p.name}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Style Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">拍摄风格</span>
          <div className="grid grid-cols-2 gap-1.5">
            {STYLES.map(s => (
              <Chip key={s} active={activeStyle === s} onClick={() => setActiveStyle(s)}>
                {s}
              </Chip>
            ))}
          </div>
        </div>

        {/* Rhythm Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">视频节奏</span>
          <div className="grid grid-cols-3 gap-1.5">
            {RHYTHMS.map(r => (
              <div 
                key={r.label}
                onClick={() => setRhythm(r.label)}
                className={`flex flex-col items-center py-2 rounded-lg border cursor-pointer transition-all duration-150 bg-white/40 backdrop-blur-md shadow-sm hover:border-platform/30
                  ${rhythm === r.label ? 'border-platform bg-platform-light' : 'border-border/60'}`}
              >
                <div className="text-[12px] font-medium text-text-main">{r.label}</div>
                <div className="text-[9px] text-text-muted">{r.sub}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Script Content Options */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">脚本内容</span>
          <div className="flex flex-col gap-2">
            {[
              { id: 'visual', label: '分镜画面描述', checked: true },
              { id: 'voiceover', label: '旁白 / 配音文稿', checked: true },
              { id: 'camera', label: '镜头运动建议', checked: true },
              { id: 'subtitle', label: '字幕文案', checked: true },
              { id: 'hook', label: '钩子 & 开场设计', checked: true },
            ].map(opt => (
              <label key={opt.id} className="flex items-center justify-between group cursor-pointer">
                <span className="text-[12px] text-text-secondary group-hover:text-text-main transition-colors">{opt.label}</span>
                <input type="checkbox" defaultChecked={opt.checked} className="accent-platform w-3.5 h-3.5" />
              </label>
            ))}
          </div>
        </div>

        </div>

        <div className="shrink-0 pb-1 mt-2 border-t border-border/50 pt-4">
          <Button variant="action" onClick={handleGenerate} isLoading={state === 'generating'}>
            🎞️ 生成视频脚本
          </Button>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden mr-2 my-2">
        {state !== 'empty' && (
          <div className="result-topbar sticky top-0 z-30 animate-in fade-in duration-300 mt-0 mx-0 rounded-t-xl rounded-b-none border-b border-border/50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-platform/10 flex items-center justify-center">
                <span className="text-platform text-lg">📝</span>
              </div>
              <div className="flex flex-col">
                <h2 className="text-[15px] font-bold text-text-main leading-tight">生成结果</h2>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-[11px] text-text-muted flex items-center gap-1.5 select-none font-medium">
                    就绪 · 已规划分镜
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="h-5 w-[1px] bg-border" />
              <div className="flex gap-2">
                <Button variant="primary" size="sm" className="!h-8 !px-4 text-[12px]">🚀 发布脚本</Button>
              </div>
            </div>
          </div>
        )}

        <div className="overflow-y-auto p-4 flex flex-col gap-3.5 flex-1 custom-scrollbar">
        {state === 'empty' ? (
          <EmptyState 
            icon="🎞️" 
            title="填写主题，AI 生成完整视频脚本" 
            subTitle="分镜描述 · 旁白台词 · 镜头运动 时间轴规划 · 钩子设计"
            className="glass-panel rounded-[16px]" 
          />
        ) : state === 'generating' ? (
          <LoadingState text="AI 正在导演您的视觉大片，规划每一个运镜细节..." className="glass-panel rounded-[16px]" />
        ) : (
          <div className="animate-in fade-in slide-in-from-bottom-4 flex flex-col gap-3.5 h-full pb-4">
            
            {/* Hook Card */}
            <Card className="bg-[#FFF8F8] border-platform/20 glass-panel shadow-sm">
               <CardHeader className="pb-2 border-b border-platform/10">
                <CardTitle className="text-platform text-[14px]">🔥 黄金 3 秒钩子 (Hook)</CardTitle>
              </CardHeader>
              <CardBody padding="sm">
                <div className="text-[13px] font-bold text-text-main leading-relaxed">
                  “你敢相信吗？90% 的人都不知道，其实只要换个睡觉姿势，你的深度睡眠就能翻倍！”
                </div>
              </CardBody>
            </Card>

            {/* Script Table Card */}
            <Card className="flex-1 flex flex-col min-h-0 glass-panel border-none shadow-sm">
              <CardHeader className="flex justify-between items-center border-b border-border/40 pb-3 mb-2">
                <CardTitle>📋 详细分镜脚本</CardTitle>
                <div className="flex gap-1.5 items-center">
                   <Button variant="ghost" size="sm">润色</Button>
                   <Button variant="primary" size="sm">导出脚本</Button>
                </div>
              </CardHeader>
              <CardBody className="flex-1 overflow-y-auto p-0 custom-scrollbar">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-secondary/50 border-b border-border">
                      <th className="py-2.5 px-4 text-[11px] font-bold text-text-muted uppercase w-[80px]">分镜</th>
                      <th className="py-2.5 px-4 text-[11px] font-bold text-text-muted uppercase">画面 & 运镜</th>
                      <th className="py-2.5 px-4 text-[11px] font-bold text-text-muted uppercase">旁白台词</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { id: '01', visual: '近景：手拿闹钟，周围光线灰暗。镜头快速拉近。', audio: '别再抱怨第二天起不来了！' },
                      { id: '02', visual: '特写：手机屏幕对比图（普通姿势 vs 科学姿势）。', audio: '科学研究表明，枕头的高度和倾斜角度，直接决定了你的心率。' },
                      { id: '03', visual: '中景：博主演示正确的侧卧姿势，旁边加虚线箭头标注。', audio: '试着把枕头垫在膝盖中间，这能瞬间释放腰椎压力。' },
                      { id: '04', visual: '全景：博主在阳光下醒来，神清气爽。', audio: '坚持一周，你会回来感谢我的！' },
                    ].map((row, i) => (
                      <tr key={i} className="border-b border-border-light hover:bg-secondary/20 transition-colors">
                        <td className="py-3 px-4 text-[12px] font-mono font-bold text-platform">{row.id}</td>
                        <td className="py-3 px-4 text-[12.5px] text-text-main leading-relaxed">{row.visual}</td>
                        <td className="py-3 px-4 text-[12.5px] italic text-text-secondary leading-relaxed">“{row.audio}”</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardBody>
            </Card>

            <div className="h-4" />
          </div>
        )}
        </div>
      </div>
    </div>
  )
}
