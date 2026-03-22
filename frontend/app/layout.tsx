import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Sidebar from '@/components/layout/Sidebar'
import Topbar from '@/components/layout/Topbar'
import { ThemeWrapper } from '@/components/layout/ThemeWrapper'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Poster AI Assistant',
  description: 'AI 赋能的跨平台内容创作工作台',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body className={inter.className}>
        <ThemeWrapper>
          <div className="flex w-screen h-screen bg-background overflow-hidden text-text-main font-sans antialiased">
            {/* 左侧全局导航 */}
            <Sidebar />

            {/* 右侧主内容区 */}
            <div className="flex flex-col flex-1 h-full min-w-0 bg-[#F4F4F4] relative">
              <Topbar />
              
              {/* 工作区视窗 */}
              <main className="flex-1 overflow-hidden relative">
                {children}
              </main>
            </div>
          </div>
        </ThemeWrapper>
      </body>
    </html>
  )
}
