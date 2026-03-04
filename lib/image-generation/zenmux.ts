import type { ImageStyle } from '@/types'
import { constructImagePrompt } from '@/lib/ai-service/prompt-builder'

export interface ZenMuxConfig {
  apiKey: string
  model?: 'gemini-3.1-flash' | 'gemini-3.1-pro'
}

export interface GeneratedImage {
  url: string
  revisedPrompt?: string
}

const STYLE_MAP: Record<ImageStyle, string> = {
  realistic: 'photorealistic, highly detailed, professional photography',
  anime: 'anime style illustration, vibrant colors, studio ghibli inspired',
  fantasy: 'fantasy art, magical atmosphere, epic lighting',
  watercolor: 'watercolor painting, soft edges, artistic, flowing colors',
  sketch: 'pencil sketch, charcoal drawing, artistic, expressive lines',
}

const MODEL_MAP: Record<string, string> = {
  'gemini-3.1-flash': 'google/gemini-3.1-flash-image-preview',
  'gemini-3.1-pro': 'google/gemini-3.1-pro-image-preview',
}

// Based on ZenMux Vertex AI integration
const BASE_URL = 'https://zenmux.ai/api/vertex-ai/v1'

/**
 * Generate an image using ZenMux API with Gemini model (Vertex AI endpoint)
 *
 * Vertex AI REST API format:
 * POST /v1/models/{model}:generateContent
 * Body: { contents: [{ parts: [{ text: "..." }] }], generationConfig: { ... } }
 */
export async function generateImageWithZenMux(
  config: ZenMuxConfig,
  character: {
    name: string
    role: string
    description: string
    physicalAppearance: any
    clothing?: string
    accessories?: string
  },
  style: ImageStyle = 'realistic'
): Promise<GeneratedImage> {
  const basePrompt = constructImagePrompt(character, style)
  const stylePrefix = STYLE_MAP[style]

  // Build the full prompt
  const prompt = `${stylePrefix} style. ${basePrompt}`

  const modelId = MODEL_MAP[config.model || 'gemini-3.1-flash']

  // Call ZenMux Vertex AI API
  // Using Vertex AI REST API format
  const response = await fetch(`${BASE_URL}/models/${modelId}:generateContent`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: prompt
            }
          ]
        }
      ],
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    console.error('ZenMux API error response:', errorText)
    throw new Error(`ZenMux API error: ${response.status} - ${errorText.substring(0, 500)}`)
  }

  const data = await response.json()
  console.log('ZenMux API response structure:', JSON.stringify(data, null, 2).substring(0, 1000))

  // Handle Vertex AI response format
  // Response structure: { candidates: [{ content: { parts: [...] } }] }
  if (data.candidates && data.candidates[0]?.content?.parts) {
    const parts = data.candidates[0].content.parts

    for (const part of parts) {
      // Look for inline_data (image response) - snake_case format
      if (part.inline_data) {
        const base64Data = part.inline_data.data
        const mimeType = part.inline_data.mime_type || 'image/png'
        const dataUrl = `data:${mimeType};base64,${base64Data}`

        return {
          url: dataUrl,
          revisedPrompt: prompt,
        }
      }
      // Look for inlineData (camelCase format)
      if (part.inlineData) {
        const base64Data = part.inlineData.data
        const mimeType = part.inlineData.mimeType || 'image/png'
        const dataUrl = `data:${mimeType};base64,${base64Data}`

        return {
          url: dataUrl,
          revisedPrompt: prompt,
        }
      }
    }
  }

  // Log the response for debugging if no image found
  console.error('No image in response:', JSON.stringify(data, null, 2))
  throw new Error(`No image in response`)
}

/**
 * Validate ZenMux API key by making a test call
 */
export async function validateZenMuxKey(apiKey: string): Promise<boolean> {
  if (!apiKey || !apiKey.startsWith('sk-ai-v1-')) {
    return false
  }

  try {
    // Use the OpenAI-compatible models endpoint to validate
    const response = await fetch('https://zenmux.ai/api/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    })
    return response.ok
  } catch {
    return false
  }
}