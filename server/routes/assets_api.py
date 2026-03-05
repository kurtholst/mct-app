"""Asset overview and detail API routes."""

from fastapi import APIRouter, HTTPException
from ..warehouse import execute_sql
from ..config import fqn

router = APIRouter()


@router.get("/assets/overview")
async def assets_overview():
    """Return machine list with anomaly counts and maintenance summary."""
    try:
        machines = await execute_sql(f"""
            SELECT
                r.machine_id,
                r.machine_type,
                r.plant,
                r.line,
                r.install_date,
                COALESCE(a.anomaly_count, 0) AS anomaly_count,
                COALESCE(m.emergency_count, 0) AS emergency_count,
                COALESCE(m.total_downtime, 0) AS total_downtime_hours,
                COALESCE(m.total_cost, 0) AS total_cost_usd
            FROM {fqn("machine_registry")} r
            LEFT JOIN (
                SELECT machine_id, COUNT(*) AS anomaly_count
                FROM {fqn("machine_telemetry")}
                WHERE anomaly_flag = 'True'
                GROUP BY machine_id
            ) a ON r.machine_id = a.machine_id
            LEFT JOIN (
                SELECT
                    machine_id,
                    SUM(CASE WHEN maintenance_type = 'emergency' THEN 1 ELSE 0 END) AS emergency_count,
                    ROUND(SUM(downtime_hours), 1) AS total_downtime,
                    ROUND(SUM(parts_cost_usd + labor_cost_usd), 2) AS total_cost
                FROM {fqn("maintenance_logs")}
                GROUP BY machine_id
            ) m ON r.machine_id = m.machine_id
            ORDER BY anomaly_count DESC
        """)

        total_machines = len(machines)
        emergency_total = sum(int(float(m.get("emergency_count", 0))) for m in machines)
        avg_downtime = (
            round(sum(float(m.get("total_downtime_hours", 0)) for m in machines) / total_machines, 1)
            if total_machines > 0 else 0
        )

        return {
            "summary": {
                "total_machines": total_machines,
                "emergency_count": emergency_total,
                "avg_downtime_hours": avg_downtime,
            },
            "machines": machines,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/assets/{machine_id}")
async def asset_detail(machine_id: str):
    """Return detail for a single machine: info, recent telemetry, maintenance."""
    try:
        info = await execute_sql(f"""
            SELECT * FROM {fqn("machine_registry")}
            WHERE machine_id = '{machine_id}'
        """)
        if not info:
            raise HTTPException(status_code=404, detail=f"Machine {machine_id} not found")

        recent_telemetry = await execute_sql(f"""
            SELECT timestamp, vibration_mm_s, temperature_c, sound_db,
                   rpm, power_kw, operating_state, anomaly_flag
            FROM {fqn("machine_telemetry")}
            WHERE machine_id = '{machine_id}'
            ORDER BY timestamp DESC
            LIMIT 20
        """)

        recent_maintenance = await execute_sql(f"""
            SELECT log_id, maintenance_type, priority, scheduled_date,
                   technician, component_replaced, failure_mode,
                   downtime_hours, parts_cost_usd, labor_cost_usd, notes
            FROM {fqn("maintenance_logs")}
            WHERE machine_id = '{machine_id}'
            ORDER BY scheduled_date DESC
            LIMIT 10
        """)

        return {
            "machine": info[0],
            "recent_telemetry": recent_telemetry,
            "recent_maintenance": recent_maintenance,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
