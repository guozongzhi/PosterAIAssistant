'use client'

import React, { useState } from 'react'
import { MCPService } from '@/services/api'
import { useAppStore } from '@/stores/appStore'
import { X, CheckCircle2, Cookie, ClipboardPaste, ExternalLink, AlertCircle, Monitor } from 'lucide-react'

interface UserAuthModalProps {
  isOpen: boolean
  onClose: () => void
}

const STEPS = [
  {
    icon: ExternalLink,
    title: '打开小红书网页版',
    desc: '在浏览器中访问 xiaohongshu.com 并登录你的账号',
    link: 'https://www.xiaohongshu.com',
  },
  {
    icon: Monitor,
    title: '从「网络」面板复制',
    desc: '按 F12 → 网络(Network) → 刷新页面 → 点击任意请求 → 在「标头(Headers)」中找到「Cookie」→ 右键点击「复制值(Copy value)」',
  },
  {
    icon: ClipboardPaste,
    title: '粘贴并确认导入',
    desc: '在下方输入框粘贴（Ctrl+V），必须包含 web_session 等关键字段',
  },
]

export function UserAuthModal({ isOpen, onClose }: UserAuthModalProps) {
  const [cookieInput, setCookieInput] = useState('')
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const { currentPlatform, updateAccount } = useAppStore()

  const handleSubmit = async () => {
    if (currentPlatform !== 'xiaohongshu') {
        alert('该平台的自动同步功能正在开发中，请先使用小红书平台。')
        return
    }

    const trimmed = cookieInput.trim()
    if (!trimmed) {
      setErrorMsg('请先粘贴 Cookie 内容')
      setStatus('error')
      return
    }

    if (trimmed.includes('…')) {
      setErrorMsg('检测到省略号 (…)，请勿直接从 Console 复制，请按步骤 2 从 Network 面板获取完整版本')
      setStatus('error')
      return
    }

    if (!trimmed.includes('web_session') && !trimmed.includes('a1')) {
        setErrorMsg('Cookie 格式不完整，请确保复制了完整的 Request Cookie')
        setStatus('error')
        return
    }

    try {
      setStatus('submitting')
      setErrorMsg('')
      const res = await MCPService.importCookies(trimmed)

      if (res.code === 200) {
        // 1. 尝试触发一次状态检查，确保同步完成
        try {
            const statusRes = await MCPService.checkLoginStatus()
            if (statusRes.code === 200 && statusRes.data?.is_logged_in) {
                 // 1. 立即设置基本登录状态，让侧边栏显示“同步中”
                 updateAccount('xiaohongshu', { isConnected: true, isSyncing: true })

                 // 2. 触发详细信息抓取
                 MCPService.getMyProfile().then(profileRes => {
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
                 }).catch(e => console.log('Silent profile sync:', e))
            }
        } catch (e) {
            console.error('Initial status check failed:', e)
        }

        setStatus('success')

        // 2. 收到响应并确认后，稍作停留再关闭，给用户明确反馈
        setTimeout(() => {
          onClose()
          setStatus('idle')
          setCookieInput('')
        }, 1500)
      } else {
        setErrorMsg('导入失败: ' + (res.message || '服务器响应异常'))
        setStatus('error')
      }
    } catch (err: any) {
      const detail = err?.response?.data?.detail 
                     || err?.response?.data?.message 
                     || err?.message 
                     || '未知网络异常'
      setErrorMsg(`系统拦截: ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`)
      setStatus('error')
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-white rounded-[20px] shadow-2xl w-[480px] overflow-hidden relative animate-in zoom-in-95 duration-200">
        <button
          onClick={() => { onClose(); setStatus('idle'); setCookieInput(''); setErrorMsg('') }}
          className="absolute top-4 right-4 text-text-muted hover:text-text-main transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-8 flex flex-col">
          {/* Header */}
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
              <Cookie className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="text-[17px] font-bold text-text-main">手动导入全量 Cookie</h3>
              <p className="text-xs text-text-muted mt-0.5">请务必从 Network 面板复制，以包含 HttpOnly 令牌</p>
            </div>
          </div>

          {/* Steps */}
          <div className="space-y-4 mb-5">
            {STEPS.map((step, i) => (
              <div key={i} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-bold text-primary">{i + 1}</span>
                  </div>
                  {i < STEPS.length - 1 && <div className="w-px flex-1 bg-border mt-1" />}
                </div>
                <div className="flex-1 pb-1">
                  <p className="text-sm font-semibold text-text-main">{step.title}</p>
                  <p className="text-xs text-text-muted mt-0.5 leading-relaxed">{step.desc}</p>
                  {step.link && (
                    <a
                      href={step.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      打开小红书
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Tips Box */}
          <div className="mb-4 bg-orange-50 border border-orange-200 rounded-xl p-3 flex gap-2.5">
            <AlertCircle className="w-4 h-4 text-orange-500 flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-orange-800 leading-normal">
              <b>为什么点击没反应？</b> 之前的指令无法复制敏感登录态（HttpOnly）。
              请严格按照第 2 步<b>从「标头(Headers)」中找到「Cookie」并「复制值」</b>。
            </p>
          </div>

          {/* Cookie Input */}
          <textarea
            value={cookieInput}
            onChange={(e) => { setCookieInput(e.target.value); if (status === 'error') setStatus('idle') }}
            placeholder="粘贴从 Network 面板复制的完整 Cookie 字符串..."
            className="w-full h-[80px] px-3 py-2.5 border border-border rounded-xl text-xs font-mono resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all bg-[#FAFAFA] placeholder:text-text-muted/50"
            disabled={status === 'submitting' || status === 'success'}
          />

          {/* Error Message */}
          {status === 'error' && errorMsg && (
            <div className="flex items-center gap-1.5 mt-2 text-red-500">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="text-xs">{errorMsg}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            onClick={handleSubmit}
            disabled={status === 'submitting' || status === 'success' || !cookieInput.trim()}
            className={`mt-4 w-full py-2.5 rounded-xl text-sm font-semibold transition-all duration-200
              ${status === 'success'
                ? 'bg-green-500 text-white'
                : status === 'submitting'
                  ? 'bg-primary/70 text-white cursor-wait'
                  : cookieInput.trim()
                    ? 'bg-primary text-white hover:bg-primary/90 active:scale-[0.98]'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
          >
            {status === 'success' ? (
              <span className="flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                导入成功
              </span>
            ) : status === 'submitting' ? (
              '正在导入...'
            ) : (
              '确认导入并同步'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
