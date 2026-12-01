import { ArrowUpRight, KeyRound, Sparkles } from 'lucide-react'
import { SUGGESTED_PROMPTS } from '../systemPrompt'

const WelcomeScreen = ({
  isConnected,
  onOpenApiModal,
  onSelectPrompt,
}) => {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center px-4 py-8 sm:py-12">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/20">
        <Sparkles className="h-7 w-7" />
      </div>

      <h1 className="text-center font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
        Hey! I&apos;m Placement GPT 👋
      </h1>
      <p className="mt-2.5 max-w-xl text-center text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        Your personal AI placement assistant. Ask me anything about aptitude,
        coding, interviews, technical subjects, or company-wise preparation.
      </p>

      {!isConnected && (
        <div className="mt-6 flex w-full flex-col items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/80 p-4 text-center sm:flex-row sm:text-left dark:border-blue-900/50 dark:bg-blue-950/30">
          <div className="flex items-center gap-3">
            <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/15 text-blue-600 sm:flex dark:text-blue-400">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Connect your own AI API key to start chatting
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Supports Google Gemini, OpenAI, and Grok (xAI). Keys stay only
                in temporary browser memory.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenApiModal}
            className="shrink-0 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:from-blue-700 hover:to-indigo-700"
          >
            Connect API Key
          </button>
        </div>
      )}

      <div className="mt-7 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
        {SUGGESTED_PROMPTS.map((item) => (
          <button
            key={item.title}
            type="button"
            onClick={() => onSelectPrompt(item.title)}
            className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/90 dark:hover:border-blue-700"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:bg-zinc-800 dark:text-slate-300">
                {item.category}
              </span>
              <ArrowUpRight className="h-4 w-4 text-slate-400 transition group-hover:text-blue-600 dark:group-hover:text-blue-400" />
            </div>
            <p className="mt-2.5 text-sm font-semibold text-slate-900 dark:text-white">
              {item.title}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {item.subtitle}
            </p>
          </button>
        ))}
      </div>
    </div>
  )
}

export default WelcomeScreen
