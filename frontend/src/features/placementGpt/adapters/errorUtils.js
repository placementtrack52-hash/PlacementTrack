export const CONNECTION_STATUS = {
  DISCONNECTED: 'Disconnected',
  VALIDATING: 'Validating',
  CONNECTED: 'Connected',
  INVALID_KEY: 'Invalid API Key',
  MODEL_NOT_AVAILABLE: 'Model Not Available',
  QUOTA_EXCEEDED: 'API Quota Exceeded',
  PROVIDER_ERROR: 'Provider Error',
  NETWORK_ERROR: 'Network Error',
}

// Redact any accidental key substrings if a provider echoes them in an error body.
export const sanitizeErrorMessage = (message, apiKey) => {
  if (!message || typeof message !== 'string') {
    return 'An unexpected error occurred while contacting the AI provider.'
  }
  let safe = message
  if (apiKey && typeof apiKey === 'string' && apiKey.length >= 6) {
    safe = safe.split(apiKey).join('[REDACTED]')
  }
  return safe
}

export const classifyProviderHttpError = ({ status, rawMessage, apiKey }) => {
  const msg = sanitizeErrorMessage(rawMessage || '', apiKey)
  const lower = msg.toLowerCase()

  if (
    status === 401 ||
    status === 403 ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    lower.includes('incorrect api key') ||
    lower.includes('authentication') ||
    lower.includes('unauthorized') ||
    lower.includes('invalid x-api-key')
  ) {
    return {
      status: CONNECTION_STATUS.INVALID_KEY,
      message: 'Invalid API key. Please check your key and try again.',
    }
  }

  if (
    status === 429 ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('insufficient_quota') ||
    lower.includes('billing') ||
    lower.includes('credit')
  ) {
    return {
      status: CONNECTION_STATUS.QUOTA_EXCEEDED,
      message:
        'API quota exceeded or billing/credits required on your provider account.',
    }
  }

  if (
    status === 404 ||
    lower.includes('model') &&
      (lower.includes('not found') ||
        lower.includes('does not exist') ||
        lower.includes('not supported') ||
        lower.includes('not available'))
  ) {
    return {
      status: CONNECTION_STATUS.MODEL_NOT_AVAILABLE,
      message:
        'The selected model is not available for this API key. Try choosing another model.',
    }
  }

  if (status >= 500) {
    return {
      status: CONNECTION_STATUS.PROVIDER_ERROR,
      message: `Provider service error (${status}). Please try again shortly.`,
    }
  }

  return {
    status: CONNECTION_STATUS.PROVIDER_ERROR,
    message: msg || 'Provider returned an error.',
  }
}

export const classifyNetworkError = (error, apiKey) => {
  if (error?.name === 'AbortError') {
    return {
      status: CONNECTION_STATUS.NETWORK_ERROR,
      message: 'Request timed out or was cancelled.',
    }
  }
  const msg = sanitizeErrorMessage(error?.message || '', apiKey)
  if (
    msg.toLowerCase().includes('failed to fetch') ||
    msg.toLowerCase().includes('networkerror') ||
    msg.toLowerCase().includes('load failed')
  ) {
    return {
      status: CONNECTION_STATUS.NETWORK_ERROR,
      message:
        'Network error reaching the AI provider. Check your internet connection or browser extensions.',
    }
  }
  return {
    status: CONNECTION_STATUS.PROVIDER_ERROR,
    message: msg,
  }
}
