// je declare mes types de donnees necessaire a la bonne utilisation du chat privee et general.


export type ConversationType = 'GENERAL' | 'PRIVATE'

export interface Conversation {
    id: number
    type: ConversationType
    name: string
    participantIds: number[]
    lastMessage?: string
}

export interface Message{
    id: number
    conversationId: number
    sender: string
    content: string
    createdAt: string
}

export interface User{
    id: number
    name: string
}

