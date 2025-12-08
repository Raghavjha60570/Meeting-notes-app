# Meeting Notes Frontend

Frontend for Meeting Notes App (TL;DV alternative) built with React, Vite, TypeScript, and Tailwind CSS.

## Features

- Modern React + Vite setup
- TypeScript for type safety
- Tailwind CSS for styling
- React Query for data fetching
- React Router for navigation
- Zustand for state management
- Dark/light theme support
- Responsive design

## Setup

1. Install dependencies:
```bash
npm install
```

2. Start development server:
```bash
npm run dev
```

3. Build for production:
```bash
npm run build
```

## Project Structure

```
frontend/
├── src/
│   ├── api/          # API client functions
│   ├── components/   # Reusable UI components
│   ├── hooks/         # Custom React hooks
│   ├── pages/         # Page components
│   ├── store/         # Zustand stores
│   └── utils/         # Utility functions
```

## Development

The frontend runs on `http://localhost:5173` and proxies API requests to `http://localhost:3000`.

