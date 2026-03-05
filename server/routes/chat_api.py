"""Chat API routes."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ..chat import chat, get_history

router = APIRouter()


class ChatRequest(BaseModel):
    message: str
    session_id: str | None = None


@router.post("/chat")
async def post_chat(req: ChatRequest):
    try:
        result = await chat(req.message, req.session_id)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/chat/history/{session_id}")
async def get_chat_history(session_id: str):
    history = get_history(session_id)
    return {"session_id": session_id, "messages": history}
