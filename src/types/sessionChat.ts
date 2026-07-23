export interface SessionMessage {
  id: string
  senderId: string
  senderName: string
  text: string
  createdAt: string
  readBy: string[]
}
