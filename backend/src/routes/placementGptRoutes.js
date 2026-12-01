import express from 'express'
import mongoose from 'mongoose'
import { protect } from '../middleware/authMiddleware.js'
import PlacementConversation from '../models/PlacementConversation.js'
import PlacementMessage from '../models/PlacementMessage.js'

const router = express.Router()

const MAX_TITLE_LENGTH = 120
const MAX_MESSAGE_LENGTH = 40000

const sanitizeTitle = (raw) => {
  if (typeof raw !== 'string') return 'New Chat'
  const trimmed = raw.trim().replace(/\s+/g, ' ')
  if (!trimmed) return 'New Chat'
  return trimmed.slice(0, MAX_TITLE_LENGTH)
}

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id)

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Guard: never accept or persist any API key field in chat history endpoints.
const containsForbiddenKeyField = (body) => {
  if (!body || typeof body !== 'object') return false
  const forbidden = ['apiKey', 'api_key', 'secretKey', 'secret_key', 'token']
  return forbidden.some((field) => Object.prototype.hasOwnProperty.call(body, field))
}

router.use(protect)

// GET /api/placement-gpt/conversations?q=...
router.get('/conversations', async (req, res) => {
  try {
    const userId = req.user._id
    const queryText = typeof req.query.q === 'string' ? req.query.q.trim() : ''

    if (!queryText) {
      const conversations = await PlacementConversation.find({ user: userId })
        .sort({ updatedAt: -1 })
        .lean()
      return res.json({ conversations })
    }

    const regex = new RegExp(escapeRegex(queryText), 'i')

    const [titleMatches, messageMatches] = await Promise.all([
      PlacementConversation.find({ user: userId, title: regex }).select('_id').lean(),
      PlacementMessage.find({ user: userId, content: regex })
        .distinct('conversation'),
    ])

    const matchedIds = new Set([
      ...titleMatches.map((c) => c._id.toString()),
      ...messageMatches.map((id) => id.toString()),
    ])

    if (matchedIds.size === 0) {
      return res.json({ conversations: [] })
    }

    const conversations = await PlacementConversation.find({
      user: userId,
      _id: { $in: Array.from(matchedIds) },
    })
      .sort({ updatedAt: -1 })
      .lean()

    return res.json({ conversations })
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to load conversations.',
      error: error.message,
    })
  }
})

// POST /api/placement-gpt/conversations
router.post('/conversations', async (req, res) => {
  try {
    if (containsForbiddenKeyField(req.body)) {
      return res.status(400).json({
        message: 'API keys must never be sent to or stored in the database.',
      })
    }

    const title = sanitizeTitle(req.body?.title)
    const conversation = await PlacementConversation.create({
      user: req.user._id,
      title,
    })

    return res.status(201).json({ conversation })
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to create conversation.',
      error: error.message,
    })
  }
})

// GET /api/placement-gpt/conversations/:id
router.get('/conversations/:id', async (req, res) => {
  try {
    const { id } = req.params
    if (!isValidObjectId(id)) {
      return res.status(404).json({ message: 'Conversation not found.' })
    }

    const conversation = await PlacementConversation.findOne({
      _id: id,
      user: req.user._id,
    }).lean()

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found.' })
    }

    const messages = await PlacementMessage.find({
      conversation: conversation._id,
      user: req.user._id,
    })
      .sort({ createdAt: 1 })
      .lean()

    return res.json({ conversation, messages })
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to load conversation.',
      error: error.message,
    })
  }
})

// PATCH /api/placement-gpt/conversations/:id
router.patch('/conversations/:id', async (req, res) => {
  try {
    if (containsForbiddenKeyField(req.body)) {
      return res.status(400).json({
        message: 'API keys must never be sent to or stored in the database.',
      })
    }

    const { id } = req.params
    if (!isValidObjectId(id)) {
      return res.status(404).json({ message: 'Conversation not found.' })
    }

    const rawTitle = req.body?.title
    if (typeof rawTitle !== 'string' || !rawTitle.trim()) {
      return res.status(400).json({ message: 'A non-empty title is required.' })
    }

    const title = sanitizeTitle(rawTitle)

    const conversation = await PlacementConversation.findOneAndUpdate(
      { _id: id, user: req.user._id },
      { $set: { title } },
      { new: true },
    ).lean()

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found.' })
    }

    return res.json({ conversation })
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to rename conversation.',
      error: error.message,
    })
  }
})

// DELETE /api/placement-gpt/conversations/:id
router.delete('/conversations/:id', async (req, res) => {
  try {
    const { id } = req.params
    if (!isValidObjectId(id)) {
      return res.status(404).json({ message: 'Conversation not found.' })
    }

    const conversation = await PlacementConversation.findOneAndDelete({
      _id: id,
      user: req.user._id,
    })

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found.' })
    }

    await PlacementMessage.deleteMany({
      conversation: conversation._id,
      user: req.user._id,
    })

    return res.json({ message: 'Conversation deleted successfully.', id })
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to delete conversation.',
      error: error.message,
    })
  }
})

// POST /api/placement-gpt/conversations/:id/messages
router.post('/conversations/:id/messages', async (req, res) => {
  try {
    if (containsForbiddenKeyField(req.body)) {
      return res.status(400).json({
        message: 'API keys must never be sent to or stored in the database.',
      })
    }

    const { id } = req.params
    if (!isValidObjectId(id)) {
      return res.status(404).json({ message: 'Conversation not found.' })
    }

    const conversation = await PlacementConversation.findOne({
      _id: id,
      user: req.user._id,
    })

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found.' })
    }

    const { role, content, provider, model, autoTitle } = req.body ?? {}

    if (role !== 'user' && role !== 'assistant') {
      return res.status(400).json({ message: 'Message role must be user or assistant.' })
    }

    if (typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ message: 'Message content cannot be empty.' })
    }

    if (content.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({ message: 'Message content exceeds maximum allowed length.' })
    }

    const allowedProviders = ['gemini', 'openai', 'xai']
    const safeProvider = allowedProviders.includes(provider) ? provider : null
    const safeModel =
      typeof model === 'string' && model.trim() ? model.trim().slice(0, 100) : null

    const message = await PlacementMessage.create({
      user: req.user._id,
      conversation: conversation._id,
      role,
      content,
      provider: safeProvider,
      model: safeModel,
    })

    if (
      typeof autoTitle === 'string' &&
      autoTitle.trim() &&
      conversation.title === 'New Chat'
    ) {
      conversation.title = sanitizeTitle(autoTitle)
    }

    conversation.updatedAt = new Date()
    await conversation.save()

    return res.status(201).json({ message, conversation })
  } catch (error) {
    return res.status(500).json({
      message: 'Failed to save message.',
      error: error.message,
    })
  }
})

export default router
