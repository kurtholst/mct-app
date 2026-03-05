"""Tool definitions and SQL executor for the agentic chat loop."""

import re
from .warehouse import execute_sql as _execute_sql

TOOL_DEFINITIONS = [
    {
        "type": "function",
        "function": {
            "name": "execute_sql",
            "description": (
                "Execute a read-only SQL SELECT query against the Databricks Unity Catalog warehouse. "
                "Use fully qualified table names (catalog.schema.table). "
                "Returns rows as a list of dictionaries."
            ),
            "parameters": {
                "type": "object",
                "properties": {
                    "sql": {
                        "type": "string",
                        "description": "The SQL SELECT query to execute.",
                    },
                    "purpose": {
                        "type": "string",
                        "description": "Brief explanation of what this query is looking for.",
                    },
                },
                "required": ["sql", "purpose"],
            },
        },
    }
]

# Patterns that indicate non-SELECT statements
_BLOCKED_PATTERNS = re.compile(
    r"^\s*(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|REPLACE|MERGE|GRANT|REVOKE|EXEC|CALL)\b",
    re.IGNORECASE,
)


def validate_sql(sql: str) -> None:
    """Raise ValueError if SQL is not a safe SELECT query."""
    stripped = sql.strip().rstrip(";").strip()
    if _BLOCKED_PATTERNS.match(stripped):
        raise ValueError(
            f"Only SELECT queries are allowed. Blocked: {stripped[:60]}..."
        )
    if not stripped.upper().startswith("SELECT") and not stripped.upper().startswith("WITH"):
        raise ValueError(
            f"Only SELECT/WITH queries are allowed. Got: {stripped[:60]}..."
        )


async def run_sql_tool(sql: str, purpose: str) -> dict:
    """Execute a validated SQL query and return structured results."""
    validate_sql(sql)
    try:
        rows = await _execute_sql(sql)
        return {
            "success": True,
            "sql": sql,
            "purpose": purpose,
            "row_count": len(rows),
            "rows": rows[:100],  # cap at 100 rows for context window
        }
    except Exception as e:
        return {
            "success": False,
            "sql": sql,
            "purpose": purpose,
            "error": str(e),
            "row_count": 0,
            "rows": [],
        }
