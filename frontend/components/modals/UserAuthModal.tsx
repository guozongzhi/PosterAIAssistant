'use client'

import React, { useState } from 'react'
import { MCPService } from '@/services/api'
import { useAppStore } from '@/stores/appStore'
import { X, CheckCircle2, Cookie, ClipboardPaste, ExternalLink, AlertCircle, Monitor, Loader2, ShieldCheck, ArrowRight } from 'lucide-react'
import clsx from 'clsx'

interface UserAuthModalProps {
  isOpen: boolean
  onClose: () => void
}

const STEPS = [
  {
    icon: ExternalLink,
    title: '第一步：访问站点',
    desc: '在浏览器中打开小红书网页版并确保已处于登录状态。',
    link: 'https://www.xiaohongshu.com',
    color: 'text-blue-500',
    bgColor: 'bg-blue-50'
  },
  {
    icon: Monitor,
    title: '第二步：精准提取',
    desc: 'F12 打开控制台 → 网络 (Network) → 刷新 → 点击任意接口 → 在 Header 中完整复制 Cookie 字段。',
    color: 'text-purple-500',
    bgColor: 'bg-purple-50'
  },
  {
    icon: ClipboardPaste,
    title: '第三步：粘贴并同步',
    desc: '将获取的内容粘贴至下方。系统将自动建立安全通信信道并拉取侧写。',
    color: 'text-green-500',
    bgColor: 'bg-green-50'
  },
]

