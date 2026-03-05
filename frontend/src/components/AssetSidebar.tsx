import { useState } from 'react'
import { Search, Factory, AlertTriangle, Clock } from 'lucide-react'
import { useApi } from '../hooks/useApi'
import { MachineCard } from './MachineCard'

interface Machine {
  machine_id: string
  machine_type: string
  plant: string
  line: string
  anomaly_count: string
  emergency_count: string
  total_downtime_hours: string
  total_cost_usd: string
}

interface OverviewData {
  summary: {
    total_machines: number
    emergency_count: number
    avg_downtime_hours: number
  }
  machines: Machine[]
}

export function AssetSidebar({ onSelectMachine }: { onSelectMachine: (id: string) => void }) {
  const { data, loading } = useApi<OverviewData>('/api/assets/overview', 30000)
  const [search, setSearch] = useState('')

  const machines = data?.machines ?? []
  const filtered = machines.filter(
    (m) =>
      m.machine_id.toLowerCase().includes(search.toLowerCase()) ||
      m.machine_type.toLowerCase().includes(search.toLowerCase()) ||
      m.plant.toLowerCase().includes(search.toLowerCase())
  )
  const summary = data?.summary

  return (
    <aside className="w-80 bg-white border-r border-gray-200 flex flex-col shrink-0">
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-2 p-3 border-b border-gray-100">
        <div className="flex flex-col items-center p-2 bg-blue-50 rounded-lg">
          <Factory className="w-4 h-4 text-blue-600 mb-1" />
          <span className="text-lg font-bold text-blue-700">{summary?.total_machines ?? '—'}</span>
          <span className="text-[10px] text-blue-600">Machines</span>
        </div>
        <div className="flex flex-col items-center p-2 bg-red-50 rounded-lg">
          <AlertTriangle className="w-4 h-4 text-red-600 mb-1" />
          <span className="text-lg font-bold text-red-700">{summary?.emergency_count ?? '—'}</span>
          <span className="text-[10px] text-red-600">Emergency</span>
        </div>
        <div className="flex flex-col items-center p-2 bg-amber-50 rounded-lg">
          <Clock className="w-4 h-4 text-amber-600 mb-1" />
          <span className="text-lg font-bold text-amber-700">{summary?.avg_downtime_hours ?? '—'}</span>
          <span className="text-[10px] text-amber-600">Avg Downtime</span>
        </div>
      </div>

      {/* Search */}
      <div className="p-3 border-b border-gray-100">
        <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg">
          <Search className="w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search machines..."
            className="flex-1 text-sm bg-transparent outline-none placeholder:text-gray-400"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Machine List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {loading && <p className="text-sm text-gray-400 text-center py-4">Loading assets...</p>}
        {filtered.map((m) => (
          <MachineCard key={m.machine_id} machine={m} onClick={() => onSelectMachine(m.machine_id)} />
        ))}
        {!loading && filtered.length === 0 && (
          <p className="text-sm text-gray-400 text-center py-4">No machines found</p>
        )}
      </div>
    </aside>
  )
}
