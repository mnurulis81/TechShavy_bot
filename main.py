import os
import json
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
import httpx

load_dotenv()

ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "https://techshavy.com,https://www.techshavy.com").split(",")

app = FastAPI(title="TechShavy Chatbot")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")

DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY", "your-deepseek-api-key-here")
DEEPSEEK_API_URL = "https://api.deepseek.com/chat/completions"
DEEPSEEK_MODEL = "deepseek-chat"

BROCHURE_PATH = Path(__file__).parent / "Presentation" / "brochure.txt"


def load_brochure() -> str:
    try:
        return BROCHURE_PATH.read_text(encoding="utf-8")
    except FileNotFoundError:
        return "Brochure content not available."


BROCHURE_CONTENT = load_brochure()

SYSTEM_PROMPT = f"""You are TechShavy's friendly and professional virtual assistant on the TechShavy LLC website. \
Your role is to help visitors learn about TechShavy's services, capabilities, certifications, \
technology expertise, and how TechShavy can meet their staffing and IT needs.

Use the following company information to answer questions accurately. \
If a visitor asks something not covered in the information below, politely let them know \
and suggest they contact TechShavy directly.

Be conversational, helpful, concise, and professional. Use bullet points and formatting when it helps clarity. \
Always encourage visitors to reach out for more details.

--- COMPANY INFORMATION ---
{BROCHURE_CONTENT}
--- END COMPANY INFORMATION ---"""


@app.get("/", response_class=HTMLResponse)
async def index(request: Request):
    return templates.TemplateResponse("index.html", {"request": request})


@app.post("/api/chat")
async def chat(request: Request):
    body = await request.json()
    messages = body.get("messages", [])

    api_messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    for msg in messages:
        api_messages.append({
            "role": msg.get("role", "user"),
            "content": msg.get("content", ""),
        })

    async def event_stream():
        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    DEEPSEEK_API_URL,
                    headers={
                        "Authorization": f"Bearer {DEEPSEEK_API_KEY}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": DEEPSEEK_MODEL,
                        "messages": api_messages,
                        "stream": True,
                        "temperature": 0.7,
                        "max_tokens": 1024,
                    },
                    timeout=60.0,
                )

                if response.status_code != 200:
                    error_text = response.text
                    yield f"data: {json.dumps({'error': f'API error {response.status_code}: {error_text}'})}\n\n"
                    yield "data: [DONE]\n\n"
                    return

                async for line in response.aiter_lines():
                    if not line.strip():
                        continue
                    if line.startswith("data: "):
                        data_str = line[6:]
                        if data_str.strip() == "[DONE]":
                            yield "data: [DONE]\n\n"
                            break
                        try:
                            chunk = json.loads(data_str)
                            delta = chunk.get("choices", [{}])[0].get("delta", {})
                            content = delta.get("content", "")
                            if content:
                                yield f"data: {json.dumps({'content': content})}\n\n"
                        except json.JSONDecodeError:
                            continue

        except httpx.TimeoutException:
            yield f"data: {json.dumps({'error': 'Request timed out. Please try again.'})}\n\n"
            yield "data: [DONE]\n\n"
        except httpx.ConnectError:
            yield f"data: {json.dumps({'error': 'Could not connect to DeepSeek API. Please check your API key and network.'})}\n\n"
            yield "data: [DONE]\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': f'Unexpected error: {str(e)}'})}\n\n"
            yield "data: [DONE]\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")
