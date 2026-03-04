import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { decrypt } from '@/lib/encryption'
import { createImageGenerator } from '@/lib/image-generation/factory'
import {
  constructImagePrompt,
  constructConsistentImagePrompt,
  generateConsistencySeed,
} from '@/lib/ai-service/prompt-builder'
import type { ImageStyle, ImageProvider } from '@/types'
import { nanoid } from 'nanoid'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { sessionId, novelId, characterIds, style = 'realistic' as ImageStyle } = body

    if (!sessionId || !novelId || !characterIds?.length) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Get user and API keys
    const user = await prisma.user.findUnique({
      where: { sessionId },
      include: { apiKeys: true },
    })

    if (!user?.apiKeys) {
      return NextResponse.json(
        { error: 'API key not configured' },
        { status: 400 }
      )
    }

    // Get characters with their existing images
    const characters = await prisma.character.findMany({
      where: {
        id: { in: characterIds },
        novelId,
      },
      include: { images: true },
    })

    if (characters.length === 0) {
      return NextResponse.json(
        { error: 'No characters found' },
        { status: 400 }
      )
    }

    // Decrypt ZenMux key
    const zenmuxKey = decrypt(
      user.apiKeys.zenmuxKeyEncrypted,
      user.apiKeys.zenmuxKeyIV
    )

    // Get image API provider
    const imageProvider = (user.apiKeys.imageApiProvider || 'gemini-3.1-flash') as ImageProvider

    // Update characters status (不再更新小说状态)
    await prisma.character.updateMany({
      where: { id: { in: characterIds } },
      data: { status: 'GENERATING' },
    })

    const jobId = nanoid()
    const results: Array<{ characterId: string; success: boolean; error?: string }> = []

    // Generate images using the selected provider
    const generator = createImageGenerator({
      provider: imageProvider,
      apiKey: zenmuxKey,
    })

    const imagePromises = characters.map(async (character) => {
      try {
        const physicalAppearance = JSON.parse(character.physicalAppearance as string || '{}')

        // Generate or reuse consistency seed
        let consistencySeed = character.consistencySeed
        if (!consistencySeed) {
          consistencySeed = generateConsistencySeed({
            name: character.name,
            role: character.role,
            description: character.description,
            physicalAppearance,
          })
        }

        const characterData = {
          name: character.name,
          role: character.role,
          description: character.description,
          physicalAppearance,
          clothing: character.clothing || undefined,
          accessories: character.accessories || undefined,
        }

        // Build prompt - use consistent prompt if there are existing images
        const prompt = character.images.length > 0
          ? constructConsistentImagePrompt(characterData, style, character.images)
          : constructImagePrompt(characterData, style)

        const result = await generator.generate(characterData, style)

        // Save image to database with consistency seed
        await prisma.image.create({
          data: {
            id: nanoid(),
            characterId: character.id,
            url: result.url,
            prompt,
            model: imageProvider,
            style,
            consistencySeed,
          },
        })

        // Update character status and save consistency seed
        await prisma.character.update({
          where: { id: character.id },
          data: { status: 'COMPLETED', consistencySeed },
        })

        return { characterId: character.id, success: true }
      } catch (error) {
        console.error(`Error generating image for ${character.name}:`, error)

        await prisma.character.update({
          where: { id: character.id },
          data: { status: 'FAILED' },
        })

        return {
          characterId: character.id,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        }
      }
    })

    const settledResults = await Promise.allSettled(imagePromises)

    settledResults.forEach((result) => {
      if (result.status === 'fulfilled') {
        results.push(result.value)
      } else {
        results.push({
          characterId: 'unknown',
          success: false,
          error: result.reason?.message || 'Unknown error',
        })
      }
    })

    // 不再更新小说状态 - 小说不追踪插画生成状态

    return NextResponse.json({
      jobId,
      results,
      completed: results.filter((r) => r.success).length,
      failed: results.filter((r) => !r.success).length,
    })
  } catch (error) {
    console.error('Error in batch generation:', error)
    return NextResponse.json(
      { error: 'Failed to generate images' },
      { status: 500 }
    )
  }
}