/**
 * Frontend Voice AI Agent Client - TypeScript
 * Handles real-time voice interaction with the backend API
 */
interface SessionConfig {
    patientId: string;
    language: string;
    apiUrl: string;
}
interface ConversationMessage {
    type: 'user' | 'assistant';
    text: string;
    timestamp: Date;
}
interface LatencyMetrics {
    stt: number;
    agent: number;
    tts: number;
    total: number;
}
declare class VoiceAIClient {
    private ws;
    private config;
    private conversationHistory;
    private mediaRecorder;
    private audioChunks;
    private isRecording;
    private latencyMetrics;
    constructor(config: SessionConfig);
    /**
     * Initialize the client and set up event listeners
     */
    private initializeClient;
    /**
     * Connect to WebSocket server
     */
    private connectWebSocket;
    /**
     * Handle incoming WebSocket messages
     */
    private handleWebSocketMessage;
    /**
     * Handle agent response
     */
    private handleAgentResponse;
    /**
     * Record audio from microphone
     */
    startRecording(): Promise<void>;
    /**
     * Stop recording
     */
    stopRecording(): void;
    /**
     * Send audio to server
     */
    private sendAudioToServer;
    /**
     * Play audio response
     */
    private playAudio;
    /**
     * Change language
     */
    setLanguage(language: string): void;
    /**
     * Setup DOM event listeners
     */
    private setupEventListeners;
    /**
     * Display message in conversation
     */
    private displayMessage;
    /**
     * Update status display
     */
    private updateStatus;
    /**
     * Update latency display
     */
    private updateLatencyDisplay;
    /**
     * Get conversation history
     */
    getConversationHistory(): ConversationMessage[];
    /**
     * Clear conversation
     */
    clearConversation(): void;
    /**
     * Disconnect WebSocket
     */
    disconnect(): void;
}
