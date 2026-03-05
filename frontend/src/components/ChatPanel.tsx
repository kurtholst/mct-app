import { useState, useEffect, useRef } from 'react'
import { ChatInput } from './ChatInput'
import { ChatMessage } from './ChatMessage'
import { DataTable } from './DataTable'
import { MessageSquare } from 'lucide-react'

interface ToolCall {
  success: boolean
  sql: string
  purpose: string
  row_count: number
  rows: Record<string, string>[]
  error?: string
}

interface Message {
  role: 'user' | 'assistant'
  content: string
  toolCalls?: ToolCall[]
}

interface ChatResponse {
  session_id: string
  response: string
  tool_calls: ToolCall[]
}

export function ChatPanel({
  externalPrompt,
  onPromptConsumed,
}: {
  externalPrompt: string
  onPromptConsumed: () => void
}) {
  const [messages, setMessages] = useState<Message[]>([])
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  useEffect(() => {
    if (externalPrompt) {
      sendMessage(externalPrompt)
      onPromptConsumed()
    }
  }, [externalPrompt])

  async function sendMessage(text: string) {
    const userMsg: Message = { role: 'user', content: text }
    setMessages((prev) => [...prev, userMsg])
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, session_id: sessionId }),
      })

      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)

      const data: ChatResponse = await res.json()
      setSessionId(data.session_id)

      const assistantMsg: Message = {
        role: 'assistant',
        content: data.response,
        toolCalls: data.tool_calls.length > 0 ? data.tool_calls : undefined,
      }
      setMessages((prev) => [...prev, assistantMsg])
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `Error: ${e.message}` },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex-1 flex flex-col min-w-0">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <MessageSquare className="w-12 h-12 mb-3 text-gray-300" />
            <p className="text-lg font-medium">Ask me about your assets</p>
            <p className="text-sm mt-1">I can query machine data, telemetry, and maintenance history</p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i}>
            {msg.role === 'assistant' && msg.toolCalls && (
              <div className="space-y-2 mb-3">
                {msg.toolCalls.map((tc, j) => (
                  <DataTable key={j} toolCall={tc} />
                ))}
              </div>
            )}
            <ChatMessage role={msg.role} content={msg.content} />
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-gray-400 text-sm">
            <div className="flex gap-1">
              <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
            Querying data and thinking...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <ChatInput onSend={sendMessage} disabled={loading} />
    </div>
  )
}
