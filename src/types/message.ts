export interface ParticipantInfo {
  name: string
  role: string
}

export interface Conversation {
  id: string
  participants: string[]
  participantData: Record<string, ParticipantInfo>
  lastMessage: string
  lastMessageAt: string
  updatedAt: string
}

export interface Message {
  id: string
  senderId: string
  text: string
  createdAt: string
  readBy: string[]
}
