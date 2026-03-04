import type { AnalysisResult } from '@/types'

export interface ZenMuxConfig {
  apiKey: string
  baseUrl?: string
}

// ZenMux API base URL
const BASE_URL = 'https://zenmux.ai/api/v1'

/**
 * Create a ZenMux client for both text and image generation
 */
export function createZenMuxClient(apiKey: string): ZenMuxConfig {
  return { apiKey, baseUrl: BASE_URL }
}

/**
 * Validate ZenMux API key
 */
export async function validateZenMuxKey(apiKey: string): Promise<boolean> {
  // Basic format check
  if (!apiKey || !apiKey.startsWith('sk-ai-v1-')) {
    return false
  }

  try {
    // Try a simple API call to validate
    const response = await fetch(`${BASE_URL}/models`, {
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

const ANALYSIS_SYSTEM_PROMPT = `You are an expert literary analyst specializing in character development and visual storytelling. Your task is to analyze novels and extract detailed character information for illustration purposes.

For each character, provide:
1. Name and role (protagonist/antagonist/supporting)
2. Detailed description of their personality and significance
3. Precise physical appearance details
4. Typical clothing and accessories

Be specific and visual-focused in your descriptions to help with illustration generation.`

const ANALYSIS_PROMPT_TEMPLATE = `Analyze the following novel and extract the main characters for illustration purposes.

Novel Title: {title}
{author}

Please provide your analysis in the following JSON format:
{
  "summary": "A brief 2-3 sentence summary of the novel",
  "genre": "The primary genre",
  "themes": ["theme1", "theme2", ...],
  "characters": [
    {
      "name": "Character name",
      "role": "protagonist|antagonist|supporting",
      "description": "Character description and personality",
      "physicalAppearance": {
        "age": "approximate age",
        "gender": "gender",
        "hairColor": "hair color and style",
        "eyeColor": "eye color",
        "build": "body type",
        "height": "approximate height",
        "facialFeatures": ["feature1", "feature2"],
        "distinctiveMarks": ["scar", "tattoo", etc]
      },
      "clothing": "typical clothing description",
      "accessories": "notable accessories"
    }
  ]
}

Focus on characters that are visually interesting and important to the story. Include 3-8 main characters maximum.

Novel Content:
{content}`

/**
 * Analyze a novel using ZenMux API (GPT-5.2 or similar)
 */
export async function analyzeNovelWithZenMux(
  apiKey: string,
  title: string,
  author: string | undefined,
  content: string
): Promise<AnalysisResult> {
  const prompt = ANALYSIS_PROMPT_TEMPLATE
    .replace('{title}', title)
    .replace('{author}', author ? `Author: ${author}` : '')
    .replace('{content}', content)

  // Use OpenAI-compatible endpoint via ZenMux
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'openai/gpt-4o',
      messages: [
        { role: 'system', content: ANALYSIS_SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
      max_tokens: 4000,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`ZenMux API error: ${response.status} - ${errorText}`)
  }

  const data = await response.json()
  const result = JSON.parse(data.choices[0]?.message?.content || '{}')

  // Validate and clean the result
  return {
    summary: result.summary || '',
    genre: result.genre || 'Unknown',
    themes: Array.isArray(result.themes) ? result.themes : [],
    characters: (result.characters || []).map((char: any) => ({
      name: char.name || 'Unknown',
      role: char.role || 'supporting',
      description: char.description || '',
      physicalAppearance: char.physicalAppearance || {},
      clothing: char.clothing,
      accessories: char.accessories,
    })),
  }
}