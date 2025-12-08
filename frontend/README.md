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

2. Create `.env` file in the `frontend` directory:
```bash
VITE_API_URL=http://localhost:3000
```

3. Start development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:5173` and proxy API requests to the backend at `http://localhost:3000`.

4. Build for production:
```bash
npm run build
```

## Testing Backend Connection

The Dashboard includes a "Test Backend" button that will:
- Call `GET /api/meetings`
- Log the response to the console
- Show an alert with the result

This verifies that:
- The request reaches the backend
- Credentials (cookies) are being sent correctly
- CORS is configured properly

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

