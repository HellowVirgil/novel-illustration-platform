import type { ImageStyle } from '@/types'

const STYLE_PROMPTS: Record<ImageStyle, string> = {
  realistic:
    'photorealistic, highly detailed, professional photography, cinematic lighting, 8k resolution, sharp focus',
  anime:
    'anime style, vibrant colors, studio ghibli inspired, cel shading, expressive features, clean lines',
  fantasy:
    'fantasy art, magical atmosphere, epic lighting, detailed illustration, digital painting, rich colors',
  watercolor:
    'watercolor painting, soft edges, artistic, flowing colors, traditional media look, delicate brushstrokes',
  sketch:
    'pencil sketch, charcoal drawing, artistic, expressive lines, detailed linework, traditional illustration',
}

const ROLE_CONTEXT: Record<string, string> = {
  protagonist:
    'heroic presence, compelling gaze, central figure, confident stance',
  antagonist:
    'menacing aura, powerful presence, intense expression, commanding figure',
  supporting:
    'friendly appearance, warm expression, approachable demeanor, characterful features',
}

interface CharacterPromptData {
  name: string
  role: string
  description: string
  physicalAppearance: {
    age?: string
    gender?: string
    hairColor?: string
    eyeColor?: string
    build?: string
    height?: string
    facialFeatures?: string[]
    distinctiveMarks?: string[]
  }
  clothing?: string
  accessories?: string
}

export function constructImagePrompt(
  character: CharacterPromptData,
  style: ImageStyle = 'realistic'
): string {
  const parts: string[] = []

  // Character identity
  parts.push(`Character portrait of ${character.name}`)

  // Role context
  const roleContext = ROLE_CONTEXT[character.role] || ROLE_CONTEXT.supporting
  parts.push(roleContext)

  // Physical appearance
  const appearance = character.physicalAppearance
  if (appearance.age) parts.push(`${appearance.age} years old`)
  if (appearance.gender) parts.push(appearance.gender)

  const physicalDetails: string[] = []
  if (appearance.hairColor) physicalDetails.push(appearance.hairColor)
  if (appearance.eyeColor) physicalDetails.push(`${appearance.eyeColor} eyes`)
  if (appearance.build) physicalDetails.push(appearance.build)
  if (appearance.height) physicalDetails.push(appearance.height)

  if (physicalDetails.length > 0) {
    parts.push(physicalDetails.join(', '))
  }

  // Facial features
  if (appearance.facialFeatures?.length) {
    parts.push(`facial features: ${appearance.facialFeatures.join(', ')}`)
  }

  // Distinctive marks
  if (appearance.distinctiveMarks?.length) {
    parts.push(`distinctive ${appearance.distinctiveMarks.join(', ')}`)
  }

  // Clothing
  if (character.clothing) {
    parts.push(`wearing ${character.clothing}`)
  }

  // Accessories
  if (character.accessories) {
    parts.push(`with ${character.accessories}`)
  }

  // Style
  parts.push(STYLE_PROMPTS[style])

  // Quality boosters
  parts.push('high quality book illustration, detailed character art, masterpiece')

  return parts.join('. ')
}

export function estimatePromptTokens(prompt: string): number {
  // Rough estimation: ~4 characters per token
  return Math.ceil(prompt.length / 4)
}

export function truncatePrompt(prompt: string, maxLength: number = 4000): string {
  if (prompt.length <= maxLength) return prompt

  // Try to truncate at a sentence boundary
  const truncated = prompt.slice(0, maxLength)
  const lastPeriod = truncated.lastIndexOf('.')

  if (lastPeriod > maxLength * 0.8) {
    return truncated.slice(0, lastPeriod + 1)
  }

  return truncated + '...'
}

// 扩展 CharacterPromptData 用于一致性生成
interface ExistingImage {
  prompt: string
  description?: string | null
}

interface ConsistencyOptions {
  additionalDescription?: string
  scene?: string // 场景描述，如 "reading in library", "fighting in battlefield"
  mood?: string // 情绪描述，如 "peaceful", "determined", "angry"
}

/**
 * 从已有图片中提取一致特征
 */
export function extractConsistentFeatures(existingImages: ExistingImage[]): string {
  if (!existingImages.length) return ''

  // 从已有图片的 prompt 中提取关键特征
  // 简单实现：取第一张图片的关键特征作为基准
  const firstPrompt = existingImages[0].prompt

  // 提取核心特征（外观、服装、配饰等）
  const features: string[] = []

  // 这里可以从 prompt 中提取关键特征
  // 目前使用简化版本
  const keyPhrases = firstPrompt.match(/(?:wearing|with|hair|eyes|facial features)[^.]*/gi)
  if (keyPhrases) {
    features.push(...keyPhrases)
  }

  return features.join(', ')
}

/**
 * 构建带一致性的图片 prompt
 * 用于为已有插画的角色生成新插画时保持一致性
 */
export function constructConsistentImagePrompt(
  character: CharacterPromptData,
  style: ImageStyle = 'realistic',
  existingImages: ExistingImage[],
  options?: ConsistencyOptions
): string {
  // 先构建基础 prompt
  const basePrompt = constructImagePrompt(character, style)

  // 如果没有已有图片，直接返回基础 prompt
  if (!existingImages.length) {
    return basePrompt
  }

  // 从已有图片中提取一致特征
  const consistentFeatures = extractConsistentFeatures(existingImages)

  // 构建一致性部分
  const consistencyParts: string[] = []

  if (consistentFeatures) {
    consistencyParts.push(`Reference characteristics: ${consistentFeatures}`)
  }

  if (options?.additionalDescription) {
    consistencyParts.push(`Additional details: ${options.additionalDescription}`)
  }

  if (options?.scene) {
    consistencyParts.push(`Scene context: ${options.scene}`)
  }

  if (options?.mood) {
    consistencyParts.push(`Mood: ${options.mood}`)
  }

  // 添加一致性保证
  consistencyParts.push(
    'IMPORTANT: Maintain the same character identity, facial structure, and visual style as previous illustrations of this character.'
  )

  // 组合最终 prompt
  return `${basePrompt}. ${consistencyParts.join('. ')}`
}

/**
 * 生成角色一致性种子
 * 使用角色核心特征生成一个稳定的种子值
 */
export function generateConsistencySeed(character: CharacterPromptData): string {
  const seedData = [
    character.name,
    character.physicalAppearance.age || '',
    character.physicalAppearance.gender || '',
    character.physicalAppearance.hairColor || '',
    character.physicalAppearance.eyeColor || '',
    character.physicalAppearance.build || '',
  ]
    .filter(Boolean)
    .join('-')

  // 简单的 hash 函数生成种子
  let hash = 0
  for (let i = 0; i < seedData.length; i++) {
    const char = seedData.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash // Convert to 32bit integer
  }

  return Math.abs(hash).toString(16).padStart(8, '0')
}