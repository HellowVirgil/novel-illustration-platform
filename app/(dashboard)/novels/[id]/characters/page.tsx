'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { ArrowLeft, Loader2, Sparkles, Trash2, Edit2, Check } from 'lucide-react'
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
import type { ImageStyle } from '@/types'
import { useTranslations } from 'next-intl'

interface Character {
  id: string
  name: string
  role: string
  description: string
  physicalAppearance: any
  clothing: string | null
  accessories: string | null
  status: string
  imageStyle: string | null
  images: any[]
}

export default function CharactersPage() {
  const router = useRouter()
  const params = useParams()
  const { toast } = useToast()
  const { sessionId } = useSettingsStore()
  const t = useTranslations()

  const [characters, setCharacters] = useState<Character[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)
  const [selectedStyle, setSelectedStyle] = useState<ImageStyle>('realistic')

  const styles: { value: ImageStyle; label: string }[] = [
    { value: 'realistic', label: t('styles.realistic') },
    { value: 'anime', label: t('styles.anime') },
    { value: 'fantasy', label: t('styles.fantasy') },
    { value: 'watercolor', label: t('styles.watercolor') },
    { value: 'sketch', label: t('styles.sketch') },
  ]

  useEffect(() => {
    fetchCharacters()
  }, [params.id])

  const fetchCharacters = async () => {
    try {
      const response = await fetch(`/api/novels/${params.id}/characters`, {
        headers: { 'x-session-id': sessionId || '' },
      })
      const data = await response.json()
      setCharacters(data.characters || [])
    } catch (error) {
      console.error('Error fetching characters:', error)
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

  const handleRemoveCharacter = async (characterId: string) => {
    try {
      await fetch(`/api/characters/${characterId}`, {
        method: 'DELETE',
      })
      setCharacters(characters.filter((c) => c.id !== characterId))
      toast({
        title: t('common.success'),
        description: t('common.delete'),
      })
    } catch (error) {
      toast({
        title: t('common.error'),
        description: t('common.delete'),
        variant: 'destructive',
      })
    }
  }

  const handleApproveCharacter = async (characterId: string) => {
    try {
      await fetch(`/api/characters/${characterId}/approve`, {
        method: 'POST',
      })
      setCharacters(
        characters.map((c) =>
          c.id === characterId ? { ...c, status: 'APPROVED' } : c
        )
      )
    } catch (error) {
      toast({
        title: t('common.error'),
        description: t('common.confirm'),
        variant: 'destructive',
      })
    }
  }

  const handleGenerate = async () => {
    const approvedCharacters = characters.filter(
      (c) => c.status === 'APPROVED'
    )

    if (approvedCharacters.length === 0) {
      toast({
        title: t('toasts.error.noCharactersToGenerate'),
        description: t('toasts.error.pleaseApproveFirst'),
        variant: 'destructive',
      })
      return
    }

    setIsGenerating(true)

    try {
      const response = await fetch('/api/generate/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          novelId: params.id,
          characterIds: approvedCharacters.map((c) => c.id),
          style: selectedStyle,
        }),
      })

      const data = await response.json()

      toast({
        title: t('toasts.generationComplete'),
        description: t('toasts.generatedImages', { completed: data.completed, failed: data.failed }),
      })

      router.push(`/novels/${params.id}`)
    } catch (error) {
      toast({
        title: t('common.error'),
        description: t('toasts.error.failedToGenerate'),
        variant: 'destructive',
      })
    } finally {
      setIsGenerating(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  const approvedCount = characters.filter((c) => c.status === 'APPROVED').length

  return (
    <div className="max-w-6xl mx-auto">
      <Button
        variant="ghost"
        className="mb-6"
        onClick={() => router.push(`/novels/${params.id}`)}
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        {t('characters.backToNovel')}
      </Button>

      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">{t('characters.title')}</h1>
          <p className="text-muted-foreground mt-1">
            {t('characters.description')}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">{t('characters.style')}</span>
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
          </div>
          <Button
            onClick={handleGenerate}
            disabled={isGenerating || approvedCount === 0}
            className="gap-2"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t('characters.generating')}
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                {t('characters.generate', { count: approvedCount })}
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {characters.map((character) => {
          const isApproved = character.status === 'APPROVED'
          const hasImages = character.images?.length > 0

          return (
            <Card
              key={character.id}
              className={isApproved ? 'border-primary' : ''}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{character.name}</CardTitle>
                    <CardDescription className="capitalize">
                      {getRoleText(character.role)}
                    </CardDescription>
                  </div>
                  <div className="flex gap-1">
                    {!hasImages && (
                      <>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleApproveCharacter(character.id)}
                          className={isApproved ? 'text-primary' : ''}
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleRemoveCharacter(character.id)}
                          className="text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {character.description}
                </p>

                {character.physicalAppearance && (
                  <div className="text-xs space-y-1">
                    {character.physicalAppearance.age && (
                      <div>
                        <span className="font-medium">Age:</span>{' '}
                        {character.physicalAppearance.age}
                      </div>
                    )}
                    {character.physicalAppearance.hairColor && (
                      <div>
                        <span className="font-medium">Hair:</span>{' '}
                        {character.physicalAppearance.hairColor}
                      </div>
                    )}
                    {character.physicalAppearance.eyeColor && (
                      <div>
                        <span className="font-medium">Eyes:</span>{' '}
                        {character.physicalAppearance.eyeColor}
                      </div>
                    )}
                  </div>
                )}

                {hasImages && (
                  <div className="pt-2 border-t">
                    <img
                      src={character.images[0].url}
                      alt={character.name}
                      className="w-full h-48 object-cover rounded-md"
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {characters.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">{t('characters.noCharacters')}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}