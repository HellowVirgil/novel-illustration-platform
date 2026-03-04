'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { Image as ImageIcon, Loader2, Eye } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'

interface SharedCollection {
  title: string
  description: string | null
  images: Array<{
    url: string
    thumbnailUrl: string | null
    caption: string | null
    characterName: string
  }>
  viewCount: number
}

export default function SharePage() {
  const params = useParams()
  const [collection, setCollection] = useState<SharedCollection | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedImage, setSelectedImage] = useState<string | null>(null)

  useEffect(() => {
    fetchCollection()
  }, [params.token])

  const fetchCollection = async () => {
    try {
      const response = await fetch(`/api/share/${params.token}`)
      if (!response.ok) {
        throw new Error('Collection not found')
      }
      const data = await response.json()
      setCollection(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load collection')
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-indigo-100">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (error || !collection) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-indigo-100">
        <Card className="max-w-md">
          <CardContent className="py-12 text-center">
            <ImageIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-medium mb-2">{error || 'Collection not found'}</h2>
            <p className="text-muted-foreground">
              This collection may have been removed or the link is invalid.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2">{collection.title}</h1>
          {collection.description && (
            <p className="text-muted-foreground text-lg">{collection.description}</p>
          )}
          <div className="flex items-center justify-center gap-1 text-muted-foreground mt-2">
            <Eye className="h-4 w-4" />
            <span>{collection.viewCount} views</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {collection.images.map((image, index) => (
            <Card
              key={index}
              className="overflow-hidden cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => setSelectedImage(image.url)}
            >
              <div className="aspect-square relative">
                <img
                  src={image.thumbnailUrl || image.url}
                  alt={image.characterName}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </div>
              <CardContent className="p-3">
                <p className="font-medium">{image.characterName}</p>
                {image.caption && (
                  <p className="text-sm text-muted-foreground">{image.caption}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Lightbox */}
        {selectedImage && (
          <div
            className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedImage(null)}
          >
            <button
              className="absolute top-4 right-4 text-white text-2xl"
              onClick={() => setSelectedImage(null)}
            >
              ×
            </button>
            <img
              src={selectedImage}
              alt="Full size"
              className="max-w-full max-h-full object-contain"
            />
          </div>
        )}
      </div>
    </div>
  )
}