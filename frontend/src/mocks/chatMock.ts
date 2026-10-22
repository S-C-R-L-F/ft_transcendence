// creation des fausses donnees pour la phase de testing

import type{
    Conversation,
    Message,
    User,
} from '../types/chat'

export const mockUsers: User[] = [
{
    id: 1,
    name: 'Atest',
},
{
    id: 2,
    name: 'Btest'
},
]

export const currentUser: User = mockUsers[0] 

export const mockConversations: Conversation[] = [
{
    id: 1,
    type: 'GENERAL',
    name: 'General Chat',
    participantIds: [],
},
{
    id: 2,
    type: 'PRIVATE',
    name: 'Conv privee ABtest',
    participantIds: [1,2],
},
]

export const mockMessages: Message[] = [
    {
        id: 1,
        conversationId: 1,
        sender: 'Atest',
        content: ' Hello everyone!',
        createdAt: '2026-10-19T10:00:00'
    },
    {
        id: 2,
        conversationId: 2,
        sender:'Btest',
        content: 'Hello, this is private.',
        createdAt: '2026-10-19T10:05:00',
    },
]


// export const generalConversation: Conversation = {
//     id: 1,
//     type: 'GENERAL',
//     name: 'General chat',
//     participantIds: [],
// }


// export const privateConversation: Conversation = {
//     id: 2,
//     type: 'Private',
//     name: 'Conv privee ABtest',
//     participantIds: [1, 2],
// }