import { useState } from 'react'
import { isToday, isYesterday, subDays, isAfter } from 'date-fns'
import {
  Check,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'

const groupConversationsByDate = (conversations = []) => {
  const sevenDaysAgo = subDays(new Date(), 7)
  const groups = {
    Today: [],
    Yesterday: [],
    'Previous 7 Days': [],
    Older: [],
  }

  for (const conv of conversations) {
    const date = new Date(conv.updatedAt || conv.createdAt)
    if (isToday(date)) {
      groups.Today.push(conv)
    } else if (isYesterday(date)) {
      groups.Yesterday.push(conv)
    } else if (isAfter(date, sevenDaysAgo)) {
      groups['Previous 7 Days'].push(conv)
    } else {
      groups.Older.push(conv)
    }
  }

  return Object.entries(groups).filter(([, items]) => items.length > 0)
}

const ChatSidebar = ({
  conversations,
  activeConversationId,
  searchQuery,
  onSearchChange,
  onSelectConversation,
  onNewChat,
  onRenameConversation,
  onDeleteConversation,
  isLoading,
  isOpenMobile,
  onCloseMobile,
}) => {
  const [editingId, setEditingId] = useState(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const grouped = groupConversationsByDate(conversations)

  const startRename = (e, conv) => {
    e.stopPropagation()
    setConfirmDeleteId(null)
    setEditingId(conv._id)
    setEditingTitle(conv.title)
  }

  const submitRename = async (e, id) => {
    e.stopPropagation()
    e.preventDefault()
    if (!editingTitle.trim()) return
    await onRenameConversation(id, editingTitle.trim())
    setEditingId(null)
  }

  const handleDelete = async (e, id) => {
    e.stopPropagation()
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id)
      return
    }
    setConfirmDeleteId(null)
    await onDeleteConversation(id)
  }

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-slate-200/80 bg-slate-50/90 dark:border-zinc-800 dark:bg-zinc-950">
      {/* Top New Chat + Mobile Close */}
      <div className="flex items-center gap-2 border-b border-slate-200/80 p-3 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => {
            onNewChat()
            onCloseMobile?.()
          }}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-blue-700 hover:to-indigo-700"
        >
          <Plus className="h-4 w-4" />
          New Chat
        </button>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-zinc-900 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Search */}
      <div className="p-3 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search conversations..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-xs text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
        {isLoading ? (
          <div className="space-y-2.5 px-1 pt-2">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-9 animate-pulse rounded-xl bg-slate-200/70 dark:bg-zinc-900"
              />
            ))}
          </div>
        ) : grouped.length === 0 ? (
          <div className="px-2 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            {searchQuery
              ? 'No matching conversations found.'
              : 'No saved conversations yet. Start a chat!'}
          </div>
        ) : (
          grouped.map(([label, items]) => (
            <div key={label}>
              <h3 className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {label}
              </h3>
              <div className="space-y-1">
                {items.map((conv) => {
                  const isActive = conv._id === activeConversationId
                  const isEditing = editingId === conv._id
                  const isConfirmingDelete = confirmDeleteId === conv._id

                  return (
                    <div
                      key={conv._id}
                      onClick={() => {
                        if (!isEditing) {
                          onSelectConversation(conv._id)
                          onCloseMobile?.()
                        }
                      }}
                      className={`group flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-xs transition ${
                        isActive
                          ? 'bg-blue-600/10 font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                          : 'text-slate-700 hover:bg-slate-200/60 dark:text-slate-300 dark:hover:bg-zinc-900'
                      }`}
                    >
                      <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-70" />

                      {isEditing ? (
                        <form
                          onSubmit={(e) => submitRename(e, conv._id)}
                          onClick={(e) => e.stopPropagation()}
                          className="flex flex-1 items-center gap-1"
                        >
                          <input
                            type="text"
                            value={editingTitle}
                            onChange={(e) => setEditingTitle(e.target.value)}
                            autoFocus
                            className="w-full rounded-lg border border-blue-400 bg-white px-2 py-1 text-xs text-slate-900 outline-none dark:bg-zinc-800 dark:text-white"
                          />
                          <button
                            type="submit"
                            className="rounded p-1 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950"
                            aria-label="Save title"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-zinc-800"
                            aria-label="Cancel rename"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </form>
                      ) : (
                        <>
                          <span className="flex-1 truncate">{conv.title}</span>
                          <div
                            className={`flex items-center gap-0.5 ${
                              isActive || isConfirmingDelete
                                ? 'opacity-100'
                                : 'opacity-0 group-hover:opacity-100'
                            } transition-opacity`}
                          >
                            <button
                              type="button"
                              onClick={(e) => startRename(e, conv)}
                              className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-zinc-800 dark:hover:text-white"
                              title="Rename"
                              aria-label="Rename conversation"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDelete(e, conv._id)}
                              onMouseLeave={() => {
                                if (isConfirmingDelete) setConfirmDeleteId(null)
                              }}
                              className={`rounded p-1 transition ${
                                isConfirmingDelete
                                  ? 'bg-rose-600 text-white'
                                  : 'text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950 dark:hover:text-rose-400'
                              }`}
                              title={
                                isConfirmingDelete
                                  ? 'Click again to confirm delete'
                                  : 'Delete'
                              }
                              aria-label="Delete conversation"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden h-full w-72 shrink-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  )
}

export default ChatSidebar
