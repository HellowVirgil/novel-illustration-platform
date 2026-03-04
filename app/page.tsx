'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSettingsStore } from '@/stores/settings-store'

export default function RootPage() {
  const router = useRouter()
  const { hasApiKey } = useSettingsStore()

  useEffect(() => {
    if (hasApiKey) {
      router.push('/novels')
    } else {
      router.push('/setup')
    }
  }, [hasApiKey, router])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
  )
}