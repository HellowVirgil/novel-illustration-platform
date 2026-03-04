'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Images, ExternalLink } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useSettingsStore } from '@/stores/settings-store'
import { useTranslations } from 'next-intl'

interface Collection {
  id: string
  title: string
  description: string | null
  shareToken: string | null
  viewCount: number
  items: any[]
  createdAt: string
}

export default function CollectionsPage() {
  const router = useRouter()
  const { sessionId } = useSettingsStore()
  const t = useTranslations()
  const [collections, setCollections] = useState<Collection[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchCollections()
  }, [sessionId])

  const fetchCollections = async () => {
    try {
      const response = await fetch('/api/collections', {
        headers: { 'x-session-id': sessionId || '' },
      })
      const data = await response.json()
      setCollections(data.collections || [])
    } catch (error) {
      console.error('Error fetching collections:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">{t('collections.title')}</h1>

      {collections.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Images className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-medium mb-2">{t('collections.noCollections')}</h3>
            <p className="text-muted-foreground">
              {t('collections.createCollection')}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {collections.map((collection) => (
            <Card
              key={collection.id}
              className="cursor-pointer hover:border-primary transition-colors"
              onClick={() => router.push(`/collections/${collection.id}`)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>{collection.title}</CardTitle>
                    {collection.description && (
                      <CardDescription>{collection.description}</CardDescription>
                    )}
                  </div>
                  {collection.shareToken && (
                    <ExternalLink
                      className="h-5 w-5 text-primary"
                      onClick={(e) => {
                        e.stopPropagation()
                        window.open(`/share/${collection.shareToken}`, '_blank')
                      }}
                    />
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>{t('collections.images', { count: collection.items?.length || 0 })}</span>
                  <span>{t('collections.views', { count: collection.viewCount })}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}