export function UserAuthModal({ isOpen, onClose }: UserAuthModalProps) {
  const [cookieInput, setCookieInput] = useState('')
  const [status, setStatus] = useState<'idle' | 'submitting' | 'syncing' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const { currentPlatform, updateAccount } = useAppStore()

  const handleClose = () => {
    onClose()
    setTimeout(() => {
      setStatus('idle')
      setCookieInput('')
      setErrorMsg('')
    }, 300)
  }

  const handleSubmit = async () => {
    if (currentPlatform !== 'xiaohongshu') {
        alert('当前仅支持小红书平台的自动化信道同步。')
        return
    }

    const trimmed = cookieInput.trim()
    if (!trimmed) {
      setErrorMsg('请粘贴有效的 Cookie 内容')
      setStatus('error')
      return
    }

    if (trimmed.includes('…')) {
      setErrorMsg('检测到省略号，请从 Headers 面板复制“原始值”，而非 Console 打印值。')
      setStatus('error')
      return
    }

    try {
      setStatus('submitting')
      setErrorMsg('')
      const res = await MCPService.importCookies(trimmed)

      if (res.code === 200) {
        setStatus('syncing')
        
        // 触发后端全量同步
        try {
            const statusRes = await MCPService.checkLoginStatus()
            if (statusRes.code === 200 && statusRes.data?.is_logged_in) {
                 updateAccount('xiaohongshu', { isConnected: true, isSyncing: true })
                 
                 const profileRes = await MCPService.getMyProfile()
                 if (profileRes.code === 200 && profileRes.data) {
                    updateAccount('xiaohongshu', {
                        id: profileRes.data.userBasicInfo?.redId,
                        nickname: profileRes.data.userBasicInfo?.nickname,
                        avatar: profileRes.data.userBasicInfo?.images,
                        isConnected: true,
                        isSyncing: false,
                        details: profileRes.data
                    })
                 }
            }
        } catch (e) {
            console.error('Sync failed but login persisted:', e)
        }

        setStatus('success')
        setTimeout(handleClose, 1500)
      } else {
        setErrorMsg(res.message || '令牌校验失败，请检查 Cookie 完整性')
        setStatus('error')
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || err?.message || '网络通信中断')
      setStatus('error')
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in duration-300" 
        onClick={handleClose}
      />
      
      <div className="relative w-full max-w-[540px] bg-white rounded-[32px] shadow-2xl shadow-black/10 overflow-hidden animate-in zoom-in-95 duration-300 flex flex-col border border-white">
        {/* 背景光晕 */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-platform/40 via-platform to-platform/40" />
        
        <button
          onClick={handleClose}
          className="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-full bg-bg-secondary hover:bg-bg-hover text-text-muted transition-all z-20"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-10">
          <header className="mb-8">
            <div className="flex items-center gap-4 mb-2">
              <div className="w-12 h-12 rounded-2xl bg-platform/10 flex items-center justify-center text-platform shadow-sm">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h2 className="text-[22px] font-bold text-text-main tracking-tight">建立小红书自动化信道</h2>
            </div>
            <p className="text-[13px] text-text-muted">通过导入 Session 令牌， Poster AI 将获得在您本地执行发布任务的授权。</p>
          </header>

          <div className="grid grid-cols-1 gap-3 mb-8">
            {STEPS.map((step, i) => (
              <div key={i} className="group relative flex items-start gap-4 p-4 rounded-2xl hover:bg-bg-secondary/50 transition-colors border border-transparent hover:border-border/60">
                <div className={clsx("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm", step.bgColor, step.color)}>
                  <step.icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[14px] font-bold text-text-main">{step.title}</span>
                    {step.link && (
                      <a 
                        href={step.link} 
                        target="_blank" 
                        className="text-[11px] font-bold text-platform flex items-center gap-1 hover:underline"
                      >
                        立即前往 <ArrowRight className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <p className="text-[12px] text-text-muted leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="relative group">
            <div className="absolute inset-0 bg-platform/5 rounded-2xl -m-0.5 group-focus-within:bg-platform/10 transition-colors pointer-events-none" />
            <textarea
              autoFocus
              value={cookieInput}
              onChange={(e) => { setCookieInput(e.target.value); if (status === 'error') setStatus('idle') }}
              placeholder="请在此粘贴从 Network 面板获取的完整 Cookie 值..."
              className="relative w-full h-[100px] bg-white border-2 border-border/80 rounded-2xl p-4 text-[12px] font-mono leading-relaxed focus:outline-none focus:border-platform/40 transition-all placeholder:text-text-muted/40 shadow-inner"
              disabled={status === 'submitting' || status === 'syncing' || status === 'success'}
            />
          </div>

          {status === 'error' && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-100 flex items-start gap-2.5 animate-in shake-1">
              <AlertCircle className="w-4 h-4 text-red-500 mt-0.5" />
              <div className="text-[12px] text-red-600 font-medium">{errorMsg}</div>
            </div>
          )}

          <div className="mt-8">
            <button
              onClick={handleSubmit}
              disabled={status !== 'idle' && status !== 'error' || !cookieInput.trim()}
              className={clsx(
                "w-full h-12 rounded-2xl flex items-center justify-center gap-2 text-[15px] font-bold transition-all duration-300 shadow-lg active:scale-[0.98]",
                status === 'success' ? "bg-green-500 text-white shadow-green-200" :
                status === 'submitting' || status === 'syncing' ? "bg-bg-secondary text-text-muted cursor-wait" :
                cookieInput.trim() ? "bg-platform text-white shadow-platform/20 hover:shadow-platform/40 hover:-translate-y-0.5" : "bg-bg-secondary text-text-muted cursor-not-allowed shadow-none"
              )}
            >
              {(status === 'submitting' || status === 'syncing') && <Loader2 className="w-4 h-4 animate-spin" />}
              {status === 'idle' && '确认导入并同步账号'}
              {status === 'submitting' && '正在校验令牌安全属性...'}
              {status === 'syncing' && '正在拉取云端画像...'}
              {status === 'error' && '重试导入'}
              {status === 'success' && (
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5" />
                  信道连接成功
                </div>
              )}
            </button>
          </div>
          
          <div className="mt-6 p-4 rounded-2xl bg-orange-50/50 border border-orange-100 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-orange-500 mt-0.5" />
            <div className="text-[11px] text-orange-800 leading-relaxed font-medium">
              <span className="font-bold block mb-0.5">安全与持久化提示</span>
              您的 Session 令牌将以加密形式持久化在根目录的 <code className="bg-orange-100 px-1 rounded mx-0.5 font-mono">user_config/cookies.json</code> 中。如果不再使用本工具，建议及时手动删除该文件以确保存放安全。
            </div>
          </div>
          
          <p className="mt-4 text-center text-[10px] text-text-muted opacity-40">
            连接成功后，Poster AI 的所有分发能力将对该账号开放。
          </p>
        </div>
      </div>
    </div>
  )
}

