'use client'

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardBody } from '@/components/ui/Card'
import { Textarea } from '@/components/ui/Textarea'
import { LoadingState } from '@/components/ui/Spinner'

const AVATARS = [
  { id: 'av1', name: '小雅', hot: true, color: 'from-[#FFB2C3] to-[#FFD6E8]' },
  { id: 'av2', name: '云朵', hot: false, color: 'from-[#A1D4FF] to-[#DDF0FF]' },
  { id: 'av3', name: '小明', hot: false, color: 'from-[#A7E8C8] to-[#DFF6EA]' },
]

const VOICES = [
  { id: 'v1', name: '温暖女声', tag: '亲切 · 适合种草推荐' },
  { id: 'v2', name: '活力少女', tag: '活泼 · 适合测评分享' },
  { id: 'v3', name: '知性姐姐', tag: '稳重 · 适合教程干货' },
  { id: 'v4', name: '专业男声', tag: '沉稳 · 适合书单书评' },
]

export function DigitalHumanView() {
  const [activeTab, setActiveTab] = useState(2) // 1: 选形象, 2: 写文案, 3: 选音色, 4: 生成
  const [avatar, setAvatar] = useState('av1')
  const [voice, setVoice] = useState('v1')
  const [script, setScript] = useState('大家好！今天给大家分享一下我最近超爱用的防晒攻略，简单几步，让你整个夏天白白的！记得收藏哦～')

  const [speed, setSpeed] = useState(10)
  const [volume, setVolume] = useState(85)
  const [blur, setBlur] = useState(4)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false)

  const handleGenerate = () => {
    setActiveTab(4)
    setIsGenerating(true)
    setTimeout(() => {
      setIsGenerating(false)
    }, 3500)
  }

  return (
    <div className="flex xl:grid xl:grid-cols-[1fr_300px] h-full overflow-hidden w-full gap-2">
      {/* Left Panel */}
      <div className="panel-left flex-1 min-w-0 flex flex-col mx-2 my-2 transition-all duration-300">
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-[20px] custom-scrollbar pr-1 -mr-1">
        
        {/* Steps */}
        <div className="flex justify-between border-b border-border pb-3 mb-2 shrink-0">
          {[
            { num: 1, label: '选形象', status: activeTab > 1 ? 'done' : activeTab === 1 ? 'current' : 'pending' },
            { num: 2, label: '写文案', status: activeTab > 2 ? 'done' : activeTab === 2 ? 'current' : 'pending' },
            { num: 3, label: '选音色', status: activeTab > 3 ? 'done' : activeTab === 3 ? 'current' : 'pending' },
            { num: 4, label: '生成', status: activeTab === 4 ? 'current' : 'pending' },
          ].map((step, idx) => (
            <div key={idx} className={`flex flex-col items-center gap-1.5 flex-1 relative
              ${idx !== 3 && 'after:content-[""] after:absolute after:top-[11px] after:left-1/2 after:w-full after:h-[2px] after:z-0'}
              ${step.status === 'done' ? 'after:bg-platform' : step.status === 'current' ? 'after:bg-gradient-to-r after:from-primary after:via-primary/50 after:to-border' : 'after:bg-border'}
            `}>
              <div className={`w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center z-10 border-2 transition-colors duration-200
                ${step.status === 'done' ? 'bg-platform text-white border-platform' : step.status === 'current' ? 'bg-white/40 backdrop-blur-md border-platform shadow-sm text-platform' : 'bg-secondary border-white text-text-muted'}
              `}>
                {step.status === 'done' ? '✓' : step.num}
              </div>
              <div className={`text-[11px] font-medium transition-colors duration-200 ${step.status === 'current' ? 'text-platform' : 'text-text-muted'}`}>
                {step.label}
              </div>
            </div>
          ))}
        </div>

        {/* Avatar Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">数字人形象</span>
          <div className="flex gap-2 overflow-x-auto pb-1.5 custom-scrollbar">
            {AVATARS.map(av => (
              <div 
                key={av.id}
                onClick={() => setAvatar(av.id)}
                className={`w-[80px] shrink-0 border-2 rounded-[10px] overflow-hidden cursor-pointer relative transition-all duration-200
                  ${avatar === av.id ? 'border-platform -translate-y-[2px] shadow-[0_4px_12px_rgba(255,36,66,0.15)]' : 'border-transparent hover:-translate-y-[2px] hover:shadow-[0_4px_12px_rgba(0,0,0,0.1)]'}`}
              >
                <div className={`w-full aspect-[4/5] bg-gradient-to-b flex items-center justify-center font-bold text-white/50 text-[32px] ${av.color}`}>
                  🧍‍♀️
                </div>
                <div className={`text-center text-[11px] font-semibold py-1.5 bg-white/40 backdrop-blur-md shadow-sm transition-colors duration-200
                  ${avatar === av.id ? 'border-transparent' : 'border border-t-0 border-border/60 rounded-b-[8px]'}`}>
                  {av.name}
                </div>
                {av.hot && (
                  <div className="absolute top-1 right-1 bg-[#EF4444] text-white text-[9px] py-[1px] px-1 rounded font-semibold scale-90 origin-top-right shadow-sm">
                    热门
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Script Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">视频口播文案</span>
          <Textarea 
            rows={5} 
            value={script} 
            onChange={e => setScript(e.target.value)}
            className="text-[13px] leading-[1.6]"
          />
          <div className="text-[10.5px] text-text-muted text-right mt-1">
            <span className="text-text-main font-medium">{script.length}</span> / 500 字
          </div>
          <Button variant="ghost" className="w-full mt-[7px] bg-secondary hover:bg-[#FFF0F2] text-text-secondary hover:text-platform !py-1.5">
            ✦ 从内容生成导入文案
          </Button>
        </div>

        {/* Voice Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">音色选择</span>
          <div className="flex flex-col gap-1.5">
            {VOICES.map(v => (
              <div 
                key={v.id}
                onClick={() => setVoice(v.id)}
                className={`flex items-center gap-2.5 py-2.5 px-3 border-[1.5px] rounded-[9px] cursor-pointer transition-all duration-150 bg-white/40 backdrop-blur-md shadow-sm hover:border-platform/30
                  ${voice === v.id ? 'border-platform bg-platform-light' : 'border-border/60'}`}
              >
                <div className={`w-[22px] h-[22px] rounded-full flex items-center justify-center text-[10px] shrink-0 transition-colors duration-150
                  ${voice === v.id ? 'bg-platform text-white' : 'bg-secondary text-text-main'}`}>
                  ▶
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[12px] font-semibold mb-[2px]">{v.name}</div>
                  <div className="text-[10px] text-text-muted">{v.tag}</div>
                </div>
                {voice === v.id && (
                  <div className="flex gap-[2px] h-3 items-center">
                    <div className="w-[3px] bg-platform rounded-[1.5px] animate-[wave_1s_infinite_ease-in-out]" />
                    <div className="w-[3px] h-[60%] bg-platform rounded-[1.5px] animate-[wave_1s_infinite_ease-in-out_0.1s]" />
                    <div className="w-[3px] h-full bg-platform rounded-[1.5px] animate-[wave_1s_infinite_ease-in-out_0.2s]" />
                    <div className="w-[3px] h-[40%] bg-platform rounded-[1.5px] animate-[wave_1s_infinite_ease-in-out_0.3s]" />
                    <div className="w-[3px] h-[80%] bg-platform rounded-[1.5px] animate-[wave_1s_infinite_ease-in-out_0.4s]" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        </div>
        
        <div className="shrink-0 pb-1 mt-2 border-t border-border/50 pt-4">
          <Button variant="action" onClick={handleGenerate} isLoading={isGenerating}>
            🎬 生成数字人视频
          </Button>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex flex-col w-[300px] shrink-0 h-full overflow-hidden mr-2 my-2">
        <div className="result-topbar sticky top-0 z-30 animate-in fade-in duration-300 mt-0 mx-0 rounded-t-xl rounded-b-none border-b border-border/50">
          <div className="flex items-center gap-3">
            <h2 className="text-[14px] font-bold text-text-main">视频预览</h2>
          </div>
        </div>

        <div className="overflow-y-auto p-4 flex flex-col gap-3.5 flex-1 custom-scrollbar">
          <div className="glass-panel rounded-[16px] p-4 flex justify-center border-none shadow-sm">
            {/* Phone Frame */}
            <div className="w-[180px] h-[320px] bg-[#111] rounded-[20px] p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.15)] relative overflow-hidden group">
              <div className={`w-full h-full rounded-[14px] bg-[#222] overflow-hidden relative flex flex-col items-center
                ${isGenerating ? 'animate-pulse' : ''}`}>
                <div className="flex-1 w-full bg-gradient-to-b from-[#8E2DE2] to-[#4A00E0] opacity-80" />
                <div className="absolute inset-0 flex items-center justify-center">
                  {isGenerating ? (
                    <span className="text-white font-semibold text-xs tracking-widest animate-pulse">RENDERING...</span>
                  ) : (
                    <button 
                      onClick={() => setIsPreviewPlaying(!isPreviewPlaying)}
                      className="w-10 h-10 bg-black/60 hover:bg-platform/80 backdrop-blur-sm rounded-full text-white text-sm flex items-center justify-center border-none cursor-pointer transition-all duration-200 hover:scale-110 shadow-lg"
                    >
                      {isPreviewPlaying ? '⏸' : '▶'}
                    </button>
                  )}
                </div>

                {/* Overlays */}
                <div className="absolute bottom-5 left-3 right-3">
                  <div className="text-white text-[11px] font-semibold drop-shadow-md mb-[2px]">@小雅 · 美妆达人</div>
                  <div className="text-platform-light text-[9px] drop-shadow-md">#夏日防晒攻略</div>
                </div>

                {/* Progress */}
                <div className="absolute bottom-2 left-3 right-3 h-[2px] bg-white/50 backdrop-blur-xl/60 backdrop-blur-md/30 rounded-[1px]">
                  <div className={`h-full bg-platform rounded-[1px] ${isPreviewPlaying ? 'animate-[progress_15s_linear_infinite]' : 'w-[30%]'}`} />
                </div>
              </div>
            </div>
          </div>

          <Card className="glass-panel border-none shadow-sm">
            <CardHeader className="py-2.5">
              <CardTitle className="text-[13px]">⚙️ 视频参数</CardTitle>
            </CardHeader>
            <CardBody className="p-3" padding="none">
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-[10px] text-text-muted shrink-0 w-[40px]">语速</span>
                <input 
                  type="range" min="5" max="20" value={speed} onChange={e => setSpeed(parseInt(e.target.value))}
                  className="flex-1 mx-2 appearance-none h-1 bg-border rounded-full outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white/40 backdrop-blur-md [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-platform [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-sm"
                />
                <span className="text-[10px] font-semibold font-mono text-text-main text-right w-[30px] shrink-0">{(speed/10).toFixed(1)}x</span>
              </div>
              
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-[10px] text-text-muted shrink-0 w-[40px]">音量</span>
                <input 
                  type="range" min="0" max="100" value={volume} onChange={e => setVolume(parseInt(e.target.value))}
                  className="flex-1 mx-2 appearance-none h-1 bg-border rounded-full outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white/40 backdrop-blur-md [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-platform [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-sm"
                />
                <span className="text-[10px] font-semibold font-mono text-text-main text-right w-[30px] shrink-0">{volume}%</span>
              </div>
              
              <div className="flex items-center justify-between mb-0 px-1">
                <span className="text-[10px] text-text-muted shrink-0 w-[40px]">虚化</span>
                <input 
                  type="range" min="0" max="10" value={blur} onChange={e => setBlur(parseInt(e.target.value))}
                  className="flex-1 mx-2 appearance-none h-1 bg-border rounded-full outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white/40 backdrop-blur-md [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-platform [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-sm"
                />
                <span className="text-[10px] font-semibold font-mono text-text-main text-right w-[30px] shrink-0">{blur}</span>
              </div>
            </CardBody>
          </Card>

          <div className="mt-auto space-y-2">
            <Button variant="primary" className="w-full text-xs py-2">🚀 发布到小红书</Button>
          </div>
          <div className="h-2" />
        </div>
      </div>
    </div>
  )
}
