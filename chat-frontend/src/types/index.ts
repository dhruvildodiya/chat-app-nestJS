export interface Conversation {
  _id: string;
  participants: string[];
  name?: string;
  type?: "direct" | "group";
}

export interface Message {
  _id: string;
  conversationId: string;
  senderId: string;
  content: string;
  createdAt: string;
}
