import { useState } from 'react'
import { Wrench } from 'lucide-react'
import { AssetSidebar } from './components/AssetSidebar'
import { ChatPanel } from './components/ChatPanel'

export default function App() {
  const [chatPrompt, setChatPrompt] = useState('')

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <header className="flex items-center gap-3 px-6 py-3 bg-white border-b border-gray-200 shrink-0">
        <div className="flex items-center justify-center w-9 h-9 bg-orange-100 rounded-lg">
          <Wrench className="w-5 h-5 text-orange-600" />
        </div>
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Maintenance Control Tower</h1>
          <p className="text-xs text-gray-500">Chat with your asset data to generate recovery and repair plans</p>
        </div>
      </header>

      {/* Body */}
      <div className="flex flex-1 min-h-0">
        <AssetSidebar onSelectMachine={(id) => setChatPrompt(`Tell me about machine ${id} — show its recent telemetry and maintenance history.`)} />
        <ChatPanel externalPrompt={chatPrompt} onPromptConsumed={() => setChatPrompt('')} />
      </div>
    </div>
  )
}
