import express from "express";

import {
  sendMessage,
  getChatSessions,
  getChatMessages,
  deleteChatSession,
} from "../controllers/chatController.js";

import { verifyUser } from "../middleware/verifyUser.js";

const router = express.Router();

// All chat routes require authentication.
router.use(verifyUser);

// Send a message and receive an AI response.
router.post("/message", sendMessage);

// Get all chat sessions.
router.get("/sessions", getChatSessions);

// Get messages from a session.
router.get("/sessions/:sessionId/messages", getChatMessages);

// Delete a session and its messages.
router.delete("/sessions/:sessionId", deleteChatSession);

export default router;