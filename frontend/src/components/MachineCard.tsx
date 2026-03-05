import { AlertTriangle } from 'lucide-react'

interface Machine {
  machine_id: string
  machine_type: string
  plant: string
  line: string
  anomaly_count: string
  emergency_count: string
}

export function MachineCard({ machine, onClick }: { machine: Machine; onClick: () => void }) {
  const anomalies = parseInt(machine.anomaly_count) || 0
  const emergencies = parseInt(machine.emergency_count) || 0
  const hasIssues = anomalies > 50 || emergencies > 0

  return (
    <button
      onClick={onClick}
      className="w-full text-left p-3 rounded-lg hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-200 group"
    >
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-900">{machine.machine_id}</span>
            {hasIssues && <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />}
          </div>
          <p className="text-xs text-gray-500 mt-0.5">{machine.machine_type}</p>
        </div>
        <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
          {machine.plant}
        </span>
      </div>
      <div className="flex gap-3 mt-2 text-[11px] text-gray-400">
        <span>{machine.line}</span>
        <span>{anomalies} anomalies</span>
        {emergencies > 0 && <span className="text-red-500">{emergencies} emergency</span>}
      </div>
    </button>
  )
}
