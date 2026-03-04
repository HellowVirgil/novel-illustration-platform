'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Book, Loader2, Palette, BookOpen, Sparkles, ArrowRight, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/components/ui/use-toast'
import { useSettingsStore } from '@/stores/settings-store'
import { useTranslations } from 'next-intl'

interface Novel {
  id: string
  title: string
  author: string | null
  status: string
  characters: any[]
  createdAt: string
}

export default function NovelsPage() {
  const router = useRouter()
  const { toast } = useToast()
  const t = useTranslations()
  const { sessionId, initSession } = useSettingsStore()

  const [novels, setNovels] = useState<Novel[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCreating, setIsCreating] = useState(false)
  const [isSearching, setIsSearching] = useState(false)

  // Form state
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [content, setContent] = useState('')
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    initSession()
  }, [initSession])

  useEffect(() => {
    if (sessionId) {
      fetchNovels()
    }
  }, [sessionId])

  const fetchNovels = async () => {
    if (!sessionId) return

    try {
      const response = await fetch('/api/novels', {
        headers: { 'x-session-id': sessionId },
      })
      const data = await response.json()
      setNovels(data.novels || [])
    } catch (error) {
      console.error('Error fetching novels:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // 通过书名搜索小说内容
  const handleSearchNovel = async () => {
    if (!title.trim()) {
      toast({
        title: t('common.error'),
        description: t('novels.searchTitleRequired'),
        variant: 'destructive',
      })
      return
    }

    setIsSearching(true)
    try {
      const response = await fetch('/api/novels/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session-id': sessionId || '',
        },
        body: JSON.stringify({
          title: title.trim(),
          author: author.trim() || undefined,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || t('toasts.error.failedToSearch'))
      }

      if (data.content) {
        setContent(data.content)
        if (data.author && !author) {
          setAuthor(data.author)
        }
        toast({
          title: t('common.success'),
          description: t('novels.searchSuccess'),
        })
      } else {
        toast({
          title: t('novels.searchNoResult'),
          description: t('novels.searchNoResultDesc'),
        })
      }
    } catch (error) {
      toast({
        title: t('common.error'),
        description: error instanceof Error ? error.message : t('toasts.error.failedToSearch'),
        variant: 'destructive',
      })
    } finally {
      setIsSearching(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!title.trim() || !content.trim()) {
      toast({
        title: t('common.error'),
        description: t('toasts.error.titleAndContent'),
        variant: 'destructive',
      })
      return
    }

    setIsCreating(true)

    try {
      // Create novel first
      const createRes = await fetch('/api/novels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          title: title.trim(),
          author: author.trim() || undefined,
        }),
      })

      if (!createRes.ok) throw new Error(t('toasts.error.failedToCreate'))

      const { novel } = await createRes.json()

      // Analyze novel
      toast({
        title: t('toasts.analyzingNovel'),
        description: t('toasts.mayTakeTime'),
      })

      const analyzeRes = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          novelId: novel.id,
          title: title.trim(),
          author: author.trim() || undefined,
          content: content.trim(),
        }),
      })

      if (!analyzeRes.ok) {
        const data = await analyzeRes.json()
        throw new Error(data.error || t('toasts.error.failedToAnalyze'))
      }

      toast({
        title: t('common.success'),
        description: t('toasts.charactersExtracted'),
      })

      // Navigate to characters page
      router.push(`/novels/${novel.id}/characters`)
    } catch (error) {
      toast({
        title: t('common.error'),
        description: error instanceof Error ? error.message : t('toasts.error.failedToCreate'),
        variant: 'destructive',
      })
    } finally {
      setIsCreating(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="relative">
          <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse" />
          <Loader2 className="h-10 w-10 animate-spin text-primary relative" />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-4xl font-serif font-bold text-gradient mb-2">
            {t('novels.title')}
          </h1>
          <p className="text-muted-foreground">
            {novels.length} {novels.length === 1 ? 'novel' : 'novels'} in your collection
          </p>
        </div>
        <Button
          onClick={() => setShowForm(!showForm)}
          className="btn-artistic gap-2"
        >
          <Plus className="h-4 w-4" />
          {t('novels.newNovel')}
        </Button>
      </div>

      {/* Add Novel Form */}
      {showForm && (
        <Card className="mb-10 card-artistic animate-fade-up">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                <BookOpen className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="font-serif">{t('novels.newNovel')}</CardTitle>
                <CardDescription>{t('novels.novelContentHint')}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-5">
              <div className="grid md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label htmlFor="title" className="font-serif">{t('novels.novelTitle')} *</Label>
                  <div className="flex gap-2">
                    <Input
                      id="title"
                      placeholder={t('novels.novelTitlePlaceholder')}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      disabled={isCreating || isSearching}
                      className="transition-all focus:ring-2 focus:ring-primary/20 flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSearchNovel}
                      disabled={isCreating || isSearching || !title.trim()}
                      title={t('novels.searchNovel')}
                    >
                      {isSearching ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t('novels.searchHint')}
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="author" className="font-serif">{t('novels.author')}</Label>
                  <Input
                    id="author"
                    placeholder={t('novels.authorPlaceholder')}
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    disabled={isCreating || isSearching}
                    className="transition-all focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="content" className="font-serif">{t('novels.novelContent')} *</Label>
                  {content && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setContent('')}
                      className="h-7 text-xs text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3 w-3 mr-1" />
                      {t('common.clear')}
                    </Button>
                  )}
                </div>
                <Textarea
                  id="content"
                  placeholder={t('novels.novelContentPlaceholder')}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  disabled={isCreating || isSearching}
                  rows={8}
                  className="transition-all focus:ring-2 focus:ring-primary/20 resize-none"
                />
                <p className="text-xs text-muted-foreground">
                  {t('novels.novelContentHint')}
                </p>
              </div>

              <div className="flex gap-3">
                <Button
                  type="submit"
                  disabled={isCreating || isSearching}
                  className="btn-artistic group"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      {t('novels.analyzing')}
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      {t('novels.analyzeNovel')}
                      <ArrowRight className="h-4 w-4 ml-2 transition-transform group-hover:translate-x-1" />
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowForm(false)
                    setTitle('')
                    setAuthor('')
                    setContent('')
                  }}
                  disabled={isCreating}
                >
                  {t('common.cancel')}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Novel List */}
      {novels.length === 0 && !showForm ? (
        <Card className="card-artistic animate-fade-up">
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-secondary to-primary/10 flex items-center justify-center">
              <Book className="h-10 w-10 text-primary" />
            </div>
            <h3 className="text-xl font-serif font-medium mb-2">{t('novels.noNovels')}</h3>
            <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
              {t('novels.getStarted')}
            </p>
            <Button onClick={() => setShowForm(true)} className="btn-artistic gap-2">
              <Plus className="h-4 w-4" />
              {t('novels.addNovel')}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {novels.map((novel, index) => (
            <Card
              key={novel.id}
              className="card-artistic hover-artistic cursor-pointer animate-fade-up group"
              style={{ animationDelay: `${index * 100}ms` }}
              onClick={() => router.push(`/novels/${novel.id}`)}
            >
              <CardHeader className="pb-3">
                <div className="flex-1 min-w-0">
                  <CardTitle className="font-serif text-xl group-hover:text-gradient transition-all truncate">
                    {novel.title}
                  </CardTitle>
                  {novel.author && (
                    <CardDescription className="flex items-center gap-1 mt-1">
                      <span>by</span>
                      <span className="font-medium text-foreground/80">{novel.author}</span>
                    </CardDescription>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <Palette className="h-4 w-4" />
                    {t('novels.characters', { count: novel.characters?.length || 0 })}
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}