'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { LoadingState } from '@/components/ui/Spinner'
import { Card, CardHeader, CardTitle, CardBody } from '@/components/ui/Card'
import { Textarea } from '@/components/ui/Textarea'

const RATIOS = [
  { id: '3:4', icon: '📱', label: '3:4' },
  { id: '1:1', icon: '⬛', label: '1:1' },
  { id: '16:9', icon: '📺', label: '16:9' },
]

const STYLES = ['🌸 清新自然', '✨ 精致高级', '🎨 插画风', '📷 写实摄影', '🌙 暗调氛围', '🍋 马卡龙色']

export function ImageAIView() {
  const [state, setState] = useState<'idle' | 'generating' | 'done'>('idle')
  const [prompt, setPrompt] = useState('清新夏日风，女生拿着防晒霜，户外阳光，暖色调，小红书封面风格')
  const [ratio, setRatio] = useState('3:4')
  const [activeStyle, setActiveStyle] = useState('🌸 清新自然')
  
  const [creativity, setCreativity] = useState(7)
  const [count, setCount] = useState(4)
  const [detail, setDetail] = useState(4)
  const DETAIL_LABELS = ['草稿', '标准', '精细', '高清', '超清']

  const handleGenerate = () => {
    setState('generating')
    setTimeout(() => {
      setState('done')
    }, 3000)
  }

  return (
    <div className="flex xl:grid xl:grid-cols-[280px_1fr] h-full overflow-hidden w-full gap-2">
      {/* Left Panel */}
      <div className="panel-left w-[280px] xl:w-full min-h-0 shrink-0 relative z-40 mx-2 my-2">
        
        {/* Prompt Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">图片描述</span>
          <div className="relative">
            <Textarea 
              rows={4} 
              placeholder="描述你想要的封面风格..." 
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="pb-8"
            />
            <button className="absolute bottom-2 right-2 bg-platform/10 hover:bg-platform/20 text-platform border-none py-1 px-2.5 rounded-[6px] text-[11px] font-medium cursor-pointer transition-all duration-150">
              ✦ 优化描述
            </button>
          </div>
        </div>

        {/* Ratio Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">画面比例</span>
          <div className="grid grid-cols-3 gap-1.5">
            {RATIOS.map(r => (
              <div 
                key={r.id}
                onClick={() => setRatio(r.id)}
                className={`border-[1.5px] rounded-[9px] py-3 px-2 text-center cursor-pointer transition-all duration-150 bg-secondary hover:border-platform/30 flex flex-col items-center
                  ${ratio === r.id ? 'border-platform bg-platform-light text-platform' : 'border-border'}`}
              >
                <div className={`text-[20px] mb-[2px] transition-colors duration-150 ${ratio === r.id ? 'text-platform' : 'text-text-muted'}`}>
                  {r.icon}
                </div>
                <div className="text-[10px] font-semibold text-text-secondary">{r.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Style Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">画面风格</span>
          <div className="flex flex-wrap gap-1.5">
            {STYLES.map(s => (
              <div 
                key={s}
                onClick={() => setActiveStyle(s)}
                className={`border-[1.5px] rounded-[20px] py-[5px] px-3 text-[11px] cursor-pointer transition-all duration-150 glass-panel hover:border-platform/30 hover:text-platform
                  ${activeStyle === s ? 'border-platform !bg-platform text-white font-medium hover:text-white' : 'border-border text-text-main'}`}
              >
                {s}
              </div>
            ))}
          </div>
        </div>

        {/* Settings Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">参数调节</span>
          
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] text-text-muted shrink-0 w-[50px]">创意度</span>
            <input 
              type="range" min="1" max="10" value={creativity} onChange={e => setCreativity(parseInt(e.target.value))}
              className="flex-1 mx-2.5 appearance-none h-1 bg-border rounded-full outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white/50 backdrop-blur-xl/60 backdrop-blur-md [&::-webkit-slider-thumb]:border-[2.5px] [&::-webkit-slider-thumb]:border-platform [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-sm cursor-pointer"
            />
            <span className="text-[11px] font-semibold font-mono text-text-main text-right w-[35px] shrink-0">{creativity}</span>
          </div>
          
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] text-text-muted shrink-0 w-[50px]">生成数量</span>
            <input 
              type="range" min="1" max="4" step="1" value={count} onChange={e => setCount(parseInt(e.target.value))}
              className="flex-1 mx-2.5 appearance-none h-1 bg-border rounded-full outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white/50 backdrop-blur-xl/60 backdrop-blur-md [&::-webkit-slider-thumb]:border-[2.5px] [&::-webkit-slider-thumb]:border-platform [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-sm cursor-pointer"
            />
            <span className="text-[11px] font-semibold font-mono text-text-main text-right w-[35px] shrink-0">{count}张</span>
          </div>
          
          <div className="flex items-center justify-between mb-0">
            <span className="text-[11px] text-text-muted shrink-0 w-[50px]">精细度</span>
            <input 
              type="range" min="1" max="5" step="1" value={detail} onChange={e => setDetail(parseInt(e.target.value))}
              className="flex-1 mx-2.5 appearance-none h-1 bg-border rounded-full outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white/50 backdrop-blur-xl/60 backdrop-blur-md [&::-webkit-slider-thumb]:border-[2.5px] [&::-webkit-slider-thumb]:border-platform [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-sm cursor-pointer"
            />
            <span className="text-[11px] font-semibold font-mono text-text-main text-right w-[35px] shrink-0">{DETAIL_LABELS[detail - 1]}</span>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-text-muted mt-2.5">
            <span>随机种子</span>
            <span className="font-mono font-semibold text-text-main flex-1">4829173</span>
            <Button variant="ghost" className="!py-0.5 !px-2 !text-[10px]">🎲 随机</Button>
          </div>
        </div>

        <Button variant="action" onClick={handleGenerate} isLoading={state === 'generating'}>
          🖼️ 生成图片
        </Button>
      </div>

      {/* Right Panel */}
      <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden mr-2 my-2">
        {state === 'done' && (
          <div className="result-topbar animate-in fade-in duration-300 mt-0 mx-0 rounded-t-xl rounded-b-none border-b border-border/50">
            <div className="flex items-center gap-3">
              <h2 className="text-[15px] font-bold text-text-main">生成绘图</h2>
              <div className="h-4 w-[1px] bg-border mx-1" />
              <span className="text-[11px] text-text-muted flex items-center gap-1.5 select-none">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                就绪 · 视觉大片
              </span>
            </div>
            <div className="flex items-center gap-4">
              <div className="h-5 w-[1px] bg-border" />
              <div className="flex gap-2">
                <Button variant="primary" size="sm" className="!h-8 !px-4 text-[12px]">🚀 发布海报</Button>
              </div>
            </div>
          </div>
        )}

        <div className="overflow-y-auto flex flex-col gap-3.5 flex-1 custom-scrollbar">
          {state === 'generating' ? (
            <LoadingState text="AI 扩散模型正在渲染您的专属视觉画面..." className="glass-panel rounded-2xl h-full m-4" />
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-4 flex flex-col gap-3.5 h-full p-4 pt-0">
              <Card className="flex-1 flex flex-col glass-panel !bg-transparent !border-transparent shadow-none">
                <CardHeader className="flex flex-row justify-between items-center glass-panel rounded-xl mb-2 py-3">
                  <CardTitle>🖼️ 生成结果</CardTitle>
                  <div className="flex gap-1.5 items-center">
                    <Button variant="ghost" size="sm" onClick={handleGenerate}>重新生成</Button>
                    <Button variant="ghost" size="sm" className="!text-[#EF4444] hover:!bg-[#FFF0F2]">下载全部</Button>
                  </div>
                </CardHeader>
                <CardBody className="flex-1 p-3">
                  {state === 'idle' ? (
                    <div className="h-full flex items-center justify-center text-text-muted text-[13px]">
                      在左侧设置好参数后点击生成，我们将为您呈现超清晰小红书爆款网感图
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5 pb-3">
                      {[1, 2, 3, 4].slice(0, count).map((idx) => (
                        <div key={idx} className="relative rounded-[9px] overflow-hidden cursor-pointer border-2 border-transparent transition-all duration-150 aspect-[3/4] group hover:border-platform/30">
                          <div className="absolute inset-0 bg-gradient-to-br from-indigo-100 to-[#FFD6DC] flex items-center justify-center text-platform font-bold text-xl opacity-80">
                            AI 绘图结果 {idx}
                          </div>
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center justify-center flex-col gap-1.5">
                            <button className="glass-panel !bg-background/80 hover:!bg-platform text-text-main hover:text-white border-none rounded-[8px] py-1.5 px-3 text-[11.5px] font-semibold cursor-pointer transition-all duration-120 shadow-glow">
                              设为封面
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardBody>
              </Card>

              <Card className="glass-panel rounded-xl border-border/50">
                <CardHeader className="py-2.5">
                  <CardTitle>✏️ 图片精修</CardTitle>
                </CardHeader>
                <CardBody padding="sm">
                  <div className="flex flex-wrap gap-1.5 pt-1 pb-2">
                    <Button variant="ghost" size="sm">🌸 清新滤镜</Button>
                    <Button variant="ghost" size="sm">📷 复古滤镜</Button>
                    <Button variant="ghost" size="sm">⬆️ AI 超清</Button>
                    <Button variant="ghost" size="sm">✂️ 去背景</Button>
                    <Button variant="ghost" size="sm">T 加文字</Button>
                    <Button variant="ghost" size="sm">🎀 加贴纸</Button>
                  </div>
                  <div className="text-[11px] text-text-muted mt-2 leading-[1.6]">
                    选中图片后可对单张进行精修。支持亮度、对比度、饱和度等专业级智能调节。
                  </div>
                </CardBody>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
