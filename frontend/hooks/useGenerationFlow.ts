'use client'

import { useState, useCallback } from 'react'

/**
 * 通用的 AI 内容生成流程 Hook
 * 
 * 设计思路：
 * - 将多个视图中重复的 `empty → generating → done` 状态机抽取为单一 Hook
 * - 集中管理生成延时、回调逻辑与错误捕获
 * - 减少 BlogView、PodcastView、VideoScriptView 等视图中的样板代码
 */
export type GenerationState = 'empty' | 'generating' | 'done' | 'error'

interface UseGenerationFlowOptions {
  /** 模拟生成耗时（毫秒），默认 3000 */
  delay?: number
  /** 生成完成后的回调 */
  onComplete?: () => void
  /** 生成失败后的回调 */
  onError?: (error: Error) => void
}

export function useGenerationFlow(options: UseGenerationFlowOptions = {}) {
  const { delay = 3000, onComplete, onError } = options
  const [state, setState] = useState<GenerationState>('empty')
  const [error, setError] = useState<string | null>(null)

  const generate = useCallback(async (validator?: () => boolean) => {
    // 前置校验（如检查输入是否为空）
    if (validator && !validator()) return

    setState('generating')
    setError(null)

    try {
      // 模拟生成过程，后续可替换为真实 API 调用
      await new Promise(resolve => setTimeout(resolve, delay))
      setState('done')
      onComplete?.()
    } catch (err: any) {
      setState('error')
      setError(err.message || '生成失败，请重试')
      onError?.(err)
    }
  }, [delay, onComplete, onError])

  const reset = useCallback(() => {
    setState('empty')
    setError(null)
  }, [])

  return {
    state,
    error,
    isGenerating: state === 'generating',
    isDone: state === 'done',
    isEmpty: state === 'empty',
    generate,
    reset,
  }
}
