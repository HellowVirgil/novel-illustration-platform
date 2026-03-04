import { create } from 'zustand'
import type { ProcessingStatus, CharacterStatus, ImageStyle } from '@/types'

export interface WorkflowCharacter {
  id: string
  name: string
  role: string
  description: string
  physicalAppearance: any
  clothing?: string
  accessories?: string
  status: CharacterStatus
  imageStyle: ImageStyle
  imagePrompt?: string
  imageUrl?: string
  error?: string
}

interface WorkflowState {
  // Novel data
  novelId: string | null
  title: string
  author: string
  summary: string
  genre: string
  themes: string[]
  status: ProcessingStatus

  // Characters
  characters: WorkflowCharacter[]

  // Generation state
  isGenerating: boolean
  generationProgress: number
  generationTotal: number

  // Actions
  setNovel: (data: {
    id: string
    title: string
    author?: string
    summary: string
    genre: string
    themes: string[]
  }) => void
  setStatus: (status: ProcessingStatus) => void
  setCharacters: (characters: WorkflowCharacter[]) => void
  updateCharacter: (
    id: string,
    data: Partial<WorkflowCharacter>
  ) => void
  removeCharacter: (id: string) => void
  addCharacter: (character: WorkflowCharacter) => void
  setGenerationState: (isGenerating: boolean, progress?: number, total?: number) => void
  reset: () => void
}

const initialState = {
  novelId: null,
  title: '',
  author: '',
  summary: '',
  genre: '',
  themes: [],
  status: 'PENDING' as ProcessingStatus,
  characters: [],
  isGenerating: false,
  generationProgress: 0,
  generationTotal: 0,
}

export const useWorkflowStore = create<WorkflowState>((set) => ({
  ...initialState,

  setNovel: (data) =>
    set({
      novelId: data.id,
      title: data.title,
      author: data.author || '',
      summary: data.summary,
      genre: data.genre,
      themes: data.themes,
    }),

  setStatus: (status) => set({ status }),

  setCharacters: (characters) => set({ characters }),

  updateCharacter: (id, data) =>
    set((state) => ({
      characters: state.characters.map((c) =>
        c.id === id ? { ...c, ...data } : c
      ),
    })),

  removeCharacter: (id) =>
    set((state) => ({
      characters: state.characters.filter((c) => c.id !== id),
    })),

  addCharacter: (character) =>
    set((state) => ({
      characters: [...state.characters, character],
    })),

  setGenerationState: (isGenerating, progress = 0, total = 0) =>
    set({
      isGenerating,
      generationProgress: progress,
      generationTotal: total,
    }),

  reset: () => set(initialState),
}))