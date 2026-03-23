import type { Metadata } from 'next'
import './globals.css'
import { Sidebar } from '@/components/layout/Sidebar'
import { Topbar } from '@/components/layout/Topbar'
import { ThemeWrapper } from '@/components/layout/ThemeWrapper'
import { ThemeProvider } from '@/components/ThemeProvider'

export const metadata: Metadata = {
  title: 'Poster AI Assistant',
  description: 'AI-powered content creation assistant',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <ThemeWrapper>
          <div className="flex h-screen w-screen bg-sidebar overflow-hidden font-sans">
            {/* Sidebar */}
            <Sidebar />
            
            {/* Main Content Area - Float Card Style */}
            <div className="flex-1 flex flex-col min-w-0 bg-background relative overflow-hidden rounded-l-[24px] my-2 mr-2 shadow-2xl ring-1 ring-white/10">
              {/* 极简氛围背光 */}
              <div className="absolute top-0 right-0 w-[800px] h-[500px] bg-gradient-to-bl from-platform-light/40 to-transparent rounded-full blur-3xl -z-10 opacity-70 pointer-events-none translate-x-1/4 -translate-y-1/4"></div>

              <Topbar />
              <main className="flex-1 overflow-hidden relative z-0">
                {children}
              </main>
            </div>
            
          </div>
          </ThemeWrapper>
        </ThemeProvider>
      </body>
    </html>
  )
}
