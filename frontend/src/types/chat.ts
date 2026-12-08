

export type ConversationType = 'GENERAL' | 'PRIVATE'

export interface Conversation {
    id: number
    type: ConversationType
    name: string
}

export interface Message{
    id: number
    conversationId: number
    sender: string
	senderId: number
    content: string
    createdAt: string
}

export interface RawMessage {
	id: number
	conversation: number
	sender: { id: number, username: string }
	content: string
	created_at: string
}
