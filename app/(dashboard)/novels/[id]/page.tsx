'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { ArrowLeft, Loader2, RefreshCw, Image as ImageIcon, Sparkles, AlertCircle, Palette, BookOpen, ChevronRight, Edit2, Plus, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
import { CharacterEditor } from '@/components/character-editor'
import { ImageGallery } from '@/components/image-gallery'
import type { ImageStyle } from '@/types'
import { useTranslations } from 'next-intl'

interface Image {
  id: string
  url: string
  prompt: string
  style?: string | null
  description?: string | null
  isFavorite: boolean
  createdAt: string
}

interface Character {
  id: string
  name: string
  role: string
  description: string
  physicalAppearance: any
  clothing?: string | null
  accessories?: string | null
  status: string
  imageStyle?: string | null
  images: Image[]
}

interface Novel {
  id: string
  title: string
  author: string | null
  summary: string
  genre: string | null
  themes: string[]
  status: string
  characters: Character[]
}

export default function NovelDetailPage() {
  const router = useRouter()
  const params = useParams()
  const { sessionId } = useSettingsStore()
  const { toast } = useToast()
  const t = useTranslations()

  const [novel, setNovel] = useState<Novel | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [regeneratingIds, setRegeneratingIds] = useState<Set<string>>(new Set())
  const [selectedStyle, setSelectedStyle] = useState<ImageStyle>('realistic')
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null)
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null)
  const [generatingForCharacter, setGeneratingForCharacter] = useState<string | null>(null)
  const [isAddingCharacter, setIsAddingCharacter] = useState(false)

  const styles: { value: ImageStyle; label: string }[] = [
    { value: 'realistic', label: t('styles.realistic') },
    { value: 'anime', label: t('styles.anime') },
    { value: 'fantasy', label: t('styles.fantasy') },
    { value: 'watercolor', label: t('styles.watercolor') },
    { value: 'sketch', label: t('styles.sketch') },
  ]

  useEffect(() => {
    const novelId = params.id
    if (novelId) {
      fetchNovel(novelId as string)
    }
  }, [params.id])

  const fetchNovel = async (id: string) => {
    try {
      const response = await fetch(`/api/novels/${id}`, {
        headers: { 'x-session-id': sessionId || '' },
      })
      const data = await response.json()
      setNovel(data.novel)
    } catch (error) {
      console.error('Error fetching novel:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const getRoleText = (role: string) => {
    switch (role.toLowerCase()) {
      case 'protagonist': return t('characterRoles.protagonist')
      case 'antagonist': return t('characterRoles.antagonist')
      case 'supporting': return t('characterRoles.supporting')
      default: return role
    }
  }

  const handleGenerateFirst = async (characterId: string) => {
    setGeneratingForCharacter(characterId)
    try {
      const response = await fetch('/api/generate/single', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          characterId,
          style: selectedStyle,
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      toast({ title: t('common.success'), description: t('toasts.imageGenerated') })
      fetchNovel(params.id as string)
    } catch (error) {
      toast({
        title: t('common.error'),
        description: error instanceof Error ? error.message : t('toasts.error.failedToGenerate'),
        variant: 'destructive',
      })
    } finally {
      setGeneratingForCharacter(null)
    }
  }

  const handleRegenerateImage = async (characterId: string) => {
    setRegeneratingIds(prev => new Set(prev).add(characterId))

    try {
      const response = await fetch('/api/generate/single', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          characterId,
          style: selectedStyle,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || t('toasts.error.failedToGenerate'))
      }

      toast({
        title: t('common.success'),
        description: t('toasts.imageGenerated'),
      })

      // Refresh novel data
      fetchNovel(params.id as string)
    } catch (error) {
      toast({
        title: t('common.error'),
        description: error instanceof Error ? error.message : t('toasts.error.failedToGenerate'),
        variant: 'destructive',
      })
    } finally {
      setRegeneratingIds(prev => {
        const next = new Set(prev)
        next.delete(characterId)
        return next
      })
    }
  }

  const handleBulkRegenerate = async () => {
    const charactersToGenerate = novel?.characters?.filter(
      (c) => c.status === 'FAILED' || c.images?.length === 0
    ) || []

    if (charactersToGenerate.length === 0) {
      toast({
        title: t('toasts.error.noCharactersToGenerate'),
        description: t('toasts.error.allCharactersHaveImages'),
      })
      return
    }

    // Set all as regenerating
    setRegeneratingIds(new Set(charactersToGenerate.map(c => c.id)))

    try {
      const response = await fetch('/api/generate/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          novelId: params.id,
          characterIds: charactersToGenerate.map(c => c.id),
          style: selectedStyle,
        }),
      })

      const data = await response.json()

      toast({
        title: t('toasts.generationComplete'),
        description: t('toasts.generatedImages', { completed: data.completed, failed: data.failed }),
      })

      // Refresh novel data
      fetchNovel(params.id as string)
    } catch (error) {
      toast({
        title: t('common.error'),
        description: t('toasts.error.failedToGenerate'),
        variant: 'destructive',
      })
    } finally {
      setRegeneratingIds(new Set())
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

  if (!novel) {
    return (
      <div className="text-center py-20 animate-fade-up">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
          <BookOpen className="h-8 w-8 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-serif font-medium mb-4">{t('novels.novelNotFound')}</h2>
        <Button onClick={() => router.push('/novels')} className="btn-artistic">
          {t('novels.backToNovels')}
        </Button>
      </div>
    )
  }

  const themes = novel.themes || []
  const charactersWithoutImages = novel.characters?.filter(
    (c) => c.status === 'FAILED' || c.images?.length === 0
  ) || []

  return (
    <div className="max-w-5xl mx-auto">
      {/* Back Button */}
      <Button
        variant="ghost"
        className="mb-6 hover:bg-primary/10 group"
        onClick={() => router.push('/novels')}
      >
        <ArrowLeft className="h-4 w-4 mr-2 transition-transform group-hover:-translate-x-1" />
        {t('novels.backToNovels')}
      </Button>

      {/* Novel Header Card */}
      <Card className="mb-10 card-artistic animate-fade-up">
        <CardHeader className="pb-4">
          <div>
            <CardTitle className="text-3xl font-serif text-gradient mb-2">
              {novel.title}
            </CardTitle>
            {novel.author && (
              <CardDescription className="text-base">
                by <span className="text-primary font-medium">{novel.author}</span>
              </CardDescription>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h4 className="font-serif font-medium mb-2 flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              {t('novelDetail.summary')}
            </h4>
            <p className="text-muted-foreground leading-relaxed">{novel.summary}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {novel.genre && (
              <div>
                <h4 className="font-serif font-medium mb-2">{t('novelDetail.genre')}</h4>
                <p className="text-muted-foreground">{novel.genre}</p>
              </div>
            )}

            {themes.length > 0 && (
              <div>
                <h4 className="font-serif font-medium mb-3">{t('novelDetail.themes')}</h4>
                <div className="flex flex-wrap gap-2">
                  {themes.map((theme: string) => (
                    <span
                      key={theme}
                      className="bg-secondary/80 text-secondary-foreground px-3 py-1 rounded-full text-sm"
                    >
                      {theme}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Characters Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl font-serif font-bold mb-1">
            {t('novelDetail.characters')}
          </h2>
          <p className="text-muted-foreground">
            {novel.characters?.length || 0} {t('novelDetail.charactersExtracted')}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* Add Character Button */}
          <Button
            onClick={() => setIsAddingCharacter(true)}
            variant="outline"
            className="gap-2"
          >
            <UserPlus className="h-4 w-4" />
            {t('novelDetail.addCharacter')}
          </Button>

          {/* Style selector */}
          <Select value={selectedStyle} onValueChange={(v) => setSelectedStyle(v as ImageStyle)}>
            <SelectTrigger className="w-36 border-2">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {styles.map((style) => (
                <SelectItem key={style.value} value={style.value}>
                  {style.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {charactersWithoutImages.length > 0 && (
            <Button onClick={handleBulkRegenerate} variant="outline" className="gap-2">
              <RefreshCw className="h-4 w-4" />
              {t('novelDetail.generateMissing', { count: charactersWithoutImages.length })}
            </Button>
          )}
        </div>
      </div>

      {/* Character Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {novel.characters?.map((character: Character, index: number) => {
          const isRegenerating = regeneratingIds.has(character.id)
          const isGenerating = generatingForCharacter === character.id
          const hasImages = character.images?.length > 0
          const hasFailed = character.status === 'FAILED'

          return (
            <Card
              key={character.id}
              className={`card-artistic hover-artistic animate-fade-up ${hasFailed && !hasImages ? 'border-destructive/50' : ''}`}
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="font-serif text-lg">{character.name}</CardTitle>
                    <CardDescription className="capitalize">{getRoleText(character.role)}</CardDescription>
                  </div>
                  {hasFailed && !hasImages && (
                    <div className="w-8 h-8 rounded-full bg-destructive/10 flex items-center justify-center">
                      <AlertCircle className="h-4 w-4 text-destructive" />
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-3 mb-4 leading-relaxed">
                  {character.description}
                </p>

                {hasImages && (
                  <div className="mb-4 rounded-lg overflow-hidden frame-illustration cursor-pointer"
                       onClick={() => setSelectedCharacter(character)}>
                    <img
                      src={character.images[0].url}
                      alt={character.name}
                      className="w-full h-44 object-cover"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between">
                  {hasImages ? (
                    <div className="flex items-center gap-2 text-sm text-primary cursor-pointer"
                         onClick={() => setSelectedCharacter(character)}>
                      <Palette className="h-4 w-4" />
                      {t('novelDetail.illustrations', { count: character.images.length })}
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      {hasFailed ? t('novelDetail.generationFailed') : t('novelDetail.noImages')}
                    </span>
                  )}

                  <div className="flex items-center gap-2">
                    {/* Edit button for all characters */}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingCharacter(character)}
                      className="gap-1"
                    >
                      <Edit2 className="h-3 w-3" />
                    </Button>

                    {/* Generate or Add more button */}
                    {!hasImages ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleGenerateFirst(character.id)}
                        disabled={isGenerating}
                        className="gap-1"
                      >
                        {isGenerating ? (
                          <><Loader2 className="h-3 w-3 animate-spin" /> {t('novelDetail.generating')}</>
                        ) : (
                          <><Sparkles className="h-3 w-3" /> {t('novelDetail.generate')}</>
                        )}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedCharacter(character)}
                        className="gap-1"
                      >
                        <Plus className="h-3 w-3" />
                        {t('novelDetail.more')}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Character Editor Dialog */}
      <CharacterEditor
        character={editingCharacter}
        open={!!editingCharacter}
        onClose={() => setEditingCharacter(null)}
        onSave={() => fetchNovel(params.id as string)}
        sessionId={sessionId || ''}
      />

      {/* Add Character Dialog */}
      <CharacterEditor
        character={null}
        open={isAddingCharacter}
        onClose={() => setIsAddingCharacter(false)}
        onSave={() => {
          fetchNovel(params.id as string)
          setIsAddingCharacter(false)
        }}
        sessionId={sessionId || ''}
        novelId={novel?.id}
      />

      {/* Image Gallery Dialog */}
      <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
           style={{ display: selectedCharacter ? 'block' : 'none' }}
           onClick={() => setSelectedCharacter(null)}>
        <div className="fixed inset-4 md:inset-10 bg-background rounded-lg shadow-xl overflow-hidden flex flex-col"
             onClick={(e) => e.stopPropagation()}>
          <div className="p-4 border-b flex items-center justify-between">
            <div>
              <h3 className="text-xl font-serif font-bold">{selectedCharacter?.name}</h3>
              <p className="text-sm text-muted-foreground">{getRoleText(selectedCharacter?.role || '')}</p>
            </div>
            <div className="flex items-center gap-2">
              <Select value={selectedStyle} onValueChange={(v) => setSelectedStyle(v as ImageStyle)}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {styles.map((style) => (
                    <SelectItem key={style.value} value={style.value}>
                      {style.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                onClick={async () => {
                  if (!selectedCharacter) return
                  setGeneratingForCharacter(selectedCharacter.id)
                  try {
                    const response = await fetch('/api/generate/more', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        sessionId,
                        characterId: selectedCharacter.id,
                        style: selectedStyle,
                      }),
                    })
                    const data = await response.json()
                    if (!response.ok) throw new Error(data.error)
                    toast({ title: t('common.success'), description: t('toasts.imageGenerated') })
                    fetchNovel(params.id as string)
                    // Refresh selected character
                    const charResponse = await fetch(`/api/characters/${selectedCharacter.id}`)
                    const charData = await charResponse.json()
                    setSelectedCharacter(charData)
                  } catch (error) {
                    toast({
                      title: t('common.error'),
                      description: error instanceof Error ? error.message : t('toasts.error.failedToGenerate'),
                      variant: 'destructive',
                    })
                  } finally {
                    setGeneratingForCharacter(null)
                  }
                }}
                disabled={generatingForCharacter === selectedCharacter?.id}
                className="gap-2"
              >
                {generatingForCharacter === selectedCharacter?.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {t('novelDetail.generateMore')}
              </Button>
              <Button variant="ghost" onClick={() => setSelectedCharacter(null)}>
                {t('common.close')}
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-auto p-4">
            {selectedCharacter && (
              <ImageGallery
                images={selectedCharacter.images}
                onUpdate={() => {
                  fetchNovel(params.id as string)
                  // Refresh selected character
                  fetch(`/api/characters/${selectedCharacter.id}`)
                    .then(res => res.json())
                    .then(data => setSelectedCharacter(data))
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}