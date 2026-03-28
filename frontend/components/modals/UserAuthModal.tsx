'use client'

import React, { useState, useEffect, useRef } from 'react'
import { MCPService } from '@/services/api'
import { useAppStore } from '@/stores/appStore'
import { X, CheckCircle2, AlertCircle, Loader2, ShieldCheck, MonitorSmartphone, RefreshCw } from 'lucide-react'

interface UserAuthModalProps {
  isOpen: boolean
  onClose: () => void
}

export function UserAuthModal({ isOpen, onClose }: UserAuthModalProps) {
  const [status, setStatus] = useState<'idle' | 'opening' | 'waiting' | 'syncing' | 'success' | 'error' | 'timeout'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [timeLeft, setTimeLeft] = useState(120) // 120秒超时限制
  
  const { currentPlatform, updateAccount } = useAppStore()
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const pollRef = useRef<NodeJS.Timeout | null>(null)

  const stopPolling = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    if (pollRef.current) clearInterval(pollRef.current)
  }

  const handleClose = () => {
    stopPolling()
    onClose()
    setTimeout(() => {
      setStatus('idle')
      setErrorMsg('')
      setTimeLeft(120)
    }, 300)
  }

  const syncAccount = async () => {
    setStatus('syncing')
    try {
      const statusRes = await MCPService.checkLoginStatus()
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

  const startLoginFlow = async () => {
    if (currentPlatform !== 'xiaohongshu') {
      alert('当前仅支持小红书平台的自动化信道同步。')
      return
    }
    
    stopPolling()
    setStatus('opening')
    setErrorMsg('')
    setTimeLeft(120)

    try {
      // 1. 发起拉起二维码/浏览器的请求（底层会触发系统级 Chrome 弹窗）
      await MCPService.getLoginQrcode()
      
      setStatus('waiting')

      // 2. 挂载 120s 倒计时
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            stopPolling()
            setStatus('timeout')
            return 0
          }
          return prev - 1
        })
      }, 1000)

      // 3. 挂载 3s 轮询探针
      pollRef.current = setInterval(async () => {
        try {
          const statusRes = await MCPService.checkLoginStatus()
          const loggedIn = statusRes.data?.logged_in || statusRes.data?.data?.logged_in || statusRes.data?.is_logged_in;
          if (statusRes.code === 200 && loggedIn) {
            stopPolling()
            await syncAccount()
          }
        } catch (err) {
          // 忽略轮询时的偶发网络报错
        }
      }, 3000)
      
    } catch (err: any) {
      stopPolling()
      const errMsg = err?.response?.data?.message || err?.response?.data?.detail || err?.message || '网络通信中断，无法唤起原生浏览器'
      setErrorMsg(errMsg)
      setStatus('error')
    }
  }

  // 组件打开时自动触发
  useEffect(() => {
    if (isOpen) {
      startLoginFlow()
    } else {
      stopPolling()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-in fade-in duration-300" 
        onClick={handleClose}
      />
      
      <div className="relative w-full max-w-[420px] bg-white rounded-[24px] shadow-2xl shadow-black/10 animate-in zoom-in-95 duration-300 flex flex-col border border-white overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-platform/40 via-platform to-platform/40" />
        
        <button
          onClick={handleClose}
          className="absolute top-6 right-6 w-8 h-8 flex items-center justify-center rounded-full bg-bg-secondary hover:bg-bg-hover text-text-muted transition-all z-20"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-8 flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-platform/10 flex items-center justify-center text-platform shadow-sm mb-6">
            {status === 'success' ? (
              <CheckCircle2 className="w-8 h-8 text-green-500" />
            ) : status === 'error' || status === 'timeout' ? (
              <AlertCircle className="w-8 h-8 text-red-500" />
            ) : status === 'syncing' ? (
              <ShieldCheck className="w-8 h-8 animate-pulse" />
            ) : (
              <MonitorSmartphone className="w-8 h-8" />
            )}
          </div>
          
          <h2 className="text-[20px] font-bold text-text-main tracking-tight mb-2">
            {status === 'opening' ? '正在唤起专属原生浏览器...' : 
             status === 'waiting' ? '请在弹出的官方窗口中扫码' : 
             status === 'syncing' ? '已授权，正在同步云端画像...' : 
             status === 'success' ? '信道连接成功' : 
             status === 'timeout' ? '授权超时' :
             status === 'error'   ? '连接失败' : '建立自动化信道'}
          </h2>
          
          <p className="text-[13px] text-text-muted leading-relaxed max-w-[280px] mb-8 min-h-[60px]">
            {status === 'opening' && '系统正在为您分配独立的环境隔离容器，请稍候。'}
            {status === 'waiting' && (
              <span>
                原生扫码窗口已在宿主机弹出。<br/>
                请不要关闭此弹窗，扫码后系统将自动闭环。<br/>
                <span className="text-platform font-bold inline-block mt-2 text-lg">
                  {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
                </span>
              </span>
            )}
            {status === 'syncing' && '正在建立长期持久化授权连接，请勿刷新。'}
            {status === 'success' && 'Poster AI 已获得在此环境下代办的执行权限。'}
            {status === 'timeout' && '长达 2 分钟未完成扫码验证，通道已安全熔断防泄漏，请重试。'}
            {status === 'error' && errorMsg}
          </p>

          <div className="w-full flex gap-3">
            {(status === 'error' || status === 'timeout') && (
              <button
                onClick={startLoginFlow}
                className="flex-1 h-12 rounded-xl flex items-center justify-center gap-2 text-[14px] font-bold bg-platform text-white shadow-lg shadow-platform/20 hover:shadow-platform/40 hover:-translate-y-0.5 active:scale-[0.98] transition-all"
              >
                <RefreshCw className="w-4 h-4" />
                重新唤起浏览器
              </button>
            )}
            
            {(status === 'opening' || status === 'waiting' || status === 'syncing') && (
              <div className="flex-1 h-12 rounded-xl flex items-center justify-center gap-2 text-[14px] font-bold bg-bg-secondary text-text-muted cursor-wait">
                <Loader2 className="w-4 h-4 animate-spin" />
                正在侦听状态 ({status === 'syncing' ? '同步中' : '心跳检测中'})
              </div>
            )}
          </div>
          
          <div className="mt-6 w-full p-3 rounded-xl bg-orange-50/50 border border-orange-100 flex items-start gap-2.5">
            <AlertCircle className="w-3.5 h-3.5 text-orange-500 mt-0.5 shrink-0" />
            <div className="text-[10.5px] text-orange-800 leading-relaxed font-medium text-left">
              <span className="font-bold">安全提示：</span>
              您的登录态将由 Chrome 原生保持并加密隔离，不再需要繁琐的提取 Cookie 动作。系统将于后台持久化该环境。
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
