'use client'

import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useToast } from '@/components/ui/use-toast'
import {
  Heart,
  MoreVertical,
  Pencil,
  Trash2,
  Download,
  Expand,
  Check,
  X,
} from 'lucide-react'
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

interface ImageGalleryProps {
  images: Image[]
  onUpdate?: () => void
  editable?: boolean
}

export function ImageGallery({ images, onUpdate, editable = true }: ImageGalleryProps) {
  const { toast } = useToast()
  const t = useTranslations()

  const [selectedImage, setSelectedImage] = useState<Image | null>(null)
  const [editingDescription, setEditingDescription] = useState<string | null>(null)
  const [descriptionValue, setDescriptionValue] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const handleToggleFavorite = async (imageId: string, currentFavorite: boolean) => {
    try {
      const response = await fetch(`/api/images/${imageId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFavorite: !currentFavorite }),
      })

      if (!response.ok) throw new Error('Failed to update')

      toast({
        title: t('common.success'),
        description: currentFavorite
          ? t('toasts.removedFromFavorites')
          : t('toasts.addedToFavorites'),
      })

      onUpdate?.()
    } catch (error) {
      toast({
        title: t('common.error'),
        description: t('toasts.error.failedToUpdate'),
        variant: 'destructive',
      })
    }
  }

  const handleSaveDescription = async (imageId: string) => {
    try {
      const response = await fetch(`/api/images/${imageId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: descriptionValue }),
      })

      if (!response.ok) throw new Error('Failed to update')

      toast({
        title: t('common.success'),
        description: t('toasts.descriptionSaved'),
      })

      setEditingDescription(null)
      onUpdate?.()
    } catch (error) {
      toast({
        title: t('common.error'),
        description: t('toasts.error.failedToUpdate'),
        variant: 'destructive',
      })
    }
  }

  const handleDelete = async (imageId: string) => {
    try {
      const response = await fetch(`/api/images/${imageId}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete')

      toast({
        title: t('common.success'),
        description: t('toasts.imageDeleted'),
      })

      setDeletingId(null)
      setSelectedImage(null)
      onUpdate?.()
    } catch (error) {
      toast({
        title: t('common.error'),
        description: t('toasts.error.failedToDelete'),
        variant: 'destructive',
      })
    }
  }

  const handleDownload = async (image: Image) => {
    try {
      // For base64 images, download directly
      if (image.url.startsWith('data:')) {
        const link = document.createElement('a')
        link.href = image.url
        link.download = `character-${image.id}.png`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
      } else {
        // For URL images, open in new tab
        window.open(image.url, '_blank')
      }
    } catch (error) {
      toast({
        title: t('common.error'),
        description: t('toasts.error.failedToDownload'),
        variant: 'destructive',
      })
    }
  }

  const startEditingDescription = (image: Image) => {
    setEditingDescription(image.id)
    setDescriptionValue(image.description || '')
  }

  if (images.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
          <Expand className="h-8 w-8 text-muted-foreground" />
        </div>
        <p className="text-muted-foreground">{t('imageGallery.noImages')}</p>
      </div>
    )
  }

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {images.map((image) => (
          <Card
            key={image.id}
            className="group overflow-hidden hover:shadow-lg transition-all duration-300 cursor-pointer"
          >
            <CardContent className="p-0 relative">
              <div
                className="aspect-square relative"
                onClick={() => setSelectedImage(image)}
              >
                <img
                  src={image.url}
                  alt=""
                  className="w-full h-full object-cover"
                />

                {/* Overlay on hover */}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <Button
                    size="icon"
                    variant="secondary"
                    className="h-8 w-8"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleToggleFavorite(image.id, image.isFavorite)
                    }}
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        image.isFavorite ? 'fill-red-500 text-red-500' : ''
                      }`}
                    />
                  </Button>

                  {editable && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          size="icon"
                          variant="secondary"
                          className="h-8 w-8"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation()
                            startEditingDescription(image)
                          }}
                        >
                          <Pencil className="h-4 w-4 mr-2" />
                          {t('imageGallery.editDescription')}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDownload(image)
                          }}
                        >
                          <Download className="h-4 w-4 mr-2" />
                          {t('imageGallery.download')}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={(e) => {
                            e.stopPropagation()
                            setDeletingId(image.id)
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          {t('common.delete')}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>

                {/* Favorite indicator */}
                {image.isFavorite && (
                  <div className="absolute top-2 right-2 bg-red-500 rounded-full p-1">
                    <Heart className="h-3 w-3 text-white fill-white" />
                  </div>
                )}
              </div>

              {/* Description preview */}
              {image.description && (
                <div className="p-2 text-xs text-muted-foreground truncate">
                  {image.description}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Image Preview Dialog */}
      <Dialog
        open={!!selectedImage && !deletingId}
        onOpenChange={(open) => !open && setSelectedImage(null)}
      >
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{t('imageGallery.imagePreview')}</DialogTitle>
          </DialogHeader>

          {selectedImage && (
            <div className="space-y-4">
              <div className="relative aspect-square max-h-[60vh] overflow-hidden rounded-lg bg-muted">
                <img
                  src={selectedImage.url}
                  alt=""
                  className="w-full h-full object-contain"
                />
              </div>

              {editingDescription === selectedImage.id ? (
                <div className="space-y-2">
                  <Textarea
                    value={descriptionValue}
                    onChange={(e) => setDescriptionValue(e.target.value)}
                    placeholder={t('imageGallery.descriptionPlaceholder')}
                    rows={2}
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleSaveDescription(selectedImage.id)}
                    >
                      <Check className="h-4 w-4 mr-1" />
                      {t('common.save')}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingDescription(null)}
                    >
                      <X className="h-4 w-4 mr-1" />
                      {t('common.cancel')}
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  {selectedImage.description && (
                    <p className="text-sm text-muted-foreground mb-2">
                      {selectedImage.description}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    <span className="font-medium">{t('imageGallery.style')}:</span>{' '}
                    {selectedImage.style || '-'}
                  </p>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => selectedImage && handleDownload(selectedImage)}
            >
              <Download className="h-4 w-4 mr-2" />
              {t('imageGallery.download')}
            </Button>
            <Button
              variant="outline"
              onClick={() => handleToggleFavorite(selectedImage?.id || '', selectedImage?.isFavorite || false)}
            >
              <Heart
                className={`h-4 w-4 mr-2 ${
                  selectedImage?.isFavorite ? 'fill-red-500 text-red-500' : ''
                }`}
              />
              {selectedImage?.isFavorite
                ? t('imageGallery.removeFromFavorites')
                : t('imageGallery.addToFavorites')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deletingId} onOpenChange={(open) => !open && setDeletingId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('imageGallery.deleteTitle')}</DialogTitle>
            <DialogDescription>
              {t('imageGallery.deleteDescription')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingId(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={() => deletingId && handleDelete(deletingId)}
            >
              {t('common.delete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}