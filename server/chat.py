"""Agentic chat loop with LLM + SQL tool calling."""

import json
import uuid
from collections import OrderedDict
from openai import AsyncOpenAI
from .config import get_oauth_token, get_workspace_host, SERVING_ENDPOINT
from .prompts import SYSTEM_PROMPT
from .tools import TOOL_DEFINITIONS, run_sql_tool

MAX_SESSIONS = 100
MAX_MESSAGES_PER_SESSION = 50
MAX_TOOL_ITERATIONS = 5

# In-memory session store: session_id -> list of messages
_sessions: OrderedDict[str, list[dict]] = OrderedDict()


def _get_client() -> AsyncOpenAI:
    host = get_workspace_host()
    token = get_oauth_token()
    return AsyncOpenAI(api_key=token, base_url=f"{host}/serving-endpoints")


def _get_or_create_session(session_id: str | None) -> tuple[str, list[dict]]:
    if session_id and session_id in _sessions:
        return session_id, _sessions[session_id]

    sid = session_id or str(uuid.uuid4())
    messages = [{"role": "system", "content": SYSTEM_PROMPT}]
    _sessions[sid] = messages

    # Evict oldest sessions if over cap
    while len(_sessions) > MAX_SESSIONS:
        _sessions.popitem(last=False)

    return sid, messages


def _trim_messages(messages: list[dict]) -> None:
    """Keep system prompt + last N messages."""
    if len(messages) <= MAX_MESSAGES_PER_SESSION + 1:
        return
    system = messages[0]
    keep = messages[-(MAX_MESSAGES_PER_SESSION):]
    messages.clear()
    messages.append(system)
    messages.extend(keep)


async def chat(user_message: str, session_id: str | None = None) -> dict:
    """Run the agentic chat loop. Returns {session_id, response, tool_calls}."""
    sid, messages = _get_or_create_session(session_id)
    messages.append({"role": "user", "content": user_message})
    _trim_messages(messages)

    client = _get_client()
    tool_call_records = []

    for _ in range(MAX_TOOL_ITERATIONS):
        response = await client.chat.completions.create(
            model=SERVING_ENDPOINT,
            messages=messages,
            tools=TOOL_DEFINITIONS,
            tool_choice="auto",
            max_tokens=4096,
            temperature=0.1,
        )

        choice = response.choices[0]
        msg = choice.message

        # Databricks serving endpoint may return tool_calls as raw dicts
        tool_calls = msg.tool_calls or []

        if not tool_calls:
            # Final text response
            assistant_content = msg.content or ""
            messages.append({"role": "assistant", "content": assistant_content})
            return {
                "session_id": sid,
                "response": assistant_content,
                "tool_calls": tool_call_records,
            }

        # Build assistant message with tool calls
        # Databricks serving endpoint rejects empty content blocks, so omit if empty
        assistant_msg = {"role": "assistant", "tool_calls": []}
        if msg.content:
            assistant_msg["content"] = msg.content
        for tc in tool_calls:
            # Handle both object and dict forms
            if isinstance(tc, dict):
                tc_id = tc.get("id", str(uuid.uuid4()))
                fn_name = tc.get("function", {}).get("name", "")
                fn_args_raw = tc.get("function", {}).get("arguments", "{}")
            else:
                tc_id = tc.id
                fn_name = tc.function.name
                fn_args_raw = tc.function.arguments

            assistant_msg["tool_calls"].append({
                "id": tc_id,
                "type": "function",
                "function": {"name": fn_name, "arguments": fn_args_raw},
            })

        messages.append(assistant_msg)

        # Execute each tool call
        for tc_entry in assistant_msg["tool_calls"]:
            tc_id = tc_entry["id"]
            fn_name = tc_entry["function"]["name"]
            fn_args_raw = tc_entry["function"]["arguments"]

            try:
                args = json.loads(fn_args_raw) if isinstance(fn_args_raw, str) else fn_args_raw
            except json.JSONDecodeError:
                args = {}

            if fn_name == "execute_sql":
                result = await run_sql_tool(
                    sql=args.get("sql", ""),
                    purpose=args.get("purpose", ""),
                )
            else:
                result = {"error": f"Unknown tool: {fn_name}"}

            tool_call_records.append(result)
            messages.append({
                "role": "tool",
                "tool_call_id": tc_id,
                "content": json.dumps(result, default=str),
            })

    # If we exhausted iterations, return what we have
    return {
        "session_id": sid,
        "response": "I've reached the maximum number of queries for this request. Here's what I found so far based on the data above.",
        "tool_calls": tool_call_records,
    }


def get_history(session_id: str) -> list[dict]:
    """Return conversation history for a session (excluding system prompt)."""
    messages = _sessions.get(session_id, [])
    return [m for m in messages if m.get("role") != "system"]
