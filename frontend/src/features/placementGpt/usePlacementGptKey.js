import { useCallback, useEffect, useRef, useState } from 'react'
import { CONNECTION_STATUS } from './adapters/errorUtils'
import {
  AI_PROVIDERS,
  validateProviderConnection,
} from './adapters/providerRegistry'

const INITIAL_STATE = {
  providerId: 'gemini',
  model: AI_PROVIDERS.gemini.models[0].id,
  apiKey: '',
  status: CONNECTION_STATUS.DISCONNECTED,
  statusMessage: 'Not connected. Enter your own API key to start chatting.',
  isConnected: false,
  isValidating: false,
}

/**
 * Strictly in-memory BYOK key lifecycle hook.
 * NEVER persists the API key to localStorage, sessionStorage, cookies,
 * IndexedDB, URL params, logs, or any backend database.
 */
export const usePlacementGptKey = (authenticatedUserId) => {
  const [connection, setConnection] = useState(INITIAL_STATE)
  const abortRef = useRef(null)

  const clearKeyFromMemory = useCallback((reasonMessage) => {
    if (abortRef.current) {
      abortRef.current.abort()
      abortRef.current = null
    }
    setConnection((prev) => ({
      ...prev,
      apiKey: '',
      status: CONNECTION_STATUS.DISCONNECTED,
      statusMessage:
        reasonMessage ||
        'Disconnected. Your API key has been cleared from memory.',
      isConnected: false,
      isValidating: false,
    }))
  }, [])

  // Clear key whenever the authenticated user changes or logs out.
  useEffect(() => {
    clearKeyFromMemory(
      'Not connected. Enter your own API key to start chatting.',
    )
  }, [authenticatedUserId, clearKeyFromMemory])

  // Clear key on page unload / component unmount.
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (abortRef.current) {
        abortRef.current.abort()
      }
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      if (abortRef.current) {
        abortRef.current.abort()
      }
      setConnection(INITIAL_STATE)
    }
  }, [])

  const connect = useCallback(async ({ providerId, model, apiKey }) => {
    if (abortRef.current) {
      abortRef.current.abort()
    }
    const controller = new AbortController()
    abortRef.current = controller

    const trimmedKey = typeof apiKey === 'string' ? apiKey.trim() : ''
    const resolvedProvider = AI_PROVIDERS[providerId] ? providerId : 'gemini'
    const resolvedModel =
      model?.trim() || AI_PROVIDERS[resolvedProvider].models[0].id

    setConnection({
      providerId: resolvedProvider,
      model: resolvedModel,
      apiKey: '',
      status: CONNECTION_STATUS.VALIDATING,
      statusMessage: `Validating ${AI_PROVIDERS[resolvedProvider].name} key...`,
      isConnected: false,
      isValidating: true,
    })

    const result = await validateProviderConnection({
      providerId: resolvedProvider,
      model: resolvedModel,
      apiKey: trimmedKey,
      signal: controller.signal,
    })

    if (controller.signal.aborted) {
      return { ok: false, status: CONNECTION_STATUS.DISCONNECTED }
    }

    if (result.ok) {
      setConnection({
        providerId: resolvedProvider,
        model: resolvedModel,
        apiKey: trimmedKey,
        status: CONNECTION_STATUS.CONNECTED,
        statusMessage: result.message,
        isConnected: true,
        isValidating: false,
      })
    } else {
      setConnection({
        providerId: resolvedProvider,
        model: resolvedModel,
        apiKey: '',
        status: result.status,
        statusMessage: result.message,
        isConnected: false,
        isValidating: false,
      })
    }

    return result
  }, [])

  const updateStatusOnRuntimeError = useCallback((status, message) => {
    setConnection((prev) => ({
      ...prev,
      status,
      statusMessage: message,
      // If key became invalid or quota exhausted, mark disconnected or keep status clear
      isConnected:
        status === CONNECTION_STATUS.INVALID_KEY ? false : prev.isConnected,
      apiKey: status === CONNECTION_STATUS.INVALID_KEY ? '' : prev.apiKey,
    }))
  }, [])

  return {
    connection,
    connect,
    disconnect: () => clearKeyFromMemory(),
    updateStatusOnRuntimeError,
  }
}
