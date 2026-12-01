import {
  classifyNetworkError,
  classifyProviderHttpError,
  CONNECTION_STATUS,
} from './errorUtils.js'

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models'

const buildGeminiContents = (messages) =>
  messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }))

export const validateGeminiKey = async ({ apiKey, model, signal }) => {
  try {
    const response = await fetch(
      `${GEMINI_BASE_URL}/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Hi' }] }],
          generationConfig: {
            maxOutputTokens: 1,
          },
        }),
      },
    )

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

    if (!data || (!Array.isArray(data.candidates) && !data.promptFeedback)) {
      return {
        ok: false,
        status: CONNECTION_STATUS.PROVIDER_ERROR,
        message: 'Unexpected response format from Gemini API.',
      }
    }

    return {
      ok: true,
      status: CONNECTION_STATUS.CONNECTED,
      message: 'Connected to Google Gemini.',
    }
  } catch (error) {
    return {
      ok: false,
      ...classifyNetworkError(error, apiKey),
    }
  }
}

export const generateGeminiReply = async ({
  apiKey,
  model,
  systemPrompt,
  messages,
  signal,
}) => {
  try {
    const response = await fetch(
      `${GEMINI_BASE_URL}/${encodeURIComponent(model)}:generateContent`,
      {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          contents: buildGeminiContents(messages),
          generationConfig: {
            temperature: 0.6,
            maxOutputTokens: 2048,
          },
        }),
      },
    )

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

    const parts = data?.candidates?.[0]?.content?.parts
    const text = Array.isArray(parts)
      ? parts.map((p) => p?.text ?? '').join('').trim()
      : ''

    if (!text) {
      const finishReason = data?.candidates?.[0]?.finishReason
      return {
        ok: false,
        status: CONNECTION_STATUS.PROVIDER_ERROR,
        message: finishReason
          ? `Gemini did not return a response (reason: ${finishReason}).`
          : 'Gemini returned an empty response.',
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
