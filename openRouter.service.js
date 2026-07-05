import axios from "axios";

export const askAi = async (messages) => {
  try {
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return {
        success: false,
        message: "Messages array is empty",
      };
    }

    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "openai/gpt-4o-mini",
        messages: messages,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    const content = response?.data?.choices?.[0]?.message?.content;

    // ✅ handle empty safely (NO THROW)
    if (!content || !content.trim()) {
      return {
        success: false,
        message: "AI returned empty response",
      };
    }

    return {
      success: true,
      data: content,
    };

  } catch (error) {
    console.error(
      "OpenRouter Error:",
      error.response?.data || error.message
    );

    // ✅ NEVER THROW HERE
    return {
      success: false,
      message:
        error.response?.data?.error?.message ||
        "OpenRouter API failed",
    };
  }
};