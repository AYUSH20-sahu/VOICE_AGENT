/**
 * Frontend Voice AI Agent Client - TypeScript
 * Handles real-time voice interaction with the backend API
 */
class VoiceAIClient {
    constructor(config) {
        this.ws = null;
        this.conversationHistory = [];
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.isRecording = false;
        this.latencyMetrics = {
            stt: 0,
            agent: 0,
            tts: 0,
            total: 0,
        };
        this.config = config;
        this.initializeClient();
    }
    /**
     * Initialize the client and set up event listeners
     */
    initializeClient() {
        this.setupEventListeners();
        this.connectWebSocket();
    }
    /**
     * Connect to WebSocket server
     */
    connectWebSocket() {
        const wsUrl = `${this.config.apiUrl.replace('http', 'ws')}/voice/${this.config.patientId}`;
        try {
            this.ws = new WebSocket(wsUrl);
            this.ws.onopen = (event) => {
                console.log('[WS] Connected to Voice AI Agent');
                this.updateStatus('Connected');
            };
            this.ws.onmessage = (event) => {
                this.handleWebSocketMessage(event.data);
            };
            this.ws.onerror = (event) => {
                console.error('[WS] Error:', event);
                this.updateStatus('Connection error');
            };
            this.ws.onclose = (event) => {
                console.log('[WS] Disconnected');
                this.updateStatus('Disconnected');
            };
        }
        catch (error) {
            console.error('[Connection Error]', error);
            this.updateStatus('Failed to connect');
        }
    }
    /**
     * Handle incoming WebSocket messages
     */
    handleWebSocketMessage(data) {
        try {
            const message = JSON.parse(data);
            switch (message.type) {
                case 'connected':
                    console.log('[Connected]', message.message);
                    this.displayMessage(`Connected: ${message.message}`);
                    break;
                case 'response':
                    this.handleAgentResponse(message);
                    break;
                case 'language_set':
                    this.config.language = message.language;
                    console.log('[Language]', `Changed to ${message.language}`);
                    break;
                case 'error':
                    console.error('[Error]', message.message);
                    this.displayMessage(`Error: ${message.message}`);
                    break;
                default:
                    console.log('[Message]', message);
            }
        }
        catch (error) {
            console.error('[Parse Error]', error);
        }
    }
    /**
     * Handle agent response
     */
    handleAgentResponse(response) {
        // Add assistant message to conversation
        this.conversationHistory.push({
            type: 'assistant',
            text: response.text,
            timestamp: new Date(),
        });
        // Update latency metrics
        if (response.latency) {
            this.latencyMetrics = response.latency;
            this.updateLatencyDisplay(response.latency);
        }
        // Display assistant message
        this.displayMessage(`Assistant: ${response.text}`);
        // Play audio response
        if (response.audio) {
            this.playAudio(response.audio);
        }
    }
    /**
     * Record audio from microphone
     */
    async startRecording() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            this.mediaRecorder = new MediaRecorder(stream);
            this.audioChunks = [];
            this.mediaRecorder.ondataavailable = (event) => {
                this.audioChunks.push(event.data);
            };
            this.mediaRecorder.onstop = () => {
                this.sendAudioToServer();
            };
            this.mediaRecorder.start();
            this.isRecording = true;
            this.updateStatus('Recording...');
            this.displayMessage('🎤 Recording...');
        }
        catch (error) {
            console.error('[Microphone Error]', error);
            this.updateStatus('Microphone access denied');
        }
    }
    /**
     * Stop recording
     */
    stopRecording() {
        if (this.mediaRecorder && this.isRecording) {
            this.mediaRecorder.stop();
            this.isRecording = false;
            this.updateStatus('Processing...');
        }
    }
    /**
     * Send audio to server
     */
    sendAudioToServer() {
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/wav' });
        const reader = new FileReader();
        reader.onload = () => {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                const audioBase64 = reader.result.split(',')[1];
                this.ws.send(JSON.stringify({
                    type: 'audio',
                    audio: audioBase64,
                    language: this.config.language,
                }));
                this.displayMessage('📤 Sending audio...');
            }
        };
        reader.readAsDataURL(audioBlob);
    }
    /**
     * Play audio response
     */
    playAudio(audioBase64) {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const binaryString = atob(audioBase64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        audioContext.decodeAudioData(bytes.buffer, (audioBuffer) => {
            const source = audioContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(audioContext.destination);
            source.start(0);
        }, (error) => {
            console.error('[Audio Decode Error]', error);
        });
    }
    /**
     * Change language
     */
    setLanguage(language) {
        this.config.language = language;
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({
                type: 'set_language',
                language,
            }));
        }
    }
    /**
     * Setup DOM event listeners
     */
    setupEventListeners() {
        const recordBtn = document.getElementById('record-btn');
        const languageSelect = document.getElementById('language-select');
        if (recordBtn) {
            recordBtn.addEventListener('click', () => {
                if (!this.isRecording) {
                    this.startRecording();
                    recordBtn.textContent = '⏹️ Stop Recording';
                    recordBtn.classList.add('recording');
                }
                else {
                    this.stopRecording();
                    recordBtn.textContent = '🎤 Start Recording';
                    recordBtn.classList.remove('recording');
                }
            });
        }
        if (languageSelect) {
            languageSelect.addEventListener('change', (e) => {
                const target = e.target;
                this.setLanguage(target.value);
            });
        }
    }
    /**
     * Display message in conversation
     */
    displayMessage(message) {
        const conversationDiv = document.getElementById('conversation');
        if (conversationDiv) {
            const msgDiv = document.createElement('div');
            msgDiv.className = 'message';
            msgDiv.textContent = message;
            msgDiv.style.marginBottom = '10px';
            conversationDiv.appendChild(msgDiv);
            conversationDiv.scrollTop = conversationDiv.scrollHeight;
        }
    }
    /**
     * Update status display
     */
    updateStatus(status) {
        const statusDiv = document.getElementById('status');
        if (statusDiv) {
            statusDiv.textContent = `Status: ${status}`;
        }
    }
    /**
     * Update latency display
     */
    updateLatencyDisplay(latency) {
        const latencyDiv = document.getElementById('latency');
        if (latencyDiv) {
            latencyDiv.innerHTML = `
        <strong>Latency Metrics:</strong><br>
        STT: ${latency.stt}ms | Agent: ${latency.agent}ms | TTS: ${latency.tts}ms | Total: ${latency.total}ms
      `;
        }
    }
    /**
     * Get conversation history
     */
    getConversationHistory() {
        return this.conversationHistory;
    }
    /**
     * Clear conversation
     */
    clearConversation() {
        this.conversationHistory = [];
        const conversationDiv = document.getElementById('conversation');
        if (conversationDiv) {
            conversationDiv.innerHTML = '';
        }
    }
    /**
     * Disconnect WebSocket
     */
    disconnect() {
        if (this.ws) {
            this.ws.close();
        }
    }
}
// Initialize client when page loads
window.addEventListener('DOMContentLoaded', () => {
    const patientId = new URLSearchParams(window.location.search).get('patientId') || 'patient_123';
    const apiUrl = new URLSearchParams(window.location.search).get('apiUrl') || 'http://localhost:8000';
    const client = new VoiceAIClient({
        patientId,
        language: 'en',
        apiUrl,
    });
    // Make client available globally for testing
    window.voiceAIClient = client;
    console.log('🚀 Voice AI Client initialized');
    console.log(`Patient ID: ${patientId}`);
    console.log(`API URL: ${apiUrl}`);
});
