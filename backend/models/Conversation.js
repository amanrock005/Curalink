import mongoose from 'mongoose';

const publicationSchema = new mongoose.Schema(
  {
    source: String,
    title: String,
    authors: [String],
    year: Number,
    url: String,
    supportingSnippet: String,
    abstract: String,
  },
  { _id: false }
);

const trialSchema = new mongoose.Schema(
  {
    nctId: String,
    title: String,
    status: String,
    eligibilityCriteria: String,
    locations: [String],
    contact: {
      name: String,
      phone: String,
      email: String,
    },
    url: String,
    supportingSnippet: String,
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    publications: [publicationSchema],
    clinicalTrials: [trialSchema],
    expandedQueryLabel: String,
    retrievalStats: mongoose.Schema.Types.Mixed,
    llmModel: String,
    llmError: String,
  },
  { timestamps: true }
);

const conversationSchema = new mongoose.Schema(
  {
    patientName: String,
    disease: String,
    additionalQuery: String,
    location: String,
    messages: [messageSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Conversation', conversationSchema);
