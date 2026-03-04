import { NextRequest, NextResponse } from 'next/server'
import { decrypt } from '@/lib/encryption'
import { prisma } from '@/lib/prisma'

const BASE_URL = 'https://zenmux.ai/api/v1'

const SEARCH_SYSTEM_PROMPT = `You are a helpful literary assistant. When given a book title (and optionally author), you should search your knowledge to provide key chapters and character introductions from that book.

Your response should:
1. Include important plot points and key chapters
2. Describe main characters and their introduction scenes
3. Include dialogue or scenes that reveal character personalities
4. Be detailed enough to help with character illustration

If the book is very famous or a classic, you can provide detailed content. If you're not sure about the book or it might be copyrighted recent work, provide a brief summary instead.

Always respond in the language that matches the book's original language or the user's query language.`

const SEARCH_PROMPT_TEMPLATE = `Please provide key chapters and character introductions for the following book:

Book Title: {title}
{author}

Focus on:
1. Main character descriptions (appearance, personality, clothing)
2. Key scenes that reveal character traits
3. Important plot points and story context
4. Memorable dialogue or descriptions

Provide the content in a format suitable for character analysis and illustration. Include enough detail (about 1000-2000 words) to understand the main characters.`

/**
 * POST /api/novels/search
 * 通过书名搜索小说内容（关键章节和角色介绍）
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { title, author } = body

    // 从请求头获取 sessionId
    const sessionId = request.headers.get('x-session-id')

    if (!title || !title.trim()) {
      return NextResponse.json(
        { error: 'Book title is required' },
        { status: 400 }
      )
    }

    if (!sessionId) {
      return NextResponse.json(
        { error: 'Session ID is required' },
        { status: 400 }
      )
    }

    // 获取用户的 API key
    const user = await prisma.user.findUnique({
      where: { sessionId },
      include: { apiKeys: true },
    })

    let apiKey: string | null = null
    if (user?.apiKeys) {
      apiKey = decrypt(
        user.apiKeys.zenmuxKeyEncrypted,
        user.apiKeys.zenmuxKeyIV
      )
    }

    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key not configured' },
        { status: 400 }
      )
    }

    const prompt = SEARCH_PROMPT_TEMPLATE
      .replace('{title}', title.trim())
      .replace('{author}', author ? `Author: ${author}` : '')

    // 调用大模型进行搜索
    const response = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'openai/gpt-4o',
        messages: [
          { role: 'system', content: SEARCH_SYSTEM_PROMPT },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 4000,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Search API error:', errorText)
      return NextResponse.json(
        { error: 'Failed to search novel content' },
        { status: 500 }
      )
    }

    const data = await response.json()
    const content = data.choices[0]?.message?.content

    if (!content) {
      return NextResponse.json(
        { error: 'No content found' },
        { status: 404 }
      )
    }

    // 尝试从内容中提取作者信息
    let extractedAuthor = author || null
    if (!author) {
      // 如果用户没有提供作者，尝试从返回内容中提取
      const authorMatch = content.match(/[作著]者[：:]\s*([^\n]+)/)
      if (authorMatch) {
        extractedAuthor = authorMatch[1].trim()
      }
    }

    return NextResponse.json({
      content,
      author: extractedAuthor,
    })
  } catch (error) {
    console.error('Error searching novel:', error)
    return NextResponse.json(
      { error: 'Failed to search novel content' },
      { status: 500 }
    )
  }
}