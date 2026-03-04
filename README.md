# Novel Illustration Platform

A platform that transforms novels into beautiful character illustrations using AI.

## Features

- **Novel Analysis**: AI-powered analysis to extract characters from novels using GPT-5.2
- **Character Management**: Review, edit, and approve extracted characters
- **Illustration Generation**: Generate high-quality character illustrations using ZenMux Gemini or DALL-E 3
- **Multiple Art Styles**: Choose from realistic, anime, fantasy, watercolor, or sketch styles
- **Collections**: Organize illustrations into shareable collections
- **Public Sharing**: Share collections via unique URLs

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Database**: SQLite with Prisma ORM
- **Styling**: Tailwind CSS + shadcn/ui
- **State Management**: Zustand
- **AI**: ZenMux Platform (GPT-5.2 for analysis, Gemini 3.1 Flash for image generation)

## Getting Started

### Prerequisites

- Node.js 18+
- ZenMux API key (get it from [zenmux.ai](https://zenmux.ai))

### Installation

1. Clone and install dependencies:
```bash
cd novel-illustration-platform
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` and add your encryption key (generate with `openssl rand -hex 32`):
```
ENCRYPTION_KEY="your-32-byte-encryption-key-here"
```

3. Initialize the database:
```bash
npx prisma db push
```

4. Start the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000)

### Usage

1. **Setup**: Enter your ZenMux API key on the setup page
2. **Add Novel**: Go to "Novels" and click "New Novel"
3. **Enter Content**: Paste the novel title, author (optional), and content
4. **Review Characters**: AI extracts characters - review and approve them
5. **Generate Art**: Select an art style and generate illustrations
6. **Create Collections**: Organize your favorite illustrations
7. **Share**: Share collections with others via unique URLs

## Project Structure

```
novel-illustration-platform/
├── app/                    # Next.js app router pages
│   ├── (auth)/            # Authentication/setup pages
│   ├── (dashboard)/       # Main application pages
│   ├── share/             # Public sharing pages
│   └── api/               # API routes
├── components/
│   └── ui/                # shadcn/ui components
├── lib/
│   ├── ai-service/        # ZenMux AI integration (GPT-5.2)
│   ├── image-generation/  # ZenMux Gemini & DALL-E integration
│   ├── encryption.ts      # API key encryption
│   └── prisma.ts          # Database client
├── stores/                # Zustand stores
├── types/                 # TypeScript types
└── prisma/                # Database schema
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/keys/store` | Store encrypted ZenMux API key |
| GET | `/api/keys/status` | Check if API key is configured |
| POST | `/api/novels` | Create a new novel |
| GET | `/api/novels` | List all novels |
| GET | `/api/novels/[id]` | Get novel details |
| POST | `/api/analyze` | Analyze novel and extract characters (GPT-5.2) |
| GET | `/api/novels/[id]/characters` | Get novel characters |
| PUT | `/api/characters/[id]` | Update character |
| POST | `/api/characters/[id]/approve` | Approve character |
| POST | `/api/generate/batch` | Generate images for characters |
| POST | `/api/collections` | Create collection |
| POST | `/api/share/create` | Create share link |
| GET | `/api/share/[token]` | Get shared collection |

## AI Models via ZenMux

| Feature | Model | Description |
|---------|-------|-------------|
| **Novel Analysis** | GPT-5.2 | Extract characters, themes, and summaries |
| **Image Generation (推荐)** | Gemini 3.1 Flash | Fast and efficient image generation |
| **Image Generation (备选)** | Gemini 3.1 Pro | Higher quality with more detail |

## Art Styles

- **Realistic**: Photorealistic, professional photography style
- **Anime**: Vibrant colors, studio ghibli inspired
- **Fantasy**: Fantasy art, magical atmosphere
- **Watercolor**: Soft, artistic watercolor painting
- **Sketch**: Pencil sketch, traditional illustration

## Security

- API keys are encrypted using AES-256-GCM before storage
- Session-based authentication using anonymous session IDs
- No user accounts required - data stored locally

## License

MIT