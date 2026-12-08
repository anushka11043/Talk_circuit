import Message from "../models/Message.js";

export async function getMessages(_req, res) {
  try {
    const messages = await Message.find()
      .sort({ _id: -1 })
      .limit(50)
      .select("userId username text createdAt")
      .lean();

    return res.status(200).json({
      messages: messages.reverse().map((message) => ({
        id: String(message._id),
        userId: String(message.userId),
        username: message.username,
        text: message.text,
        createdAt: message.createdAt,
      })),
    });
  } catch (error) {
    console.error("Could not load messages:", error.name);

    return res.status(500).json({
      code: "MESSAGES_LOAD_FAILED",
      error: "Could not load chat history.",
    });
  }
}