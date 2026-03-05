"""Execute SQL queries against Databricks SQL Warehouse."""

import time
import aiohttp
from .config import get_oauth_token, get_workspace_host, WAREHOUSE_ID


async def execute_sql(sql: str, timeout: int = 60) -> list[dict]:
    host = get_workspace_host()
    token = get_oauth_token()

    url = f"{host}/api/2.0/sql/statements"
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    payload = {
        "warehouse_id": WAREHOUSE_ID,
        "statement": sql,
        "wait_timeout": "50s",
    }

    async with aiohttp.ClientSession() as session:
        async with session.post(url, json=payload, headers=headers) as resp:
            data = await resp.json()

        state = data.get("status", {}).get("state", "")
        stmt_id = data.get("statement_id", "")

        deadline = time.time() + timeout
        while state in ("PENDING", "RUNNING") and time.time() < deadline:
            await _sleep(2)
            async with session.get(
                f"{url}/{stmt_id}", headers=headers
            ) as resp:
                data = await resp.json()
            state = data.get("status", {}).get("state", "")

    if state != "SUCCEEDED":
        err = data.get("status", {}).get("error", {}).get("message", "Unknown error")
        raise RuntimeError(f"SQL failed: {err}")

    columns = [c["name"] for c in data["manifest"]["schema"]["columns"]]
    rows = data.get("result", {}).get("data_array", [])
    return [dict(zip(columns, row)) for row in rows]


async def _sleep(seconds):
    import asyncio
    await asyncio.sleep(seconds)
