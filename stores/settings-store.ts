import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { nanoid } from 'nanoid'

interface SettingsState {
  sessionId: string
  hasApiKey: boolean
  imageProvider: string

  // Actions
  initSession: () => void
  setSessionId: (id: string) => void
  setHasApiKey: (has: boolean) => void
  setImageProvider: (provider: string) => void
  reset: () => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      sessionId: '',
      hasApiKey: false,
      imageProvider: 'gemini-3.1-flash',

      initSession: () => {
        const currentId = get().sessionId
        if (!currentId) {
          set({ sessionId: nanoid() })
        }
      },

      setSessionId: (id) => set({ sessionId: id }),
      setHasApiKey: (has) => set({ hasApiKey: has }),
      setImageProvider: (provider) => set({ imageProvider: provider }),
      reset: () =>
        set({
          sessionId: nanoid(),
          hasApiKey: false,
          imageProvider: 'gemini-3.1-flash',
        }),
    }),
    {
      name: 'novel-illustration-settings',
    }
  )
)