import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import {
  AlertTriangle,
  Bot,
  Check,
  Copy,
  RefreshCw,
  User,
} from 'lucide-react'

const CodeBlock = ({ className, children }) => {
  const [copied, setCopied] = useState(false)
  const match = /language-(\w+)/.exec(className || '')
  const language = match ? match[1] : 'code'
  const codeText = String(children).replace(/\n$/, '')

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeText)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore clipboard failures
    }
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-900 text-slate-100 dark:border-zinc-700">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/70 px-3.5 py-1.5 text-[11px] font-medium text-slate-400">
        <span className="uppercase tracking-wider">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 text-xs leading-relaxed">
        <code>{codeText}</code>
      </pre>
    </div>
  )
}

const ChatMessage = ({ message, onRetryGeneration, onRetrySave }) => {
  const [copied, setCopied] = useState(false)
  const isUser = message.role === 'user'

  const handleCopyResponse = async () => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore
    }
  }

  return (
    <div
      className={`flex gap-3 sm:gap-4 ${
        isUser ? 'justify-end' : 'justify-start'
      }`}
    >
      {!isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div
        className={`group max-w-[88%] sm:max-w-[78%] ${
          isUser ? 'order-1' : ''
        }`}
      >
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
            isUser
              ? 'rounded-tr-sm bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
              : message.isError
                ? 'rounded-tl-sm border border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200'
                : 'rounded-tl-sm border border-slate-200/80 bg-white text-slate-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-slate-100'
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          ) : (
            <div className="prose prose-sm max-w-none break-words dark:prose-invert prose-p:my-1.5 prose-ul:my-1.5 prose-ol:my-1.5 prose-li:my-0.5 prose-headings:my-2 prose-pre:m-0 prose-pre:bg-transparent prose-pre:p-0">
              <ReactMarkdown
                components={{
                  code({ inline, className, children, ...props }) {
                    const hasLang = /language-(\w+)/.test(className || '')
                    const isMultiline = String(children).includes('\n')
                    if (!inline && (hasLang || isMultiline)) {
                      return (
                        <CodeBlock className={className}>{children}</CodeBlock>
                      )
                    }
                    return (
                      <code
                        className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-blue-700 dark:bg-zinc-800 dark:text-blue-300"
                        {...props}
                      >
                        {children}
                      </code>
                    )
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>

        {/* Save Failure Banner */}
        {message.saveFailed && (
          <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              Could not save this message to your account history.
            </span>
            {onRetrySave && (
              <button
                type="button"
                onClick={() => onRetrySave(message)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 font-semibold text-white hover:bg-amber-700"
              >
                <RefreshCw className="h-3 w-3" />
                Retry Save
              </button>
            )}
          </div>
        )}

        {/* Action Row for Assistant Messages */}
        {!isUser && (
          <div className="mt-1.5 flex items-center gap-2 px-1 text-[11px] text-slate-400 dark:text-slate-500">
            {!message.isError && (
              <button
                type="button"
                onClick={handleCopyResponse}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 transition hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-zinc-800 dark:hover:text-slate-200"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-500" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy response
                  </>
                )}
              </button>
            )}

            {message.isError && onRetryGeneration && (
              <button
                type="button"
                onClick={() => onRetryGeneration(message)}
                className="inline-flex items-center gap-1 rounded-md bg-rose-600/10 px-2 py-0.5 font-semibold text-rose-600 transition hover:bg-rose-600/20 dark:text-rose-400"
              >
                <RefreshCw className="h-3 w-3" />
                Retry
              </button>
            )}

            {message.model && !message.isError && (
              <span className="ml-auto opacity-75">{message.model}</span>
            )}
          </div>
        )}
      </div>

      {isUser && (
        <div className="order-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700 dark:bg-zinc-800 dark:text-slate-200">
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  )
}

export default ChatMessage
