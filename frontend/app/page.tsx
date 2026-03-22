'use client'

import React, { Suspense } from 'react'
import { useAppStore } from '@/stores/appStore'

// 动态导入所有视图组件，实现代码分割与按需加载
// 避免一次性加载全部 11 个视图的 JS 体积
const InspireView = React.lazy(() => import('@/components/views/InspireView').then(m => ({ default: m.InspireView })))
const GenerateView = React.lazy(() => import('@/components/views/GenerateView').then(m => ({ default: m.GenerateView })))
const ReplicateView = React.lazy(() => import('@/components/views/ReplicateView').then(m => ({ default: m.ReplicateView })))
const VideoToNotesView = React.lazy(() => import('@/components/views/VideoToNotesView').then(m => ({ default: m.VideoToNotesView })))
const BookBreakdownView = React.lazy(() => import('@/components/views/BookBreakdownView').then(m => ({ default: m.BookBreakdownView })))
const ImageAIView = React.lazy(() => import('@/components/views/ImageAIView').then(m => ({ default: m.ImageAIView })))
const DigitalHumanView = React.lazy(() => import('@/components/views/DigitalHumanView').then(m => ({ default: m.DigitalHumanView })))
const BlogView = React.lazy(() => import('@/components/views/BlogView').then(m => ({ default: m.BlogView })))
const PodcastView = React.lazy(() => import('@/components/views/PodcastView').then(m => ({ default: m.PodcastView })))
const VideoScriptView = React.lazy(() => import('@/components/views/VideoScriptView').then(m => ({ default: m.VideoScriptView })))
const SettingsView = React.lazy(() => import('@/components/views/SettingsView').then(m => ({ default: m.SettingsView })))

// 路由映射表取代 switch-case，提升可维护性
const VIEW_MAP: Record<string, React.LazyExoticComponent<React.ComponentType>> = {
  inspire: InspireView,
  generate: GenerateView,
  replicate: ReplicateView,
  video_to_notes: VideoToNotesView,
  book_breakdown: BookBreakdownView,
  image_ai: ImageAIView,
  digital_human: DigitalHumanView,
  blog: BlogView,
  podcast: PodcastView,
  video_script: VideoScriptView,
  settings: SettingsView,
}

// 加载中的骨架屏
function ViewSkeleton() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-[3px] border-primary border-t-transparent rounded-full animate-spin" />
        <span className="text-[12px] text-text-muted font-medium">加载视图中...</span>
      </div>
    </div>
  )
}

export default function Home() {
  const { currentView } = useAppStore()
  const ViewComponent = VIEW_MAP[currentView] || InspireView

  return (
    <div className="w-full h-full overflow-y-auto overflow-x-hidden custom-scrollbar bg-background">
      <Suspense fallback={<ViewSkeleton />}>
        <ViewComponent />
      </Suspense>
    </div>
  )
}
