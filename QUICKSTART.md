# Quick Start Guide

## Prerequisites

1. Install Node.js (v18+)
2. Install Ollama from https://ollama.ai
3. Pull a model: `ollama pull llama2`

## Setup (One Time)

```bash
# Install all dependencies
npm run install:all
```

## Running the Application

```bash
# Start both backend and frontend
npm run dev
```

This will:
- Start backend server on http://localhost:8000
- Start frontend on http://localhost:3001

## Using the Application

1. Open http://localhost:3001 in your browser
2. Click "Begin Your Journey"
3. Select a topic
4. Answer questions - they get progressively deeper!

## Troubleshooting

**Backend not starting?**
- Check if port 8000 is available
- Ensure Ollama is running: `curl http://localhost:11434/api/tags`

**Frontend not loading?**
- Check if port 3001 is available
- Ensure backend is running first

**No questions generated?**
- Check backend console for errors
- Verify Ollama is running and model is available
- Check Settings (⚙️) in the app to see connection status

## Running Separately

If you prefer to run them separately:

**Terminal 1:**
```bash
cd backend
npm run dev
```

**Terminal 2:**
```bash
cd frontend
npm run dev
```

