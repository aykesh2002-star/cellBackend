
import { generateAIResponse } from "../services/aiservice.js";

// ============================================
// SEND MESSAGE AND GENERATE AI RESPONSE
// ============================================

export async function sendMessage(req, res) {
  try {
    const { message, sessionId } = req.body;

    const user = req.user;
    const supabase = req.supabase;

    // Validate message.
    if (
      !message ||
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message.",
      });
    }

    const cleanMessage = message.trim();

    if (cleanMessage.length > 4000) {
      return res.status(400).json({
        success: false,
        message: "Your message is too long. Maximum is 4000 characters.",
      });
    }

    // ============================================
    // FIND OR CREATE CHAT SESSION
    // ============================================

    let session;

    if (sessionId) {
      const { data, error } = await supabase
        .from("chat_sessions")
        .select("*")
        .eq("id", sessionId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found.",
        });
      }

      session = data;
    } else {
      const title =
        cleanMessage.length > 45
          ? `${cleanMessage.slice(0, 45)}...`
          : cleanMessage;

      const { data, error } = await supabase
        .from("chat_sessions")
        .insert({
          user_id: user.id,
          title,
        })
        .select()
        .single();

      if (error) throw error;

      session = data;
    }

    // ============================================
    // GET PREVIOUS CHAT HISTORY
    // ============================================

    const { data: previousMessages, error: historyError } =
      await supabase
        .from("chat_messages")
        .select("role, content")
        .eq("session_id", session.id)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(12);

    if (historyError) throw historyError;

    const history = (previousMessages || [])
      .reverse()
      .filter((item) =>
        ["user", "assistant"].includes(item.role)
      );

    // ============================================
    // SAVE USER MESSAGE
    // ============================================

    const { data: userMessage, error: userMessageError } =
      await supabase
        .from("chat_messages")
        .insert({
          session_id: session.id,
          user_id: user.id,
          role: "user",
          content: cleanMessage,
        })
        .select()
        .single();

    if (userMessageError) throw userMessageError;

    // ============================================
    // GENERATE AI RESPONSE
    // ============================================

    let reply;

    try {
      reply = await generateAIResponse({
        message: cleanMessage,
        history,
      });

      if (!reply || !reply.trim()) {
        throw new Error("AI returned an empty response.");
      }
    } catch (aiError) {
      console.error("AI generation error:", aiError);

      return res.status(502).json({
        success: false,
        message: "CellSense AI could not generate a response. Please try again.",
        sessionId: session.id,
        savedUserMessageId: userMessage.id,
      });
    }

    // ============================================
    // SAVE ASSISTANT MESSAGE
    // ============================================

    const { data: assistantMessage, error: assistantError } =
      await supabase
        .from("chat_messages")
        .insert({
          session_id: session.id,
          user_id: user.id,
          role: "assistant",
          content: reply,
        })
        .select()
        .single();

    if (assistantError) {
      console.error("Assistant message save error:", assistantError);

      return res.status(500).json({
        success: false,
        message: "AI responded, but the response could not be saved.",
        sessionId: session.id,
        savedUserMessageId: userMessage.id,
      });
    }

    // ============================================
    // UPDATE SESSION ACTIVITY
    // ============================================

    const { data: updatedSession, error: updateError } =
      await supabase
        .from("chat_sessions")
        .update({
          updated_at: new Date().toISOString(),
        })
        .eq("id", session.id)
        .eq("user_id", user.id)
        .select()
        .single();

    if (updateError) throw updateError;

    // ============================================
    // RETURN RESPONSE TO FRONTEND
    // ============================================

    return res.status(200).json({
      success: true,
      session: updatedSession,
      userMessage,
      assistantMessage,
      reply,
    });

  } catch (error) {
    console.error("Chat controller error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process your message.",
    });
  }
}


// ============================================
// GET ALL CHAT SESSIONS
// ============================================

export async function getChatSessions(req, res) {
  try {
    const { data, error } = await req.supabase
      .from("chat_sessions")
      .select("*")
      .eq("user_id", req.user.id)
      .order("updated_at", { ascending: false });

    if (error) throw error;

    return res.status(200).json({
      success: true,
      sessions: data || [],
    });

  } catch (error) {
    console.error("Get chat sessions error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load chat history.",
    });
  }
}


// ============================================
// GET MESSAGES FROM A CHAT SESSION
// ============================================

export async function getChatMessages(req, res) {
  try {
    const { sessionId } = req.params;

    const user = req.user;
    const supabase = req.supabase;

    // Verify session ownership.
    const { data: session, error: sessionError } =
      await supabase
        .from("chat_sessions")
        .select("id")
        .eq("id", sessionId)
        .eq("user_id", user.id)
        .maybeSingle();

    if (sessionError) throw sessionError;

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    // Fetch conversation messages.
    const { data, error } = await supabase
      .from("chat_messages")
      .select("*")
      .eq("session_id", sessionId)
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });

    if (error) throw error;

    return res.status(200).json({
      success: true,
      messages: data || [],
    });

  } catch (error) {
    console.error("Get chat messages error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load conversation messages.",
    });
  }
}


// ============================================
// DELETE CHAT SESSION
// ============================================

export async function deleteChatSession(req, res) {
  try {
    const { sessionId } = req.params;

    const { data: session, error: sessionError } =
      await req.supabase
        .from("chat_sessions")
        .select("id")
        .eq("id", sessionId)
        .eq("user_id", req.user.id)
        .maybeSingle();

    if (sessionError) throw sessionError;

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    const { error } = await req.supabase
      .from("chat_sessions")
      .delete()
      .eq("id", sessionId)
      .eq("user_id", req.user.id);

    if (error) throw error;

    return res.status(200).json({
      success: true,
      message: "Conversation deleted successfully.",
    });

  } catch (error) {
    console.error("Delete chat session error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete conversation.",
    });
  }
}
