import mongoose from 'mongoose'

const placementConversationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      default: 'New Chat',
    },
  },
  {
    timestamps: true,
  },
)

placementConversationSchema.index({ user: 1, updatedAt: -1 })

const PlacementConversation = mongoose.model(
  'PlacementConversation',
  placementConversationSchema,
)

export default PlacementConversation
