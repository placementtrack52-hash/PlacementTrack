import { PLACEMENT_GPT_SYSTEM_PROMPT } from '../systemPrompt.js'
import { CONNECTION_STATUS } from './errorUtils.js'
import { generateGeminiReply, validateGeminiKey } from './geminiAdapter.js'
import { generateOpenAiReply, validateOpenAiKey } from './openaiAdapter.js'
import { generateXaiReply, validateXaiKey } from './xaiAdapter.js'

export const AI_PROVIDERS = {
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    shortName: 'Gemini',
    keyPlaceholder: 'AIza...',
    docsUrl: 'https://aistudio.google.com/apikey',
    billingNote:
      'Uses your Google AI Studio / Gemini API key. Free tier & paid quotas are managed by your Google account.',
    models: [
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Recommended)' },
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
      { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
    ],
    validate: validateGeminiKey,
    generate: generateGeminiReply,
  },
  openai: {
    id: 'openai',
    name: 'OpenAI',
    shortName: 'OpenAI',
    keyPlaceholder: 'sk-...',
    docsUrl: 'https://platform.openai.com/api-keys',
    billingNote:
      'Uses your OpenAI API key. Credits, billing, and rate limits are controlled by your OpenAI account.',
    models: [
      { id: 'gpt-4o-mini', label: 'GPT-4o mini (Recommended)' },
      { id: 'gpt-4o', label: 'GPT-4o' },
      { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini' },
    ],
    validate: validateOpenAiKey,
    generate: generateOpenAiReply,
  },
  xai: {
    id: 'xai',
    name: 'Grok / xAI',
    shortName: 'Grok (xAI)',
    keyPlaceholder: 'xai-...',
    docsUrl: 'https://console.x.ai/',
    billingNote:
      'Uses your xAI API key. Usage credits and billing are managed by your xAI Console account.',
    models: [
      { id: 'grok-3-mini', label: 'Grok 3 Mini (Recommended)' },
      { id: 'grok-3', label: 'Grok 3' },
      { id: 'grok-2-latest', label: 'Grok 2 Latest' },
    ],
    validate: validateXaiKey,
    generate: generateXaiReply,
  },
}

export const PROVIDER_LIST = Object.values(AI_PROVIDERS)

// Keep recent context bounded so long chats remain reliable across all providers
// without ever altering or deleting permanent history in MongoDB.
const MAX_CONTEXT_MESSAGES = 24
const MAX_CONTEXT_CHARS = 24000

export const buildContextMessages = (messages = []) => {
  const recent = messages.slice(-MAX_CONTEXT_MESSAGES)
  const bounded = []
  let totalChars = 0

  for (let i = recent.length - 1; i >= 0; i -= 1) {
    const msg = recent[i]
    if (!msg?.content) continue
    const nextSize = totalChars + msg.content.length
    if (bounded.length > 0 && nextSize > MAX_CONTEXT_CHARS) {
      break
    }
    bounded.unshift({ role: msg.role, content: msg.content })
    totalChars = nextSize
  }

  return bounded
}

export const validateProviderConnection = async ({
  providerId,
  model,
  apiKey,
  signal,
}) => {
  const provider = AI_PROVIDERS[providerId]
  if (!provider) {
    return {
      ok: false,
      status: CONNECTION_STATUS.PROVIDER_ERROR,
      message: 'Unsupported AI provider selected.',
    }
  }

  const trimmedKey = typeof apiKey === 'string' ? apiKey.trim() : ''
  if (!trimmedKey) {
    return {
      ok: false,
      status: CONNECTION_STATUS.INVALID_KEY,
      message: 'Please enter your API key.',
    }
  }

  if (!model || !model.trim()) {
    return {
      ok: false,
      status: CONNECTION_STATUS.MODEL_NOT_AVAILABLE,
      message: 'Please select a model.',
    }
  }

  return provider.validate({
    apiKey: trimmedKey,
    model: model.trim(),
    signal,
  })
}

export const sendPlacementGptCompletion = async ({
  providerId,
  model,
  apiKey,
  messages,
  signal,
}) => {
  const provider = AI_PROVIDERS[providerId]
  if (!provider) {
    return {
      ok: false,
      status: CONNECTION_STATUS.PROVIDER_ERROR,
      message: 'Unsupported AI provider.',
    }
  }

  const contextMessages = buildContextMessages(messages)
  return provider.generate({
    apiKey,
    model,
    systemPrompt: PLACEMENT_GPT_SYSTEM_PROMPT,
    messages: contextMessages,
    signal,
  })
}
