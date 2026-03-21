'use client'

import { useAppStore } from '@/stores/appStore'

import { InspireView } from '@/components/views/InspireView'
import { GenerateView } from '@/components/views/GenerateView'
import { ReplicateView } from '@/components/views/ReplicateView'
import { VideoToNotesView } from '@/components/views/VideoToNotesView'
import { BookBreakdownView } from '@/components/views/BookBreakdownView'
import { ImageAIView } from '@/components/views/ImageAIView'
import { DigitalHumanView } from '@/components/views/DigitalHumanView'
import { BlogView } from '@/components/views/BlogView'
import { PodcastView } from '@/components/views/PodcastView'
import { VideoScriptView } from '@/components/views/VideoScriptView'
import { SettingsView } from '@/components/views/SettingsView'

export default function Home() {
  const { currentView } = useAppStore()

  // 渲染当前侧边栏选中的视图
  const renderView = () => {
    switch (currentView) {
      case 'inspire': return <InspireView />
      case 'generate': return <GenerateView />
      case 'replicate': return <ReplicateView />
      case 'v2n': return <VideoToNotesView />
      case 'book': return <BookBreakdownView />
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
