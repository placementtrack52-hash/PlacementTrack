import {
  classifyNetworkError,
  classifyProviderHttpError,
  CONNECTION_STATUS,
} from './errorUtils.js'

const OPENAI_CHAT_URL = 'https://api.openai.com/v1/chat/completions'

export const validateOpenAiKey = async ({ apiKey, model, signal }) => {
  try {
    const response = await fetch(OPENAI_CHAT_URL, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: 'Hi' }],
        max_completion_tokens: 5,
      }),
    })

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      return {
        ok: false,
        ...classifyProviderHttpError({
          status: response.status,
          rawMessage: data?.error?.message,
          apiKey,
        }),
      }
    }

    if (!Array.isArray(data?.choices)) {
      return {
        ok: false,
        status: CONNECTION_STATUS.PROVIDER_ERROR,
        message: 'Unexpected response format from OpenAI API.',
      }
    }

    return {
      ok: true,
      status: CONNECTION_STATUS.CONNECTED,
      message: 'Connected to OpenAI.',
    }
  } catch (error) {
    return {
      ok: false,
      ...classifyNetworkError(error, apiKey),
    }
  }
}

export const generateOpenAiReply = async ({
  apiKey,
  model,
  systemPrompt,
  messages,
  signal,
}) => {
  try {
    const response = await fetch(OPENAI_CHAT_URL, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages.map((m) => ({ role: m.role, content: m.content })),
        ],
        temperature: 0.6,
        max_completion_tokens: 2048,
      }),
    })

    const data = await response.json().catch(() => null)

    if (!response.ok) {
      return {
        ok: false,
        ...classifyProviderHttpError({
          status: response.status,
          rawMessage: data?.error?.message,
          apiKey,
        }),
      }
    }

    const text = data?.choices?.[0]?.message?.content?.trim() ?? ''
    if (!text) {
      return {
        ok: false,
        status: CONNECTION_STATUS.PROVIDER_ERROR,
        message: 'OpenAI returned an empty response.',
      }
    }

    return { ok: true, text }
  } catch (error) {
    return {
      ok: false,
      ...classifyNetworkError(error, apiKey),
    }
  }
}
