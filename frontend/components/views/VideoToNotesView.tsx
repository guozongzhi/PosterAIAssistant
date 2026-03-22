'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { LoadingState, EmptyState } from '@/components/ui/Spinner'
import { Card, CardHeader, CardTitle, CardBody } from '@/components/ui/Card'
import { Textarea } from '@/components/ui/Textarea'

const TYPES = ['图文笔记', '视频字幕', '精华摘要', '时间戳索引']
const LANGS = ['中文', '英文', '自动检测']

export function VideoToNotesView() {
  const [state, setState] = useState<'empty' | 'uploaded' | 'converting' | 'done'>('empty')
  const [noteType, setNoteType] = useState('图文笔记')
  const [lang, setLang] = useState('中文')

  const handleUpload = () => {
    // 模拟选择文件的过程
    setState('uploaded')
  }

  const handleConvert = () => {
    setState('converting')
    setTimeout(() => {
      setState('done')
    }, 2500)
  }

  return (
    <div className="flex xl:grid xl:grid-cols-[270px_1fr] h-full overflow-hidden w-full">
      {/* Left Panel */}
      <div className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md border-r border-border overflow-y-auto p-4 flex flex-col gap-5 w-[270px] xl:w-full shrink-0">
        
        {/* Upload Section */}
        <div>
          <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">上传视频</span>
          <div 
            className="border-2 border-dashed border-border rounded-xl py-[35px] px-5 text-center cursor-pointer transition-all duration-200 bg-secondary hover:border-platform hover:bg-platform-light"
            onClick={handleUpload}
          >
            <div className="text-[32px] mb-2.5">🎬</div>
            <div className="text-[14px] font-semibold mb-[5px] text-text-main">
              {state === 'empty' ? '点击或拖拽视频文件' : '重新上传文件'}
            </div>
            <div className="text-[11px] text-text-muted mb-[15px]">支持 MP4、MOV、AVI · 最大 500MB</div>
            <Button variant="action" className="w-auto px-5 py-[7px] !text-[12px] mx-auto inline-flex">
              选择文件
            </Button>
          </div>
        </div>

        {/* Info Section */}
        {(state === 'uploaded' || state === 'converting' || state === 'done') && (
          <div className="animate-in fade-in slide-in-from-top-4 duration-300">
            <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">已上传视频</span>
            <div className="flex gap-3 p-3 border border-border rounded-[10px] bg-white/50 backdrop-blur-xl/60 backdrop-blur-md items-center">
              <div className="w-[80px] h-[50px] bg-black rounded-[6px] relative flex items-center justify-center overflow-hidden shrink-0">
                <div className="w-5 h-5 bg-white/50 backdrop-blur-xl/60 backdrop-blur-md/90 rounded-full flex items-center justify-center text-[10px] text-black pl-[2px]">▶</div>
                <div className="absolute bottom-1 right-1 bg-black/70 text-white text-[9px] py-[1px] px-1 rounded-[3px]">03:42</div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[12.5px] font-medium mb-1 whitespace-nowrap overflow-hidden text-ellipsis">夏日护肤Vlog_最终版.mp4</div>
                <div className="text-[10.5px] text-text-muted">时长 3分42秒 · 128MB · 1920×1080</div>
              </div>
            </div>
          </div>
        )}

        {/* Options Section */}
        {(state === 'uploaded' || state === 'converting' || state === 'done') && (
          <div className="animate-in fade-in slide-in-from-top-4 duration-500">
            <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">生成设置</span>
            
            <div className="mb-3">
              <div className="text-[11px] text-text-muted mb-1.5">笔记类型</div>
              <div className="grid grid-cols-2 gap-1.5">
                {TYPES.map(t => (
                  <Chip key={t} active={noteType === t} onClick={() => setNoteType(t)}>
                    {t}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="mb-3">
              <div className="text-[11px] text-text-muted mb-1.5">识别语言</div>
              <div className="flex gap-[5px]">
                {LANGS.map(l => (
                  <Chip key={l} variant="len" active={lang === l} onClick={() => setLang(l)}>
                    {l}
                  </Chip>
                ))}
              </div>
            </div>

            <Button variant="action" onClick={handleConvert} isLoading={state === 'converting'}>
              📝 开始转换
            </Button>
          </div>
        )}

        {/* Transcript Section */}
        {state === 'done' && (
          <div className="animate-in fade-in slide-in-from-top-4 duration-500">
            <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted mb-[9px] block">字幕识别结果</span>
            <div className="bg-secondary rounded-[9px] p-3 max-h-[200px] overflow-y-auto text-xs leading-[1.8] text-[#444] custom-scrollbar">
              {[
                { time: '00:03', text: '大家好，今天给大家分享一下我最近超级爱用的护肤流程。' },
                { time: '00:18', text: '首先是卸妆，这一步真的太重要了，很多人都忽略了。' },
                { time: '00:35', text: '我用的是这款卸妆油，质地非常轻薄，完全不会堵毛孔。' },
                { time: '01:02', text: '接下来是洁面，我一般用温水，水温太高会破坏皮肤屏障。' },
                { time: '01:28', text: '最后是防晒！这是我今天最想跟大家说的步骤……' },
                { time: '02:15', text: '防晒一定要在出门前15分钟涂好，化学防晒需要时间生效。' },
                { time: '03:10', text: '好了今天的分享就到这里，喜欢的话记得点赞收藏哦！' },
              ].map((line, i) => (
                <div key={i} className="flex gap-2.5 mb-1.5">
                  <span className="text-platform font-mono text-[11.5px] shrink-0 mt-[1px]">{line.time}</span>
                  <span className="flex-1">{line.text}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right Panel */}
      <div className=" flex flex-col flex-1 min-w-0 h-full overflow-hidden">
        {state === 'done' && (
          <div className="result-topbar animate-in fade-in duration-300">
            <div className="flex items-center gap-3">
              <h2 className="text-[15px] font-bold text-text-main">视频转笔记</h2>
              <div className="h-4 w-[1px] bg-border mx-1" />
              <span className="text-[11px] text-text-muted flex items-center gap-1.5 select-none">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                就绪 · 已提炼
              </span>
            </div>
            <div className="flex items-center gap-4">
              <div className="h-5 w-[1px] bg-border" />
              <div className="flex gap-2">
                <Button variant="primary" size="sm" className="!h-8 !px-4 text-[12px]">🚀 一键发布</Button>
              </div>
            </div>
          </div>
        )}

        <div className="overflow-y-auto p-4 flex flex-col gap-3.5 flex-1 custom-scrollbar">
          {(state === 'empty' || state === 'uploaded') ? (
            <EmptyState 
              icon="🎬" 
              title="上传视频开始转换" 
              subTitle="自动识别语音 → 提炼笔记结构输出完整图文内容"
              className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md rounded-[10px] border border-border" 
            />
          ) : state === 'converting' ? (
            <LoadingState text="AI 正在听写视频并提炼核心笔记要素..." className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md rounded-[10px] border border-border" />
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-4 flex flex-col gap-3.5 h-full">
              {/* Stats */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md border border-border rounded-[10px] py-3 px-3.5 flex flex-col">
                  <div className="text-[22px] font-bold text-platform mb-0.5">A+</div>
                  <div className="text-[10.5px] text-text-muted">信息密度评分</div>
                </div>
                <div className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md border border-border rounded-[10px] py-3 px-3.5 flex flex-col">
                  <div className="text-[22px] font-bold text-platform mb-0.5">245</div>
                  <div className="text-[10.5px] text-text-muted">提炼字数</div>
                </div>
                <div className="bg-white/50 backdrop-blur-xl/60 backdrop-blur-md border border-border rounded-[10px] py-3 px-3.5 flex flex-col">
                  <div className="text-[22px] font-bold text-platform mb-0.5">4</div>
                  <div className="text-[10.5px] text-text-muted">核心步骤数</div>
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
                  <Textarea bare rows={2} className="text-[15px] font-semibold text-text-main" defaultValue={'防晒届的「隐藏秘籍」！夏天出门不踩雷！🌞'} />
                </CardBody>
              </Card>

              {/* Body */}
              <Card className="flex-1 flex flex-col">
                <CardHeader>
                  <CardTitle>📝 提炼正文</CardTitle>
                  <div className="flex gap-1.5 items-center">
                    <Button variant="ghost" size="sm">AI 润色</Button>
                    <Button variant="primary" size="sm" onClick={() => navigator.clipboard.writeText('...')} >复制全文</Button>
                  </div>
                </CardHeader>
                <CardBody className="flex-1">
                  <Textarea 
                    bare 
                    rows={8} 
                    className="text-[13px] text-[#444] leading-[1.85] h-full" 
                    defaultValue={`姐妹们！夏天来了，防晒真的是护肤里最最重要的！\n今天整理了一份超细防晒攻略：\n\n【Step 1 提前涂】\n出门前15-20分钟把防晒涂好。\n\n【Step 2 用量要够】\n脸部概需要2ml，别省着涂。\n\n【Step 3 不要忘记脖子和耳后】\n这非常容易被忽略。\n\n【Step 4 每2小时补涂】\n流汗出油会影响防晒效果呀！\n\n最后一定要做好卸妆！不然容易堵塞毛孔～`} 
                  />
                </CardBody>
                <div className="flex flex-wrap gap-1.5 py-[11px] px-[15px] border-t border-border-light">
                  {['#夏日护肤', '#防晒攻略', '#干货分享', '#好物种草'].map(tag => (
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
