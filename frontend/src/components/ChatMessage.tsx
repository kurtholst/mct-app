import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { User, Bot } from 'lucide-react'

export function ChatMessage({ role, content }: { role: 'user' | 'assistant'; content: string }) {
  if (role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="flex items-start gap-2 max-w-[75%]">
          <div className="bg-blue-600 text-white px-4 py-2.5 rounded-2xl rounded-br-md text-sm">
            {content}
          </div>
          <div className="flex items-center justify-center w-7 h-7 rounded-full bg-blue-100 shrink-0 mt-0.5">
            <User className="w-4 h-4 text-blue-600" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex justify-start">
      <div className="flex items-start gap-2 max-w-[85%]">
        <div className="flex items-center justify-center w-7 h-7 rounded-full bg-orange-100 shrink-0 mt-0.5">
          <Bot className="w-4 h-4 text-orange-600" />
        </div>
        <div className="bg-white border border-gray-200 px-4 py-2.5 rounded-2xl rounded-bl-md text-sm prose prose-sm max-w-none prose-table:text-xs prose-th:px-2 prose-th:py-1 prose-td:px-2 prose-td:py-1">
          <Markdown remarkPlugins={[remarkGfm]}>{content}</Markdown>
        </div>
      </div>
    </div>
  )
}
