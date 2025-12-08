# Meeting Notes Backend

Backend for Meeting Notes App (TL;DV alternative) built with Node.js, Express, Prisma, and BullMQ.

## Features

- Zoom Bot Integration
- Real-time Audio Transcription via Deepgram
- Transcript Storage
- Analysis Queue System
- RESTful APIs

## Setup

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your credentials
```

3. Set up database:
```bash
npx prisma generate
npx prisma migrate dev
```

4. Start Redis (required for queues):
```bash
# Using Docker
docker run -d -p 6379:6379 redis:alpine
```

5. Run the server:
```bash
npm run dev
```

## Project Structure

```
server/
├── src/
│   ├── app.ts                 # Express app setup
│   ├── server.ts              # Server entry point
│   ├── config/                # Configuration files
│   ├── routes/                # API routes
│   ├── controllers/           # Route controllers
│   ├── services/              # Business logic services
│   ├── workers/               # BullMQ workers
│   ├── lib/                   # Shared libraries
│   └── utils/                 # Utility functions
└── prisma/
    └── schema.prisma          # Database schema
```

## API Endpoints

- `GET /health` - Health check
- `POST /api/zoom/webhook` - Zoom webhook handler
- `POST /api/deepgram/callback` - Deepgram callback handler
- `GET /api/meetings` - List meetings
- `GET /api/meetings/:id` - Get meeting details
- `GET /api/meetings/:id/transcript` - Get meeting transcript
- `POST /api/analysis/request` - Request analysis

## Development

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run prisma:studio` - Open Prisma Studio

