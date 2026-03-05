import { useState } from 'react'
import { ChevronDown, ChevronRight, Database, AlertCircle } from 'lucide-react'

interface ToolCall {
  success: boolean
  sql: string
  purpose: string
  row_count: number
  rows: Record<string, string>[]
  error?: string
}

const MAX_VISIBLE_ROWS = 20

export function DataTable({ toolCall }: { toolCall: ToolCall }) {
  const [expanded, setExpanded] = useState(false)
  const { success, sql, purpose, row_count, rows, error } = toolCall

  if (!success) {
    return (
      <div className="flex items-center gap-2 text-sm text-red-500 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mx-9">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>Query failed: {error}</span>
      </div>
    )
  }

  if (rows.length === 0) return null

  const columns = Object.keys(rows[0])
  const visibleRows = rows.slice(0, MAX_VISIBLE_ROWS)

  return (
    <div className="mx-9 border border-gray-200 rounded-lg overflow-hidden bg-white text-xs">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 w-full px-3 py-2 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
      >
        {expanded ? (
          <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
        )}
        <Database className="w-3.5 h-3.5 text-blue-500" />
        <span className="text-gray-700 font-medium truncate flex-1">{purpose}</span>
        <span className="text-gray-400 shrink-0">{row_count} rows</span>
      </button>

      {expanded && (
        <>
          {/* SQL */}
          <div className="px-3 py-2 bg-gray-900 text-gray-300 font-mono text-[11px] overflow-x-auto">
            {sql}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-y border-gray-200">
                  {columns.map((col) => (
                    <th key={col} className="px-3 py-1.5 text-left font-medium text-gray-600 whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row, i) => (
                  <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                    {columns.map((col) => (
                      <td key={col} className="px-3 py-1.5 text-gray-700 whitespace-nowrap max-w-[200px] truncate">
                        {row[col] ?? ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          {row_count > MAX_VISIBLE_ROWS && (
            <div className="px-3 py-1.5 bg-gray-50 text-gray-400 text-center border-t border-gray-200">
              Showing {MAX_VISIBLE_ROWS} of {row_count} rows
            </div>
          )}
        </>
      )}
    </div>
  )
}
