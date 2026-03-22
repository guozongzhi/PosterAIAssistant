'use client'

import React, { useState, useEffect } from 'react'
import { MCPService } from '@/services/api'
import { ReplicatePostRequest } from '@/types/api'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { LoadingState, EmptyState } from '@/components/ui/Spinner'
import { Input } from '@/components/ui/Input'
import { useAppStore } from '@/stores/appStore'

const FOCUS_ASPECTS = [
  '结构复刻',
  '标题仿写',
  '风格迁移',
  '换品类套用'
]

export function ReplicateView() {
  const { selectedInspireItem, setSelectedInspireItem } = useAppStore()
  const [url, setUrl] = useState('')
  const [focusAspect, setFocusAspect] = useState('结构复刻')
  
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<any>(null)

  // 监听从灵感发现传来的项
  useEffect(() => {
    if (selectedInspireItem?.feed_id) {
      const feedUrl = `https://www.xiaohongshu.com/explore/${selectedInspireItem.feed_id}`
      setUrl(feedUrl)
      // 自动触发分析
      handleAnalyzeWithUrl(feedUrl)
      // 清空选择，防止刷新时再次触发
      setSelectedInspireItem(null)
    }
  }, [selectedInspireItem])

  const handleAnalyzeWithUrl = async (targetUrl: string) => {
    try {
      setIsLoading(true)
      const req: ReplicatePostRequest = { url_or_id: targetUrl, focus_aspect: focusAspect }
      const res = await MCPService.replicatePost(req)
      if (res.code === 200 && res.data) {
        setResult(res.data)
      } else {
        alert(res.message || '复刻分析失败')
      }
    } catch (err) {
      console.error('Failed to replicate post', err)
      alert('服务请求失败')
    } finally {
      setIsLoading(false)
    }
  }

  const handleAnalyze = () => {
    if (!url) return alert('请输入链接')
    handleAnalyzeWithUrl(url)
  }

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      setUrl(text)
    } catch (err) {
      console.log('Clipboard paste failed', err)
    }
  }

  return (
    <div className="flex xl:grid xl:grid-cols-[270px_1fr] h-full overflow-hidden w-full">
      {/* Left Panel */}
      <div className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md border-r border-border overflow-y-auto p-4 flex flex-col gap-5 w-[270px] xl:w-full shrink-0">
        
        {/* URL Input */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">粘贴爆款链接</span>
          <div className="relative mb-[9px]">
            <Input 
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.xiaohongshu.com/explore/..." 
              className="pr-[65px]"
            />
            <Button 
              variant="primary" 
              className="absolute right-[7px] top-1/2 -translate-y-1/2 !py-1 !px-2.5 !text-[11px]"
              onClick={handlePaste}
            >
              粘贴
            </Button>
          </div>
          <Button variant="action" onClick={handleAnalyze} isLoading={isLoading}>
            🔍 分析这篇笔记
          </Button>
        </div>

        {/* Result Preview on Left Panel */}
        {result && (
          <div className="flex flex-col gap-[20px] transition-opacity duration-300 animate-in fade-in slide-in-from-top-4">
            <div>
              <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">原帖预览</span>
              <div className="border border-border rounded-[9px] overflow-hidden bg-white/50 backdrop-blur-xl/60 backdrop-blur-md">
                <div className="h-[84px] bg-gradient-to-br from-[#FFD6E8] to-[#FFBDCD] flex items-center justify-center text-[32px]">☀️</div>
                <div className="py-2.5 px-3">
                  <div className="text-[12.5px] font-semibold mb-[3px] leading-[1.4]">{result.title || '防晒届的「隐藏秘籍」！夏天出门不踩雷🌞'}</div>
                  <div className="text-[10.5px] text-text-muted mb-1.5">{result.author || '@美妆达人小敏 · 3天前 · 美妆护肤'}</div>
                  <div className="flex gap-3">
                    <span className="text-[10.5px] text-text-secondary">❤️ <strong className="text-platform">2.3万</strong></span>
                    <span className="text-[10.5px] text-text-secondary">💬 <strong className="text-platform">1.1k</strong></span>
                    <span className="text-[10.5px] text-text-secondary">⭐ <strong className="text-platform">8.7k</strong></span>
                    <span className="text-[10.5px] text-text-secondary">🔁 <strong className="text-platform">4.2k</strong></span>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">爆款结构分析</span>
              
              <div className="bg-secondary mb-2 rounded-lg p-2.5">
                <div className="text-[10.5px] text-text-secondary mb-1.5 flex justify-between">
                  情感共鸣度<span className="font-semibold text-platform">88%</span>
                </div>
                <div className="h-[5px] bg-border rounded-[3px] overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-[#FF8FAB] to-primary rounded-[3px] w-[88%] transition-all duration-700" />
                </div>
              </div>
              
              <div className="bg-secondary mb-2 rounded-lg p-2.5">
                <div className="text-[10.5px] text-text-secondary mb-1.5 flex justify-between">
                  信息密度<span className="font-semibold text-platform">72%</span>
                </div>
                <div className="h-[5px] bg-border rounded-[3px] overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-[#FF8FAB] to-primary rounded-[3px] w-[72%] transition-all duration-700" />
                </div>
              </div>

              <div className="bg-secondary mb-2 rounded-lg p-2.5">
                <div className="text-[10.5px] text-text-secondary mb-1.5 flex justify-between">
                  话题热度匹配<span className="font-semibold text-platform">95%</span>
                </div>
                <div className="h-[5px] bg-border rounded-[3px] overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-[#FF8FAB] to-primary rounded-[3px] w-[95%] transition-all duration-700" />
                </div>
              </div>

              <div className="bg-secondary mb-2 rounded-lg p-2.5">
                <div className="text-[10.5px] text-text-secondary mb-1.5 flex justify-between">
                  视觉吸引力<span className="font-semibold text-platform">80%</span>
                </div>
                <div className="h-[5px] bg-border rounded-[3px] overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-[#FF8FAB] to-primary rounded-[3px] w-[80%] transition-all duration-700" />
                </div>
              </div>

              <div className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md border border-border rounded-[9px] py-0.5 mt-0.5">
                {[
                  { key: '结构类型', val: '步骤攻略型' },
                  { key: '标题手法', val: '悬念 + 数字', highlight: true },
                  { key: '用词风格', val: '亲密感召唤' },
                  { key: '最佳发布时段', val: '20:00–22:00', highlight: true },
                  { key: '目标受众', val: '18–28岁女性' },
                ].map((item, i) => (
                  <div key={i} className="flex justify-between py-[7px] px-3 border-b border-border-light last:border-0 text-[12px]">
                    <span className="text-text-secondary">{item.key}</span>
                    <span className={`font-medium ${item.highlight ? 'text-platform' : ''}`}>{item.val}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Direction Selection */}
            <div>
              <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">复刻方向</span>
              <div className="grid grid-cols-2 gap-1.5">
                {FOCUS_ASPECTS.map(aspect => (
                  <Chip key={aspect} active={focusAspect === aspect} onClick={() => setFocusAspect(aspect)}>
                    {aspect}
                  </Chip>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Right Panel */}
      <div className=" overflow-y-auto p-4 flex flex-col gap-3.5 flex-1 min-w-0">
        {isLoading ? (
          <LoadingState text="正在深度拆解该爆款笔记..." className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md rounded-[10px] border border-border" />
        ) : !result ? (
          <EmptyState 
            icon="🔗" 
            title="粘贴小红书笔记链接" 
            subTitle="AI 自动拆解爆款结构帮你生成同款高质量文案"
            className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md rounded-[10px] border border-border" 
          />
        ) : (
          <div className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md border border-border rounded-[10px] p-5 h-full flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-4">
            <div className="flex justify-between items-center border-b border-border pb-3">
              <h3 className="text-[12.5px] font-semibold uppercase tracking-wide text-text-muted">✨ 一键生成的同款内容</h3>
            </div>
            <div className="text-[14px] text-[#444] whitespace-pre-wrap leading-[1.85]">
              {result.replicated_content || '基于原帖萃取的「步骤攻略型」结构与「亲密感召唤」语感，AI 已为你生成了以下防晒干货笔记：\n\n姐妹们！真的不骗你，夏天能不能白出一个度，防晒才是最大的隐藏王牌！...\n\n马上应用这些话术去发帖吧！'}
            </div>
            
            <div className="mt-auto pt-4 flex gap-2">
               <Button variant="ghost" className="flex-1">💾 暂存到云端</Button>
               <Button variant="primary" className="flex-[2]">立刻发布复刻动态</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
