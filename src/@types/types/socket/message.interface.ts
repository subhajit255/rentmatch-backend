export interface SocketUser {
	id: string
	userId: string
	username: string
	socketId: string
}

export interface ChatMessage {
	id: string
	content: string
	sender: {
		id: string
		username: string
		avatar?: string
	}
	conversation: string
	createdAt: Date
	isEdited: boolean
}

export interface TypingUser {
	userId: string
	username: string
	conversationId: string
}
