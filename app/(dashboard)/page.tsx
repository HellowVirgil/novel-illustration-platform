'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Book, Image, Sparkles, Palette, Wand2, Feather, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useSettingsStore } from '@/stores/settings-store'
import { useTranslations } from 'next-intl'

interface Novel {
  id: string
  title: string
  characters: any[]
}

export default function HomePage() {
  const router = useRouter()
  const { sessionId } = useSettingsStore()
  const t = useTranslations()
  const [stats, setStats] = useState({ novels: 0, images: 0 })

  useEffect(() => {
    const fetchStats = async () => {
      if (!sessionId) return

      try {
        const novelsRes = await fetch('/api/novels', {
          headers: { 'x-session-id': sessionId },
        })
        const novelsData = await novelsRes.json()

        const totalImages = novelsData.novels?.reduce(
          (acc: number, novel: any) => acc + (novel.characters?.length || 0),
          0
        ) || 0

        setStats({
          novels: novelsData.novels?.length || 0,
          images: totalImages,
        })
      } catch (error) {
        console.error('Error fetching stats:', error)
      }
    }

    fetchStats()
  }, [sessionId])

  return (
    <div className="min-h-screen">
      {/* Hero Section with artistic gradient */}
      <section className="relative overflow-hidden bg-gradient-artistic py-20 lg:py-32">
        {/* Decorative elements */}
        <div className="absolute top-20 left-10 w-32 h-32 bg-primary/10 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-20 right-10 w-40 h-40 bg-accent/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/4 w-24 h-24 bg-secondary/20 rounded-full blur-2xl animate-float" style={{ animationDelay: '2s' }} />

        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-serif font-bold mb-6 animate-fade-up">
              <span className="text-gradient">{t('home.title')}</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-8 animate-fade-up delay-100 max-w-2xl mx-auto leading-relaxed">
              {t('home.description')}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-up delay-200">
              <Button
                size="lg"
                onClick={() => router.push('/novels')}
                className="btn-artistic text-lg px-8 py-6 group"
              >
                <Sparkles className="h-5 w-5 mr-2" />
                {t('home.getStarted')}
                <ArrowRight className="h-5 w-5 ml-2 transition-transform group-hover:translate-x-1" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => router.push('/collections')}
                className="text-lg px-8 py-6 border-2 hover:bg-primary/5"
              >
                <Image className="h-5 w-5 mr-2" />
                {t('nav.collections')}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-serif font-bold mb-4">
              {t('home.howItWorks')}
            </h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              {t('home.howItWorksDesc')}
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className="card-artistic hover-artistic animate-fade-up">
              <CardHeader className="text-center pb-4">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
                  <Book className="h-8 w-8 text-primary" />
                </div>
                <CardTitle className="text-xl font-serif">{t('home.analyzeNovels')}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-center text-base leading-relaxed">
                  {t('home.analyzeNovelsDesc')}
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="card-artistic hover-artistic animate-fade-up delay-100">
              <CardHeader className="text-center pb-4">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-accent/20 to-accent/10 flex items-center justify-center">
                  <Wand2 className="h-8 w-8 text-accent" />
                </div>
                <CardTitle className="text-xl font-serif">{t('home.generateArt')}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-center text-base leading-relaxed">
                  {t('home.generateArtDesc')}
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="card-artistic hover-artistic animate-fade-up delay-200">
              <CardHeader className="text-center pb-4">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-secondary to-secondary/50 flex items-center justify-center">
                  <Feather className="h-8 w-8 text-primary" />
                </div>
                <CardTitle className="text-xl font-serif">{t('home.shareExport')}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-center text-base leading-relaxed">
                  {t('home.shareExportDesc')}
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      {stats.novels > 0 && (
        <section className="py-16 px-4">
          <div className="container mx-auto">
            <Card className="card-artistic max-w-2xl mx-auto">
              <CardContent className="pt-8 pb-8">
                <div className="flex justify-around text-center">
                  <div className="animate-fade-up">
                    <div className="text-5xl font-serif font-bold text-gradient mb-2">{stats.novels}</div>
                    <div className="text-muted-foreground text-lg">{t('home.novels')}</div>
                  </div>
                  <div className="w-px bg-border" />
                  <div className="animate-fade-up delay-100">
                    <div className="text-5xl font-serif font-bold text-gradient mb-2">{stats.images}</div>
                    <div className="text-muted-foreground text-lg">{t('home.illustrations')}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      )}

      {/* Art Styles Preview */}
      <section className="py-20 px-4 bg-gradient-to-b from-transparent via-secondary/30 to-transparent">
        <div className="container mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-serif font-bold mb-4">
              {t('home.artStyles')}
            </h2>
            <p className="text-muted-foreground text-lg">
              {t('home.artStylesDesc')}
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 max-w-4xl mx-auto">
            {['realistic', 'anime', 'fantasy', 'watercolor', 'sketch'].map((style, index) => (
              <div
                key={style}
                className="card-artistic rounded-xl p-4 text-center hover-artistic animate-fade-up cursor-pointer"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="w-12 h-12 mx-auto mb-3 rounded-lg bg-gradient-to-br from-primary/30 to-accent/30 flex items-center justify-center">
                  <Palette className="h-6 w-6 text-primary" />
                </div>
                <span className="font-medium text-sm">{t(`styles.${style}`)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}