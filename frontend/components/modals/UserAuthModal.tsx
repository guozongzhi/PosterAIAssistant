'use client'

import React, { useState, useEffect } from 'react'
import { MCPService } from '@/services/api'
import { useAppStore } from '@/stores/appStore'
import { X, CheckCircle2, Cookie, ClipboardPaste, ExternalLink, AlertCircle, Monitor, Loader2, ShieldCheck, ArrowRight, Smartphone, KeyRound } from 'lucide-react'
import clsx from 'clsx'

interface UserAuthModalProps {
  isOpen: boolean
  onClose: () => void
}

const STEPS = [
  {
    icon: ExternalLink,
    title: '第一步：访问站点',
    desc: '在网页中打开小红书并确保已登录。',
    link: 'https://www.xiaohongshu.com',
    color: 'text-blue-500',
    bgColor: 'bg-blue-50'
  },
  {
    icon: Monitor,
    title: '第二步：精准提取',
    desc: 'F12 打开控制台 → 网络 (Network) → 刷新 → 点击任意接口 → 复制 Cookie。',
    color: 'text-purple-500',
    bgColor: 'bg-purple-50'
  },
  {
    icon: ClipboardPaste,
    title: '第三步：粘贴并同步',
    desc: '将内容粘贴至下方，系统自动建立信道。',
    color: 'text-green-500',
    bgColor: 'bg-green-50'
  },
]

