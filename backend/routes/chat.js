import { Router } from 'express';
import Conversation from '../models/Conversation.js';
import { runRetrieval } from '../services/retrievalPipeline.js';
import {
  buildSystemPrompt,
  huggingFaceChat,
  huggingFaceModel,
} from '../services/llm.js';

const router = Router();

function mergeProfile(conv, body) {
  return {
    patientName: body.patientName ?? conv?.patientName,
    disease: body.disease ?? conv?.disease,
    additionalQuery: body.additionalQuery ?? conv?.additionalQuery,
    location: body.location ?? conv?.location,
  };
}

router.get('/conversations/:id', async (req, res) => {
  try {
    const c = await Conversation.findById(req.params.id).lean();
    if (!c) return res.status(404).json({ error: 'Not found' });
    res.json(c);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/chat', async (req, res) => {
  try {
    const {
      conversationId,
      message,
      patientName,
      disease,
      additionalQuery,
      location,
    } = req.body || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'message is required' });
    }

    let conv = null;
    if (conversationId) {
      conv = await Conversation.findById(conversationId);
      if (!conv) return res.status(404).json({ error: 'Conversation not found' });
    }

    const profile = mergeProfile(conv, {
      patientName,
      disease,
      additionalQuery,
      location,
    });

    if (!conv) {
      conv = new Conversation({
        patientName: profile.patientName,
        disease: profile.disease,
        additionalQuery: profile.additionalQuery,
        location: profile.location,
        messages: [],
      });
    } else {
      conv.patientName = profile.patientName ?? conv.patientName;
      conv.disease = profile.disease ?? conv.disease;
      conv.additionalQuery = profile.additionalQuery ?? conv.additionalQuery;
      conv.location = profile.location ?? conv.location;
    }

    const retrievalPayload = {
      disease: profile.disease,
      additionalQuery: profile.additionalQuery,
      location: profile.location,
      message: message.trim(),
    };

    const retrieval = await runRetrieval(retrievalPayload);

    const systemPrompt = buildSystemPrompt(profile, retrieval);

    const prior = (conv.messages || []).slice(-8).flatMap((m) => [
      { role: m.role, content: m.content },
    ]);

    const userTurn = `User question (use prior thread context for follow-ups):\n${message.trim()}\n\nRetrieval focus used: ${retrieval.expandedQuery.displayExpanded}`;

    let assistantText;
    let llmError;
    const model = huggingFaceModel();
    try {
      assistantText = await huggingFaceChat(
        [
          { role: 'system', content: systemPrompt },
          ...prior,
          { role: 'user', content: userTurn },
        ],
        model
      );
    } catch (e) {
      llmError = e.message;
      assistantText =
        'The Hugging Face model could not be reached (check HF_TOKEN, model id, and Hub access). Below are ranked publications and trials from live retrieval.\n\n' +
        `Retrieval focus: ${retrieval.expandedQuery.displayExpanded}`;
    }

    conv.messages.push({
      role: 'user',
      content: message.trim(),
    });
    conv.messages.push({
      role: 'assistant',
      content: assistantText,
      publications: retrieval.publications,
      clinicalTrials: retrieval.clinicalTrials,
      expandedQueryLabel: retrieval.expandedQuery.displayExpanded,
      retrievalStats: retrieval.stats,
      llmModel: model,
      llmError,
    });

    await conv.save();

    const last = conv.messages[conv.messages.length - 1];

    res.json({
      conversationId: conv._id,
      assistant: {
        content: last.content,
        publications: last.publications,
        clinicalTrials: last.clinicalTrials,
        expandedQuery: retrieval.expandedQuery,
        retrievalStats: retrieval.stats,
        llmModel: model,
        llmError,
      },
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

export default router;
