'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Book, Images, Settings, Home, Moon, Sun, Palette } from 'lucide-react'
import { useSettingsStore } from '@/stores/settings-store'
import { Button } from '@/components/ui/button'
import { LanguageSwitcher } from '@/components/language-switcher'
import { useTranslations } from 'next-intl'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const { hasApiKey, initSession } = useSettingsStore()
  const [mounted, setMounted] = useState(false)
  const [locale, setLocale] = useState('zh')
  const [isDark, setIsDark] = useState(false)
  const t = useTranslations()

  useEffect(() => {
    setMounted(true)
    initSession()

    // Get locale from cookie
    const cookieLocale = document.cookie
      .split('; ')
      .find(row => row.startsWith('locale='))
      ?.split('=')[1] || 'zh'
    setLocale(cookieLocale)

    // Check dark mode
    const isDarkMode = document.documentElement.classList.contains('dark')
    setIsDark(isDarkMode)
  }, [initSession])

  useEffect(() => {
    if (mounted && !hasApiKey) {
      router.push('/setup')
    }
  }, [mounted, hasApiKey, router])

  const toggleDarkMode = () => {
    const newDark = !isDark
    setIsDark(newDark)
    document.documentElement.classList.toggle('dark', newDark)
    localStorage.setItem('theme', newDark ? 'dark' : 'light')
  }

  if (!mounted || !hasApiKey) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-artistic">
        <div className="relative">
          <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse" />
          <div className="relative w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Floating navbar with artistic styling */}
      <header className="sticky top-4 z-50 mx-4 md:mx-8">
        <nav className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-2xl shadow-soft px-6 py-3">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative">
                <div className="absolute inset-0 bg-primary/30 rounded-lg blur-md group-hover:bg-primary/50 transition-colors" />
                <div className="relative w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
                  <Palette className="h-5 w-5 text-primary-foreground" />
                </div>
              </div>
              <span className="text-xl font-serif font-semibold text-gradient">
                Novel Illustrations
              </span>
            </Link>

            {/* Navigation Links */}
            <div className="hidden md:flex items-center gap-1">
              <Link href="/">
                <Button variant="ghost" size="sm" className="gap-2 hover:bg-primary/10">
                  <Home className="h-4 w-4" />
                  {t('nav.home')}
                </Button>
              </Link>
              <Link href="/novels">
                <Button variant="ghost" size="sm" className="gap-2 hover:bg-primary/10">
                  <Book className="h-4 w-4" />
                  {t('nav.novels')}
                </Button>
              </Link>
              <Link href="/collections">
                <Button variant="ghost" size="sm" className="gap-2 hover:bg-primary/10">
                  <Images className="h-4 w-4" />
                  {t('nav.collections')}
                </Button>
              </Link>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleDarkMode}
                className="hover:bg-primary/10"
              >
                {isDark ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </Button>
              <LanguageSwitcher currentLocale={locale} />
              <Link href="/setup">
                <Button variant="ghost" size="icon" className="hover:bg-primary/10">
                  <Settings className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 mt-20">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Palette className="h-4 w-4" />
              <span className="text-sm">Novel Illustration Platform</span>
            </div>
            <div className="text-sm text-muted-foreground">
              Powered by ZenMux AI
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}