import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Bot,
  KeyRound,
  Loader2,
  Menu,
  Moon,
  Send,
  Sparkles,
  Sun,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useUI } from '../context/UIContext'
import { placementGptApi } from '../services/api'
import { CONNECTION_STATUS } from '../features/placementGpt/adapters/errorUtils'
import {
  AI_PROVIDERS,
  sendPlacementGptCompletion,
} from '../features/placementGpt/adapters/providerRegistry'
import { usePlacementGptKey } from '../features/placementGpt/usePlacementGptKey'
import ApiConnectionModal from '../features/placementGpt/components/ApiConnectionModal'
import ChatMessage from '../features/placementGpt/components/ChatMessage'
import ChatSidebar from '../features/placementGpt/components/ChatSidebar'
import WelcomeScreen from '../features/placementGpt/components/WelcomeScreen'

const buildAutoTitle = (text) => {
  const cleaned = text.trim().replace(/\s+/g, ' ')
  if (cleaned.length <= 56) return cleaned
  return `${cleaned.slice(0, 53)}...`
}

const PlacementGptPage = () => {
  const { user } = useAuth()
  const { isDark, toggleTheme } = useUI()
  const { connection, connect, disconnect, updateStatusOnRuntimeError } =
    usePlacementGptKey(user?.id)

  const [conversations, setConversations] = useState([])
  const [isLoadingList, setIsLoadingList] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  const [activeConversationId, setActiveConversationId] = useState(null)
  const [messages, setMessages] = useState([])
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)

  const [input, setInput] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [historyError, setHistoryError] = useState('')

  const [isApiModalOpen, setIsApiModalOpen] = useState(false)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [pendingPrompt, setPendingPrompt] = useState('')

  const messagesEndRef = useRef(null)
  const textareaRef = useRef(null)

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, isGenerating, scrollToBottom])

  const loadConversations = useCallback(async (query = '') => {
    setIsLoadingList(true)
    setHistoryError('')
    try {
      const data = await placementGptApi.listConversations(query)
      setConversations(data.conversations ?? [])
    } catch (error) {
      setHistoryError(
        error?.message || 'Failed to load your saved conversations.',
      )
    } finally {
      setIsLoadingList(false)
    }
  }, [])

  // Debounced conversation list fetch when user or search changes
  useEffect(() => {
    if (!user?.id) return
    const timer = setTimeout(() => {
      loadConversations(searchQuery)
    }, 200)
    return () => clearTimeout(timer)
  }, [user?.id, searchQuery, loadConversations])

  const handleSelectConversation = async (id) => {
    if (id === activeConversationId) return
    setActiveConversationId(id)
    setIsLoadingMessages(true)
    setHistoryError('')
    try {
      const data = await placementGptApi.getConversation(id)
      setMessages(data.messages ?? [])
    } catch (error) {
      setHistoryError(
        error?.message || 'Failed to load conversation messages.',
      )
      setMessages([])
    } finally {
      setIsLoadingMessages(false)
    }
  }

  const handleNewChat = () => {
    setActiveConversationId(null)
    setMessages([])
    setHistoryError('')
    textareaRef.current?.focus()
  }

  const handleRenameConversation = async (id, title) => {
    try {
      const { conversation } = await placementGptApi.renameConversation(
        id,
        title,
      )
      setConversations((prev) =>
        prev.map((c) => (c._id === id ? conversation : c)),
      )
    } catch (error) {
      setHistoryError(error?.message || 'Failed to rename conversation.')
    }
  }

  const handleDeleteConversation = async (id) => {
    try {
      await placementGptApi.deleteConversation(id)
      setConversations((prev) => prev.filter((c) => c._id !== id))
      if (activeConversationId === id) {
        setActiveConversationId(null)
        setMessages([])
      }
    } catch (error) {
      setHistoryError(error?.message || 'Failed to delete conversation.')
    }
  }

  const upsertConversationInList = (conv) => {
    if (!conv?._id) return
    setConversations((prev) => {
      const filtered = prev.filter((c) => c._id !== conv._id)
      return [conv, ...filtered]
    })
  }

  const sendMessageFlow = useCallback(
    async (rawText, overrideConnection = null) => {
      const text = rawText.trim()
      if (!text || isGenerating) return

      const activeConn = overrideConnection || connection
      if (!activeConn.isConnected || !activeConn.apiKey) {
        setPendingPrompt(text)
        setIsApiModalOpen(true)
        return
      }

      setHistoryError('')
      setInput('')
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto'
      }

      let convId = activeConversationId
      const autoTitle = buildAutoTitle(text)

      // 1. Ensure conversation exists in DB
      if (!convId) {
        try {
          const { conversation } =
            await placementGptApi.createConversation(autoTitle)
          convId = conversation._id
          setActiveConversationId(convId)
          upsertConversationInList(conversation)
        } catch (error) {
          setHistoryError(
            error?.message ||
              'Could not create a new conversation in the database.',
          )
          return
        }
      }

      // 2. Save user message to DB first
      const tempUserId = `temp-user-${Date.now()}`
      const optimisticUserMsg = {
        _id: tempUserId,
        role: 'user',
        content: text,
        createdAt: new Date().toISOString(),
      }
      const nextHistory = [...messages, optimisticUserMsg]
      setMessages(nextHistory)

      try {
        const { message: savedUserMsg, conversation: updatedConv } =
          await placementGptApi.saveMessage(convId, {
            role: 'user',
            content: text,
            autoTitle,
          })
        upsertConversationInList(updatedConv)
        setMessages((prev) =>
          prev.map((m) => (m._id === tempUserId ? savedUserMsg : m)),
        )
      } catch (error) {
        setMessages((prev) =>
          prev.map((m) =>
            m._id === tempUserId ? { ...m, saveFailed: true, convId } : m,
          ),
        )
        setHistoryError(
          error?.message ||
            'Warning: Your message could not be saved to the database.',
        )
      }

      // 3. Call student's selected AI provider directly from browser
      setIsGenerating(true)
      const aiResult = await sendPlacementGptCompletion({
        providerId: activeConn.providerId,
        model: activeConn.model,
        apiKey: activeConn.apiKey,
        messages: nextHistory.filter((m) => !m.isError),
      })
      setIsGenerating(false)

      if (!aiResult.ok) {
        if (
          aiResult.status === CONNECTION_STATUS.INVALID_KEY ||
          aiResult.status === CONNECTION_STATUS.QUOTA_EXCEEDED ||
          aiResult.status === CONNECTION_STATUS.MODEL_NOT_AVAILABLE
        ) {
          updateStatusOnRuntimeError(aiResult.status, aiResult.message)
        }

        const errBubble = {
          _id: `err-${Date.now()}`,
          role: 'assistant',
          content: aiResult.message || 'Failed to generate a response.',
          isError: true,
          retryPrompt: text,
          createdAt: new Date().toISOString(),
        }
        setMessages((prev) => [...prev, errBubble])
        return
      }

      // 4. Permanently save assistant response in DB
      const tempBotId = `temp-bot-${Date.now()}`
      const optimisticBotMsg = {
        _id: tempBotId,
        role: 'assistant',
        content: aiResult.text,
        provider: activeConn.providerId,
        model: activeConn.model,
        convId,
        createdAt: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, optimisticBotMsg])

      try {
        const { message: savedBotMsg, conversation: updatedConv } =
          await placementGptApi.saveMessage(convId, {
            role: 'assistant',
            content: aiResult.text,
            provider: activeConn.providerId,
            model: activeConn.model,
            autoTitle,
          })
        upsertConversationInList(updatedConv)
        setMessages((prev) =>
          prev.map((m) => (m._id === tempBotId ? savedBotMsg : m)),
        )
      } catch {
        setMessages((prev) =>
          prev.map((m) =>
            m._id === tempBotId ? { ...m, saveFailed: true, convId } : m,
          ),
        )
      }
    },
    [
      activeConversationId,
      connection,
      isGenerating,
      messages,
      updateStatusOnRuntimeError,
    ],
  )

  const handleRetryGeneration = (errorMessage) => {
    if (!errorMessage?.retryPrompt || isGenerating) return
    setMessages((prev) => prev.filter((m) => m._id !== errorMessage._id))
    sendMessageFlow(errorMessage.retryPrompt)
  }

  const handleRetrySave = async (failedMessage) => {
    const targetConvId = failedMessage.convId || activeConversationId
    if (!targetConvId) return
    try {
      const { message: savedMsg, conversation: updatedConv } =
        await placementGptApi.saveMessage(targetConvId, {
          role: failedMessage.role,
          content: failedMessage.content,
          provider: failedMessage.provider,
          model: failedMessage.model,
        })
      upsertConversationInList(updatedConv)
      setMessages((prev) =>
        prev.map((m) => (m._id === failedMessage._id ? savedMsg : m)),
      )
      setHistoryError('')
    } catch (error) {
      setHistoryError(
        error?.message || 'Retry save failed. Please check your connection.',
      )
    }
  }

  const handleConnectWithPending = async (credentials) => {
    const result = await connect(credentials)
    if (result?.ok && pendingPrompt) {
      const promptToRun = pendingPrompt
      setPendingPrompt('')
      await sendMessageFlow(promptToRun, {
        providerId: credentials.providerId,
        model: credentials.model,
        apiKey: credentials.apiKey.trim(),
        isConnected: true,
      })
    }
    return result
  }

  const handleTextareaChange = (e) => {
    setInput(e.target.value)
    e.target.style.height = 'auto'
    e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessageFlow(input)
    }
  }

  const activeProviderMeta = AI_PROVIDERS[connection.providerId]

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-100 text-slate-900 dark:bg-black dark:text-white">
      {/* Sidebar */}
      <ChatSidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        onRenameConversation={handleRenameConversation}
        onDeleteConversation={handleDeleteConversation}
        isLoading={isLoadingList}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Chat Panel */}
      <div className="flex flex-1 flex-col overflow-hidden bg-white dark:bg-zinc-950">
        {/* Top Header */}
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90 sm:px-6">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-zinc-800 dark:text-slate-300 dark:hover:bg-zinc-900 lg:hidden"
              aria-label="Open chat history"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-zinc-800 dark:text-slate-300 dark:hover:bg-zinc-900"
              title="Back to Placement Track Dashboard"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>

            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h1 className="font-display text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                  Placement GPT
                </h1>
                <p className="hidden text-[11px] text-slate-500 dark:text-slate-400 sm:block">
                  Your Personal AI Placement Assistant
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Connection Status Button */}
            <button
              type="button"
              onClick={() => setIsApiModalOpen(true)}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                connection.isConnected
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  connection.isConnected ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden md:inline">
                {connection.isConnected
                  ? `${activeProviderMeta?.shortName} • ${connection.model}`
                  : connection.status}
              </span>
              <span className="md:hidden">
                {connection.isConnected ? 'Connected' : 'Connect Key'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-zinc-800 dark:text-slate-300 dark:hover:bg-zinc-900"
              aria-label="Toggle theme"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        {/* Error Banner */}
        {historyError && (
          <div className="flex items-center justify-between gap-3 border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200 sm:px-6">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {historyError}
            </span>
            <button
              type="button"
              onClick={() => setHistoryError('')}
              className="font-semibold hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Chat Messages / Welcome */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          {isLoadingMessages ? (
            <div className="flex h-full items-center justify-center">
              <div className="flex items-center gap-2.5 text-sm text-slate-500 dark:text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                Loading conversation...
              </div>
            </div>
          ) : messages.length === 0 ? (
            <WelcomeScreen
              isConnected={connection.isConnected}
              onOpenApiModal={() => setIsApiModalOpen(true)}
              onSelectPrompt={(prompt) => sendMessageFlow(prompt)}
            />
          ) : (
            <div className="mx-auto max-w-3xl space-y-5">
              {messages.map((msg) => (
                <ChatMessage
                  key={msg._id}
                  message={msg}
                  onRetryGeneration={handleRetryGeneration}
                  onRetrySave={handleRetrySave}
                />
              ))}

              {isGenerating && (
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="rounded-2xl rounded-tl-sm border border-slate-200/80 bg-white px-4 py-3 text-sm text-slate-500 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 dark:text-slate-400">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                      Placement GPT is thinking...
                    </span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="shrink-0 border-t border-slate-200/80 bg-white/95 px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950/95 sm:px-6 sm:py-4">
          <div className="mx-auto max-w-3xl">
            <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-2 transition focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:focus-within:bg-zinc-900">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={handleTextareaChange}
                onKeyDown={handleKeyDown}
                disabled={isGenerating}
                placeholder={
                  connection.isConnected
                    ? 'Ask Placement GPT about aptitude, coding, interviews, or companies...'
                    : 'Connect your API key to start chatting, or type a question...'
                }
                className="max-h-40 flex-1 resize-none bg-transparent px-2.5 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 disabled:opacity-60 dark:text-white dark:placeholder:text-slate-500"
              />
              <button
                type="button"
                onClick={() => sendMessageFlow(input)}
                disabled={isGenerating || !input.trim()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm transition hover:from-blue-700 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-45"
                aria-label="Send message"
              >
                {isGenerating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-400 dark:text-slate-500">
              <span>
                Enter to send • Shift+Enter for new line • Chat history is saved
                to your account
              </span>
              <button
                type="button"
                onClick={() => setIsApiModalOpen(true)}
                className="font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                {connection.isConnected
                  ? 'Change / Disconnect API Key'
                  : 'Connect API Key'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* BYOK Connection Modal */}
      <ApiConnectionModal
        isOpen={isApiModalOpen}
        onClose={() => {
          setIsApiModalOpen(false)
          setPendingPrompt('')
        }}
        connection={connection}
        onConnect={handleConnectWithPending}
        onDisconnect={disconnect}
      />
    </div>
  )
}

export default PlacementGptPage