export function UserAuthModal({ isOpen, onClose }: UserAuthModalProps) {
  const [activeTab, setActiveTab] = useState<'phone' | 'cookie'>('phone')
  
  // Cookie 态
  const [cookieInput, setCookieInput] = useState('')
  
  // Phone 态
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [countdown, setCountdown] = useState(0)
  
  // 全局态
  const [status, setStatus] = useState<'idle' | 'sending' | 'submitting' | 'syncing' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  
  const { currentPlatform, updateAccount } = useAppStore()

  useEffect(() => {
    let timer: NodeJS.Timeout
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(c => c - 1), 1000)
    }
    return () => clearTimeout(timer)
  }, [countdown])

  const handleClose = () => {
    onClose()
    setTimeout(() => {
      setStatus('idle')
      setCookieInput('')
      setPhone('')
      setCode('')
      setErrorMsg('')
      setActiveTab('phone')
    }, 300)
  }

  const syncAccount = async () => {
    setStatus('syncing')
    try {
      const statusRes = await MCPService.checkLoginStatus()
      // 注意：后端的 check-login 会包装成 {"data": {"logged_in": true}}
      // 为了安全，我们兼容多种可能的数据层级结构
      const loggedIn = statusRes.data?.logged_in || statusRes.data?.data?.logged_in || statusRes.data?.is_logged_in;
      if (statusRes.code === 200 && loggedIn) {
        updateAccount('xiaohongshu', { isConnected: true, isSyncing: true })
        
        const profileRes = await MCPService.getMyProfile()
        if (profileRes.code === 200 && profileRes.data) {
          updateAccount('xiaohongshu', {
            id: profileRes.data.userBasicInfo?.redId || profileRes.data.user_id,
            nickname: profileRes.data.userBasicInfo?.nickname || profileRes.data.nickname,
            avatar: profileRes.data.userBasicInfo?.images || profileRes.data.avatar,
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
  }

  const handleSendCode = async () => {
    if (!phone.trim()) {
      setErrorMsg('请输入手机号')
      setStatus('error')
      return
    }
    if (!/^1[3-9]\d{9}$/.test(phone.trim())) {
      setErrorMsg('请输入有效的 11 位手机号')
      setStatus('error')
      return
    }

    try {
      setStatus('sending')
      setErrorMsg('')
      const res = await MCPService.sendCode(phone.trim())
      
      if (res.code === 200 && res.data?.success !== false) {
        setCountdown(60)
        setStatus('idle')
      } else {
        setErrorMsg(res.data?.error || res.message || '发送验证码失败')
        setStatus('error')
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || err?.message || '网络通信中断')
      setStatus('error')
    }
  }

  const handlePhoneSubmit = async () => {
    if (!phone.trim() || !code.trim()) {
      setErrorMsg('请完善手机号与验证码')
      setStatus('error')
      return
    }

    try {
      setStatus('submitting')
      setErrorMsg('')
      const res = await MCPService.verifyCode(code.trim())

      if (res.code === 200 && res.data?.success !== false) {
        await syncAccount()
      } else {
        setErrorMsg(res.data?.error || res.message || '验证码校验失败')
        setStatus('error')
      }
    } catch (err: any) {
      // API 返回了 HTTP 400，axios 会抛出异常，可以通过 error.response 获取真实错误信息
      const errMsg = err?.response?.data?.message || err?.response?.data?.detail || err?.message || '网络通信中断'
      setErrorMsg(errMsg)
      setStatus('error')
    }
  }

  const handleCookieSubmit = async () => {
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

      if (res.code === 200 && res.data?.success !== false) {
        await syncAccount()
      } else {
        setErrorMsg(res.data?.error || res.message || '令牌校验失败，请检查 Cookie 完整性')
        setStatus('error')
      }
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.response?.data?.detail || err?.message || '网络通信中断'
      setErrorMsg(errMsg)
      setStatus('error')
    }
  }

  const handleSubmit = () => {
    if (currentPlatform !== 'xiaohongshu') {
      alert('当前仅支持小红书平台的自动化信道同步。')
      return
    }
    if (activeTab === 'phone') {
      handlePhoneSubmit()
    } else {
      handleCookieSubmit()
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in duration-300" 
        onClick={handleClose}
      />
      
      <div className="relative w-full max-w-[540px] max-h-[90vh] bg-white rounded-[24px] shadow-2xl shadow-black/10 animate-in zoom-in-95 duration-300 flex flex-col border border-white overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-platform/40 via-platform to-platform/40" />
        
        <button
          onClick={handleClose}
          className="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-full bg-bg-secondary hover:bg-bg-hover text-text-muted transition-all z-20"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-8 pb-6 overflow-y-auto custom-scrollbar">
          <header className="mb-6">
            <div className="flex items-center gap-3 mb-1.5">
              <div className="w-10 h-10 rounded-xl bg-platform/10 flex items-center justify-center text-platform shadow-sm">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h2 className="text-[20px] font-bold text-text-main tracking-tight">建立自动化信道</h2>
            </div>
            <p className="text-[12px] text-text-muted">连接成功后，Poster AI 将获得在您本地执行发布任务的授权。</p>
          </header>

          <div className="flex items-center gap-2 p-1 bg-bg-secondary/50 rounded-xl mb-6">
            <button
              onClick={() => { setActiveTab('phone'); setErrorMsg(''); setStatus('idle'); }}
              className={clsx(
                "flex-1 flex items-center justify-center gap-2 h-10 rounded-lg text-[14px] font-bold transition-all duration-300",
                activeTab === 'phone' ? "bg-white text-platform shadow-sm pointer-events-none" : "text-text-muted hover:text-text-main"
              )}
            >
              <Smartphone className="w-4 h-4" />
              手机验证码
            </button>
            <button
              onClick={() => { setActiveTab('cookie'); setErrorMsg(''); setStatus('idle'); }}
              className={clsx(
                "flex-1 flex items-center justify-center gap-2 h-10 rounded-lg text-[14px] font-bold transition-all duration-300",
                activeTab === 'cookie' ? "bg-white text-platform shadow-sm pointer-events-none" : "text-text-muted hover:text-text-main"
              )}
            >
              <Cookie className="w-4 h-4" />
              Cookie 导入
            </button>
          </div>

          <div className="min-h-[140px]">
            {activeTab === 'phone' ? (
              <div className="space-y-4 animate-in fade-in slide-in-from-left-4 duration-300">
                <div className="relative group">
                  <div className="absolute inset-0 bg-platform/5 rounded-2xl -m-0.5 group-focus-within:bg-platform/10 transition-colors pointer-events-none" />
                  <div className="relative flex items-center bg-white border-2 border-border/80 rounded-2xl focus-within:border-platform/40 transition-all shadow-inner overflow-hidden">
                    <div className="pl-4 pr-3 text-text-muted font-bold text-[14px] border-r border-border/80">+86</div>
                    <input
                      type="text"
                      maxLength={11}
                      value={phone}
                      onChange={(e) => { setPhone(e.target.value.replace(/\D/g, '')); if (status === 'error') setStatus('idle') }}
                      placeholder="输入手机号码"
                      className="flex-1 w-full h-12 px-4 text-[15px] font-mono leading-relaxed focus:outline-none placeholder:text-text-muted/40 bg-transparent"
                      disabled={status === 'submitting' || status === 'syncing' || status === 'success'}
                    />
                  </div>
                </div>

                <div className="relative group">
                  <div className="absolute inset-0 bg-platform/5 rounded-2xl -m-0.5 group-focus-within:bg-platform/10 transition-colors pointer-events-none" />
                  <div className="relative flex items-center bg-white border-2 border-border/80 rounded-2xl focus-within:border-platform/40 transition-all shadow-inner overflow-hidden pl-4 pr-1.5 py-1.5 bg-transparent">
                    <KeyRound className="w-5 h-5 text-text-muted mr-3" />
                    <input
                      type="text"
                      maxLength={6}
                      value={code}
                      onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); if (status === 'error') setStatus('idle') }}
                      placeholder="输入6位验证码"
                      className="flex-1 w-full h-9 text-[15px] font-mono leading-relaxed focus:outline-none placeholder:text-text-muted/40 bg-transparent"
                      disabled={status === 'submitting' || status === 'syncing' || status === 'success'}
                    />
                    <button
                      onClick={handleSendCode}
                      disabled={countdown > 0 || status === 'sending'}
                      className="shrink-0 h-9 px-4 ml-2 rounded-xl bg-platform/10 hover:bg-platform/20 text-platform text-[13px] font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {status === 'sending' ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : countdown > 0 ? `${countdown}s 后重发` : '获取验证码'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="grid grid-cols-1 gap-2 mb-4">
                  {STEPS.map((step, i) => (
                    <div key={i} className="group relative flex items-start gap-3 p-3 rounded-2xl hover:bg-bg-secondary/50 transition-colors border border-transparent hover:border-border/60">
                      <div className={clsx("w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 shadow-sm", step.bgColor, step.color)}>
                        <step.icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="text-[13px] font-bold text-text-main">{step.title}</span>
                          {step.link && (
                            <a 
                              href={step.link} 
                              target="_blank" 
                              className="text-[11px] font-bold text-platform flex items-center gap-1 hover:underline"
                            >
                              前往 <ArrowRight className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <p className="text-[11px] text-text-muted leading-relaxed">{step.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="relative group">
                  <div className="absolute inset-0 bg-platform/5 rounded-2xl -m-0.5 group-focus-within:bg-platform/10 transition-colors pointer-events-none" />
                  <textarea
                    value={cookieInput}
                    onChange={(e) => { setCookieInput(e.target.value); if (status === 'error') setStatus('idle') }}
                    placeholder="在此粘贴 Cookie..."
                    className="relative w-full h-[80px] bg-white border-2 border-border/80 rounded-2xl p-4 text-[12px] font-mono leading-relaxed focus:outline-none focus:border-platform/40 transition-all placeholder:text-text-muted/40 shadow-inner resize-none"
                    disabled={status === 'submitting' || status === 'syncing' || status === 'success'}
                  />
                </div>
              </div>
            )}
          </div>

          {status === 'error' && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-100 flex items-start gap-2.5 animate-in shake-1">
              <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
              <div className="text-[12px] text-red-600 font-medium break-all">{errorMsg}</div>
            </div>
          )}

          <div className="mt-6">
            <button
              onClick={handleSubmit}
              disabled={status !== 'idle' && status !== 'error'}
              className={clsx(
                "w-full h-12 rounded-2xl flex items-center justify-center gap-2 text-[15px] font-bold transition-all duration-300 shadow-lg",
                status === 'success' ? "bg-green-500 text-white shadow-green-200" :
                status === 'submitting' || status === 'syncing' || status === 'sending' ? "bg-bg-secondary text-text-muted cursor-wait" :
                "bg-platform text-white shadow-platform/20 hover:shadow-platform/40 hover:-translate-y-0.5 active:scale-[0.98]"
              )}
            >
              {(status === 'submitting' || status === 'syncing' || status === 'sending') && <Loader2 className="w-4 h-4 animate-spin" />}
              {status === 'idle' && (activeTab === 'phone' ? '登录并同步账号' : '导入并同步账号')}
              {status === 'sending' && '正在处理...'}
              {status === 'submitting' && '正在校验令牌安全属性...'}
              {status === 'syncing' && '正在拉取云端画像...'}
              {status === 'error' && (activeTab === 'phone' ? '重试登录' : '重试导入')}
              {status === 'success' && (
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5" />
                  信道连接成功
                </div>
              )}
            </button>
          </div>
          
          <div className="mt-4 p-3 rounded-xl bg-orange-50/50 border border-orange-100 flex items-start gap-2.5">
            <AlertCircle className="w-3.5 h-3.5 text-orange-500 mt-0.5 shrink-0" />
            <div className="text-[10.5px] text-orange-800 leading-relaxed font-medium">
              <span className="font-bold">安全提示：</span>
              Session 令牌以加密形式持久化在服务端，不再使用时请点击侧边栏注销。
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
