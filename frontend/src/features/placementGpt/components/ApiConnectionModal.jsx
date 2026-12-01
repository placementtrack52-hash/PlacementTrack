import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Unplug,
  X,
  AlertCircle,
} from 'lucide-react'
import { CONNECTION_STATUS } from '../adapters/errorUtils'
import { AI_PROVIDERS, PROVIDER_LIST } from '../adapters/providerRegistry'

const ApiConnectionModal = ({
  isOpen,
  onClose,
  connection,
  onConnect,
  onDisconnect,
}) => {
  const [providerId, setProviderId] = useState(connection.providerId || 'gemini')
  const [model, setModel] = useState(
    connection.model || AI_PROVIDERS.gemini.models[0].id,
  )
  const [apiKeyInput, setApiKeyInput] = useState('')
  const [showKey, setShowKey] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setProviderId(connection.providerId || 'gemini')
      setModel(
        connection.model ||
          AI_PROVIDERS[connection.providerId || 'gemini'].models[0].id,
      )
      setApiKeyInput('')
      setShowKey(false)
    }
  }, [isOpen, connection.providerId, connection.model])

  if (!isOpen) return null

  const activeProvider = AI_PROVIDERS[providerId] || AI_PROVIDERS.gemini

  const handleProviderChange = (nextId) => {
    setProviderId(nextId)
    setModel(AI_PROVIDERS[nextId].models[0].id)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const result = await onConnect({
      providerId,
      model,
      apiKey: apiKeyInput,
    })
    if (result?.ok) {
      setApiKeyInput('')
      onClose()
    }
  }

  const handleDisconnect = () => {
    setApiKeyInput('')
    onDisconnect()
  }

  const isConnected = connection.isConnected
  const isValidating = connection.isValidating

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="byok-modal-title"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-950">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200/80 px-6 py-4 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="byok-modal-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                Connect Your AI API Key
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bring Your Own Key (BYOK) • Session Memory Only
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-zinc-900 dark:hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6" autoComplete="off">
          {/* Status Banner */}
          <div
            className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-xs ${
              connection.status === CONNECTION_STATUS.CONNECTED
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
                : connection.status === CONNECTION_STATUS.DISCONNECTED ||
                    connection.status === CONNECTION_STATUS.VALIDATING
                  ? 'border-slate-200 bg-slate-50 text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-slate-300'
                  : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300'
            }`}
          >
            {connection.status === CONNECTION_STATUS.CONNECTED ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : connection.status === CONNECTION_STATUS.VALIDATING ? (
              <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <div>
              <p className="font-semibold">Status: {connection.status}</p>
              <p className="mt-0.5 opacity-90">{connection.statusMessage}</p>
            </div>
          </div>

          {/* Provider Selection */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Select AI Provider
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {PROVIDER_LIST.map((p) => {
                const selected = p.id === providerId
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleProviderChange(p.id)}
                    className={`rounded-2xl border px-3 py-3 text-left transition ${
                      selected
                        ? 'border-blue-600 bg-blue-50/80 text-blue-700 ring-2 ring-blue-600/20 dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-slate-300 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <div className="text-xs font-bold">{p.shortName}</div>
                    <div className="mt-0.5 text-[11px] opacity-75">{p.name}</div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Model Selection */}
          <div>
            <label
              htmlFor="byok-model-select"
              className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
            >
              2. Select Model
            </label>
            <select
              id="byok-model-select"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
            >
              {activeProvider.models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {/* API Key Input */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="byok-api-key-input"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"
              >
                3. Enter Your {activeProvider.shortName} API Key
              </label>
              <a
                href={activeProvider.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Get API Key <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="relative">
              <input
                id="byok-api-key-input"
                name="byok-temp-key"
                type={showKey ? 'text' : 'password'}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder={
                  isConnected && connection.providerId === providerId
                    ? 'Connected (enter a new key to replace)'
                    : activeProvider.keyPlaceholder
                }
                autoComplete="new-password"
                spellCheck={false}
                className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-4 pr-11 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
              >
                {showKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Security & Billing Transparency */}
          <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-xs text-slate-600 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-slate-400">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <p>
                <strong className="text-slate-800 dark:text-slate-200">
                  Zero Persistence Security:
                </strong>{' '}
                Your API key stays only in temporary browser memory and is sent
                directly from your browser to {activeProvider.name}. It is never
                saved in our database, localStorage, sessionStorage, or cookies,
                and clears automatically on page refresh or disconnect.
              </p>
            </div>
            <p className="pl-6 text-[11px] opacity-85">
              {activeProvider.billingNote}
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {isConnected ? (
              <button
                type="button"
                onClick={handleDisconnect}
                className="inline-flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
              >
                <Unplug className="h-4 w-4" />
                Disconnect Key
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-zinc-800 dark:text-slate-300 dark:hover:bg-zinc-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isValidating || !apiKeyInput.trim()}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:from-blue-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isValidating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Validating...
                  </>
                ) : (
                  'Validate & Connect'
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ApiConnectionModal
