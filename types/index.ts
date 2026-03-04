// Processing status for novels
export type ProcessingStatus =
  | 'PENDING'
  | 'ANALYZING'
  | 'CHARACTERS_EXTRACTED'
  | 'GENERATING_IMAGES'
  | 'COMPLETED'
  | 'FAILED'

// Character status
export type CharacterStatus =
  | 'EXTRACTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'EDITED'
  | 'GENERATING'
  | 'COMPLETED'
  | 'FAILED'

// Physical appearance structure
export interface PhysicalAppearance {
  age?: string
  gender?: string
  hairColor?: string
  eyeColor?: string
  build?: string
  height?: string
  facialFeatures?: string[]
  distinctiveMarks?: string[]
}

// Character from AI analysis
export interface ExtractedCharacter {
  name: string
  role: 'protagonist' | 'antagonist' | 'supporting'
  description: string
  physicalAppearance: PhysicalAppearance
  clothing?: string
  accessories?: string
}

// Novel analysis result
export interface AnalysisResult {
  summary: string
  genre: string
  themes: string[]
  characters: ExtractedCharacter[]
}

// Image generation style
export type ImageStyle = 'realistic' | 'anime' | 'fantasy' | 'watercolor' | 'sketch'

// Image API provider
export type ImageProvider = 'gemini-3.1-flash' | 'gemini-3.1-pro'

// API Key validation result
export interface KeyValidationResult {
  valid: boolean
  provider?: string
  error?: string
}

// Generation job status
export interface GenerationJob {
  id: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  progress: number
  total: number
  results: GenerationResult[]
  errors: string[]
}

export interface GenerationResult {
  characterId: string
  characterName: string
  imageUrl?: string
  error?: string
}

// Share token data
export interface ShareData {
  collectionId: string
  title: string
  description?: string
  images: {
    url: string
    thumbnailUrl?: string
    caption?: string
    characterName: string
  }[]
}