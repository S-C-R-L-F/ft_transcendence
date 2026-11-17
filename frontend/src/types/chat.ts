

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
    content: string
    createdAt: string
}

// si besoin d'ajout de conv privée
export interface User{
    id: number
    name: string
}

