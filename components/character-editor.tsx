'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import { Loader2, RefreshCw, Sparkles, UserPlus } from 'lucide-react'
import type { ImageStyle } from '@/types'
import { useTranslations } from 'next-intl'

interface PhysicalAppearance {
  age?: string
  gender?: string
  hairColor?: string
  eyeColor?: string
  build?: string
  height?: string
  facialFeatures?: string[]
  distinctiveMarks?: string[]
}

interface Character {
  id: string
  name: string
  role: string
  description: string
  physicalAppearance: PhysicalAppearance
  clothing?: string | null
  accessories?: string | null
  imageStyle?: string | null
  status: string
  images: Array<{ id: string; url: string; description?: string | null }>
}

interface CharacterEditorProps {
  character: Character | null // null 表示新增模式
  open: boolean
  onClose: () => void
  onSave: () => void
  sessionId: string
  novelId?: string // 用于新增角色
}

export function CharacterEditor({
  character,
  open,
  onClose,
  onSave,
  sessionId,
  novelId,
}: CharacterEditorProps) {
  const { toast } = useToast()
  const t = useTranslations()

  const isEditMode = !!character

  const [isLoading, setIsLoading] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [resetConsistency, setResetConsistency] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    role: 'supporting',
    description: '',
    physicalAppearance: {
      age: '',
      gender: '',
      hairColor: '',
      eyeColor: '',
      build: '',
      height: '',
    },
    clothing: '',
    accessories: '',
    imageStyle: 'realistic' as ImageStyle,
  })

  useEffect(() => {
    if (character) {
      setFormData({
        name: character.name,
        role: character.role,
        description: character.description,
        physicalAppearance: {
          age: character.physicalAppearance?.age || '',
          gender: character.physicalAppearance?.gender || '',
          hairColor: character.physicalAppearance?.hairColor || '',
          eyeColor: character.physicalAppearance?.eyeColor || '',
          build: character.physicalAppearance?.build || '',
          height: character.physicalAppearance?.height || '',
        },
        clothing: character.clothing || '',
        accessories: character.accessories || '',
        imageStyle: (character.imageStyle as ImageStyle) || 'realistic',
      })
    } else {
      // 重置为默认值（新增模式）
      setFormData({
        name: '',
        role: 'supporting',
        description: '',
        physicalAppearance: {
          age: '',
          gender: '',
          hairColor: '',
          eyeColor: '',
          build: '',
          height: '',
        },
        clothing: '',
        accessories: '',
        imageStyle: 'realistic',
      })
    }
    setResetConsistency(false)
  }, [character, open])

  const roles = [
    { value: 'protagonist', label: t('characterRoles.protagonist') },
    { value: 'antagonist', label: t('characterRoles.antagonist') },
    { value: 'supporting', label: t('characterRoles.supporting') },
  ]

  const styles: { value: ImageStyle; label: string }[] = [
    { value: 'realistic', label: t('styles.realistic') },
    { value: 'anime', label: t('styles.anime') },
    { value: 'fantasy', label: t('styles.fantasy') },
    { value: 'watercolor', label: t('styles.watercolor') },
    { value: 'sketch', label: t('styles.sketch') },
  ]

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast({
        title: t('common.error'),
        description: t('characterEditor.nameRequired'),
        variant: 'destructive',
      })
      return
    }

    setIsLoading(true)
    try {
      if (isEditMode && character) {
        // 编辑模式 - 更新现有角色
        const response = await fetch(`/api/characters/${character.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formData,
            resetConsistency,
          }),
        })

        if (!response.ok) throw new Error('Failed to save')
      } else {
        // 新增模式 - 创建新角色
        if (!novelId) {
          throw new Error('Novel ID is required')
        }

        const response = await fetch(`/api/novels/${novelId}/characters`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formData,
            status: 'APPROVED', // 新增的角色直接设为已批准
          }),
        })

        if (!response.ok) throw new Error('Failed to create character')
      }

      toast({
        title: t('common.success'),
        description: isEditMode ? t('toasts.characterSaved') : t('toasts.characterCreated'),
      })

      onSave()
      onClose()
    } catch (error) {
      toast({
        title: t('common.error'),
        description: t('toasts.error.failedToSave'),
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleGenerateMore = async () => {
    if (!character) return

    setIsGenerating(true)
    try {
      const response = await fetch('/api/generate/more', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          characterId: character.id,
          style: formData.imageStyle,
        }),
      })

      const data = await response.json()

      if (!response.ok) throw new Error(data.error)

      toast({
        title: t('common.success'),
        description: t('toasts.imageGenerated'),
      })

      onSave()
      onClose()
    } catch (error) {
      toast({
        title: t('common.error'),
        description: error instanceof Error ? error.message : t('toasts.error.failedToGenerate'),
        variant: 'destructive',
      })
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditMode ? t('characterEditor.title') : t('characterEditor.addTitle')}
          </DialogTitle>
          <DialogDescription>
            {isEditMode ? t('characterEditor.description') : t('characterEditor.addDescription')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Basic Info */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
              {t('characterEditor.basicInfo')}
            </h4>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">{t('characterEditor.name')}</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">{t('characterEditor.role')}</Label>
                <Select
                  value={formData.role}
                  onValueChange={(v) => setFormData({ ...formData, role: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.value} value={role.value}>
                        {role.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">{t('characterEditor.description')}</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={3}
              />
            </div>
          </div>

          {/* Physical Appearance */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
              {t('characterEditor.physicalAppearance')}
            </h4>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="age">{t('characterEditor.age')}</Label>
                <Input
                  id="age"
                  value={formData.physicalAppearance.age}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      physicalAppearance: {
                        ...formData.physicalAppearance,
                        age: e.target.value,
                      },
                    })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="gender">{t('characterEditor.gender')}</Label>
                <Input
                  id="gender"
                  value={formData.physicalAppearance.gender}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      physicalAppearance: {
                        ...formData.physicalAppearance,
                        gender: e.target.value,
                      },
                    })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="hairColor">{t('characterEditor.hairColor')}</Label>
                <Input
                  id="hairColor"
                  value={formData.physicalAppearance.hairColor}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      physicalAppearance: {
                        ...formData.physicalAppearance,
                        hairColor: e.target.value,
                      },
                    })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="eyeColor">{t('characterEditor.eyeColor')}</Label>
                <Input
                  id="eyeColor"
                  value={formData.physicalAppearance.eyeColor}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      physicalAppearance: {
                        ...formData.physicalAppearance,
                        eyeColor: e.target.value,
                      },
                    })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="build">{t('characterEditor.build')}</Label>
                <Input
                  id="build"
                  value={formData.physicalAppearance.build}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      physicalAppearance: {
                        ...formData.physicalAppearance,
                        build: e.target.value,
                      },
                    })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="height">{t('characterEditor.height')}</Label>
                <Input
                  id="height"
                  value={formData.physicalAppearance.height}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      physicalAppearance: {
                        ...formData.physicalAppearance,
                        height: e.target.value,
                      },
                    })
                  }
                />
              </div>
            </div>
          </div>

          {/* Clothing & Accessories */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
              {t('characterEditor.clothingAndAccessories')}
            </h4>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="clothing">{t('characterEditor.clothing')}</Label>
                <Input
                  id="clothing"
                  value={formData.clothing}
                  onChange={(e) =>
                    setFormData({ ...formData, clothing: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="accessories">{t('characterEditor.accessories')}</Label>
                <Input
                  id="accessories"
                  value={formData.accessories}
                  onChange={(e) =>
                    setFormData({ ...formData, accessories: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          {/* Generation Settings */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
              {t('characterEditor.generationSettings')}
            </h4>

            <div className="flex items-center gap-4">
              <div className="space-y-2 flex-1">
                <Label htmlFor="style">{t('characterEditor.imageStyle')}</Label>
                <Select
                  value={formData.imageStyle}
                  onValueChange={(v) =>
                    setFormData({ ...formData, imageStyle: v as ImageStyle })
                  }
                >
                  <SelectTrigger>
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
            </div>

            {character && character.images?.length > 0 && (
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="resetConsistency"
                  checked={resetConsistency}
                  onChange={(e) => setResetConsistency(e.target.checked)}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="resetConsistency" className="text-sm font-normal">
                  {t('characterEditor.resetConsistency')}
                </Label>
              </div>
            )}
          </div>

          {/* Existing Images */}
          {character && character.images?.length > 0 && (
            <div className="space-y-4">
              <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                {t('characterEditor.existingImages', { count: character.images.length })}
              </h4>
              <div className="grid grid-cols-3 gap-3">
                {character.images.map((img) => (
                  <div
                    key={img.id}
                    className="aspect-square rounded-lg overflow-hidden bg-muted"
                  >
                    <img
                      src={img.url}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          {isEditMode && character && character.images?.length > 0 && (
            <Button
              variant="secondary"
              onClick={handleGenerateMore}
              disabled={isGenerating}
            >
              {isGenerating ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Sparkles className="h-4 w-4 mr-2" />
              )}
              {t('characterEditor.generateMore')}
            </Button>
          )}
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : isEditMode ? (
              <RefreshCw className="h-4 w-4 mr-2" />
            ) : (
              <UserPlus className="h-4 w-4 mr-2" />
            )}
            {isEditMode ? t('common.save') : t('characterEditor.addCharacter')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}