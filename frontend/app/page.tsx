'use client'

import { useAppStore } from '@/stores/appStore'

import { InspireView } from '@/components/views/InspireView'
import { GenerateView } from '@/components/views/GenerateView'
import { ReplicateView } from '@/components/views/ReplicateView'

// TODO: 之后单独抽离各模块页面组件
function V2NView() { return <div className="p-6">视频转笔记视图开发中...</div> }
function BookView() { return <div className="p-6">书籍拆解视图开发中...</div> }
function ImageAIView() { return <div className="p-6">图片 AI 视图开发中...</div> }
function DigitalHumanView() { return <div className="p-6">数字人视频视图开发中...</div> }
function BlogView() { return <div className="p-6">博客生成视图开发中...</div> }
function PodcastView() { return <div className="p-6">播客生成视图开发中...</div> }
function VideoScriptView() { return <div className="p-6">视频脚本视图开发中...</div> }
function SettingsView() { return <div className="p-6">模型设置视图开发中...</div> }

export default function Home() {
  const { currentView } = useAppStore()

  // 渲染当前侧边栏选中的视图
  const renderView = () => {
    switch (currentView) {
      case 'inspire': return <InspireView />
      case 'generate': return <GenerateView />
      case 'replicate': return <ReplicateView />
      case 'v2n': return <V2NView />
      case 'book': return <BookView />
      case 'imgai': return <ImageAIView />
      case 'dh': return <DigitalHumanView />
      case 'blog': return <BlogView />
      case 'podcast': return <PodcastView />
      case 'video_script': return <VideoScriptView />
      case 'settings': return <SettingsView />
      default: return <InspireView />
    }
  }

  return (
    <div className="w-full h-full overflow-y-auto overflow-x-hidden custom-scrollbar bg-background">
      {renderView()}
    </div>
  )
}
