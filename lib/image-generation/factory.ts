import type { ImageProvider, ImageStyle } from '@/types'
import { generateImageWithZenMux } from './zenmux'

export interface ImageGenerator {
  generate: (
    character: {
      name: string
      role: string
      description: string
      physicalAppearance: any
      clothing?: string
      accessories?: string
    },
    style: ImageStyle
  ) => Promise<{ url: string; revisedPrompt?: string }>
}

export interface GeneratorConfig {
  provider: ImageProvider
  apiKey: string
}

export function createImageGenerator(config: GeneratorConfig): ImageGenerator {
  switch (config.provider) {
    case 'gemini-3.1-flash':
      return {
        generate: async (character, style) => {
          return generateImageWithZenMux(
            {
              apiKey: config.apiKey,
              model: 'gemini-3.1-flash',
            },
            character,
            style
          )
        },
      }

    case 'gemini-3.1-pro':
      return {
        generate: async (character, style) => {
          return generateImageWithZenMux(
            {
              apiKey: config.apiKey,
              model: 'gemini-3.1-pro',
            },
            character,
            style
          )
        },
      }

    default:
      throw new Error(`Unsupported image provider: ${config.provider}`)
  }
}

export const SUPPORTED_PROVIDERS: Array<{
  id: ImageProvider
  name: string
  description: string
  requiresApiKey: boolean
}> = [
  {
    id: 'gemini-3.1-flash',
    name: 'Gemini 3.1 Flash',
    description: 'Fast and efficient image generation, recommended for most use cases',
    requiresApiKey: true,
  },
  {
    id: 'gemini-3.1-pro',
    name: 'Gemini 3.1 Pro',
    description: 'Higher quality image generation with more detail and accuracy',
    requiresApiKey: true,
  },
]