export type NavSection = 'chat' | 'catalog' | 'stream' | 'build' | 'library'

export interface ModelSpec {
  id: string
  name: string
  badge: string
  description: string
  contextWindow: number
  supportsThinking: boolean
  speedLabel: string
}

export interface Attachment {
  id: string
  name: string
  type: 'code' | 'json' | 'text'
  tokens: number
  preview: string
}

export interface ChatTurnData {
  id: string
  role: 'user' | 'model'
  content: string
  thoughts?: string
  thinkingMs?: number
  attachments?: Attachment[]
  modelId?: string
  latencyMs?: number
  isStreaming?: boolean
  isThinking?: boolean
}

export interface RunSettings {
  modelId: string
  temperature: number
  topP: number
  maxOutputTokens: number
  thinkingEnabled: boolean
  thinkingBudget: number
  structuredOutput: boolean
  jsonSchema: string
  codeExecution: boolean
  functionCalling: boolean
  googleSearch: boolean
  urlContext: boolean
  stopSequences: string[]
}

export interface SavedPrompt {
  id: string
  title: string
  description: string
  category: 'Chat' | 'Code' | 'Structured' | 'Reasoning'
  updatedAt: string
  systemInstruction: string
  turns: ChatTurnData[]
  settingsPatch?: Partial<RunSettings>
}
