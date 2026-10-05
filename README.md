# AWS Architecture Generator

An AI-powered tool that generates interactive AWS architecture diagrams, cost estimates, and deployment rationale directly from natural language prompts.

## Tech Stack
- **Frontend:** Next.js (React), Tailwind CSS, React Flow (for interactive diagrams).
- **Backend:** Python, FastAPI, Pydantic (for LLM structured output parsing).
- **AI Engine:** Google Gemini 3.1 Pro via `google-genai` SDK.

## Getting Started

You will need two terminal tabs to run this project.

### 1. Setup and Start the Backend
```bash
cd backend
# Activate virtual environment (Windows)
.\venv\Scripts\activate
# Add your Gemini API key to the .env file
# (Edit the .env.example and rename it to .env)
# Run the FastAPI server
uvicorn main:app --reload
```
*The backend will run on `http://localhost:8000`*

### 2. Start the Frontend
```bash
cd frontend
npm run dev
```
*The frontend will run on `http://localhost:3000`*

## How it works
1. The user types a prompt into the Next.js UI (e.g. "I need a scalable e-commerce site...").
2. The UI sends a POST request to the FastAPI backend.
3. The backend uses the `google-genai` SDK with Pydantic schemas to strictly enforce the LLM's response into a JSON structure containing AWS nodes, edges, and cost estimates.
4. The frontend receives the JSON and dynamically maps the nodes and edges onto a React Flow interactive canvas, while displaying the detailed insights and costs on a side panel.
