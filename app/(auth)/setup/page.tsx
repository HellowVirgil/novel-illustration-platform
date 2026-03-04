'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import { useSettingsStore } from '@/stores/settings-store'
import { LanguageSwitcher } from '@/components/language-switcher'
import { nanoid } from 'nanoid'
import type { ImageProvider } from '@/types'
import { useTranslations } from 'next-intl'
import { Palette, Sparkles, Key, Wand2, ArrowRight } from 'lucide-react'

export default function SetupPage() {
  const router = useRouter()
  const { toast } = useToast()
  const t = useTranslations()
  const { sessionId, setSessionId, setHasApiKey, setImageProvider, initSession } = useSettingsStore()

  const [zenmuxKey, setZenmuxKey] = useState('')
  const [imageProvider, setImageProviderLocal] = useState<ImageProvider>('gemini-3.1-flash')
  const [isLoading, setIsLoading] = useState(false)
  const [locale, setLocale] = useState('zh')

  // Initialize session on mount
  useEffect(() => {
    initSession()

    // Get locale from cookie
    const cookieLocale = document.cookie
      .split('; ')
      .find(row => row.startsWith('locale='))
      ?.split('=')[1] || 'zh'
    setLocale(cookieLocale)
  }, [initSession])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!zenmuxKey.trim()) {
      toast({
        title: t('common.error'),
        description: t('setup.apiKeyPlaceholder'),
        variant: 'destructive',
      })
      return
    }

    setIsLoading(true)

    try {
      // Get or create session ID
      let currentSessionId = sessionId
      if (!currentSessionId) {
        currentSessionId = nanoid()
        setSessionId(currentSessionId)
      }

      const response = await fetch('/api/keys/store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: currentSessionId,
          zenmuxKey: zenmuxKey.trim(),
          imageApiProvider: imageProvider,
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || t('toasts.error.failedToSaveKey'))
      }

      setHasApiKey(true)
      setImageProvider(imageProvider)

      toast({
        title: t('common.success'),
        description: t('toasts.apiKeySaved'),
      })

      router.push('/')
    } catch (error) {
      toast({
        title: t('common.error'),
        description: error instanceof Error ? error.message : t('toasts.error.failedToSaveKey'),
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden p-4">
      {/* Artistic background */}
      <div className="absolute inset-0 bg-gradient-artistic" />
      <div className="absolute top-20 left-10 w-64 h-64 bg-primary/10 rounded-full blur-3xl animate-float" />
      <div className="absolute bottom-20 right-10 w-80 h-80 bg-accent/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />
      <div className="absolute top-1/3 right-1/4 w-48 h-48 bg-secondary/30 rounded-full blur-2xl animate-float" style={{ animationDelay: '4s' }} />

      {/* Language switcher */}
      <div className="absolute top-6 right-6 z-20">
        <LanguageSwitcher currentLocale={locale} />
      </div>

      {/* Main card */}
      <Card className="w-full max-w-md relative z-10 card-artistic animate-fade-up">
        <CardHeader className="text-center pb-2">
          {/* Logo */}
          <div className="mx-auto mb-4 relative">
            <div className="absolute inset-0 bg-primary/30 rounded-2xl blur-xl" />
            <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
              <Palette className="h-8 w-8 text-primary-foreground" />
            </div>
          </div>
          <CardTitle className="text-2xl font-serif">{t('setup.title')}</CardTitle>
          <CardDescription className="text-base">
            {t('setup.description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="zenmux-key" className="flex items-center gap-2">
                <Key className="h-4 w-4" />
                {t('setup.apiKeyLabel')}
              </Label>
              <Input
                id="zenmux-key"
                type="password"
                placeholder={t('setup.apiKeyPlaceholder')}
                value={zenmuxKey}
                onChange={(e) => setZenmuxKey(e.target.value)}
                disabled={isLoading}
                className="transition-all focus:ring-2 focus:ring-primary/20"
              />
              <p className="text-xs text-muted-foreground leading-relaxed">
                {t('setup.apiKeyHint')}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="image-provider" className="flex items-center gap-2">
                <Wand2 className="h-4 w-4" />
                {t('setup.modelLabel')}
              </Label>
              <Select
                value={imageProvider}
                onValueChange={(v) => setImageProviderLocal(v as ImageProvider)}
                disabled={isLoading}
              >
                <SelectTrigger className="transition-all focus:ring-2 focus:ring-primary/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gemini-3.1-flash">
                    {t('setup.modelFlash')}
                  </SelectItem>
                  <SelectItem value="gemini-3.1-pro">
                    {t('setup.modelPro')}
                  </SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {t('setup.modelHint')}
              </p>
            </div>

            <Button
              type="submit"
              className="w-full btn-artistic py-6 text-lg group"
              disabled={isLoading}
            >
              <Sparkles className="h-5 w-5 mr-2" />
              {isLoading ? t('common.loading') : t('setup.continue')}
              <ArrowRight className="h-5 w-5 ml-2 transition-transform group-hover:translate-x-1" />
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-border/50 text-center text-sm text-muted-foreground">
            <p>
              {t('setup.needKey')}{' '}
              <a
                href="https://zenmux.ai"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline font-medium"
              >
                {t('setup.visitSite')}
              </a>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}