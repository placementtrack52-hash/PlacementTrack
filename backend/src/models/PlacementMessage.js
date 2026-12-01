import mongoose from 'mongoose'

const placementMessageSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PlacementConversation',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    provider: {
      type: String,
      enum: ['gemini', 'openai', 'xai', null],
      default: null,
    },
    model: {
      type: String,
      trim: true,
      maxlength: 100,
      default: null,
    },
  },
  {
    timestamps: true,
  },
)

placementMessageSchema.index({ conversation: 1, user: 1, createdAt: 1 })

const PlacementMessage = mongoose.model('PlacementMessage', placementMessageSchema)

export default PlacementMessage
