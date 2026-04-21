/**
 * Voice AI Agent Frontend Client - TypeScript
 * Real-Time Multilingual Voice Appointment Booking
 */

interface LatencyMetrics {
  stt: number;
  agent: number;
  tts: number;
  total: number;
}

interface ConversationMessage {
  type: 'user' | 'agent' | 'system';
  text: string;
  timestamp: Date;
}

interface WebSocketMessage {
  type: string;
  [key: string]: any;
}

class VoiceAIClient {
  private ws: WebSocket | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private audioContext: AudioContext | null = null;
  private isRecording: boolean = false;
  private patientId: string;
  private currentLanguage: string = 'en';
  private conversationHistory: ConversationMessage[] = [];
  private serverUrl: string;

  // DOM Elements
  private recordBtn: HTMLButtonElement | null = null;
  private stopBtn: HTMLButtonElement | null = null;
  private clearBtn: HTMLButtonElement | null = null;
  private connectBtn: HTMLButtonElement | null = null;
  private disconnectBtn: HTMLButtonElement | null = null;
  private responseBox: HTMLDivElement | null = null;
  private latencyInfo: HTMLDivElement | null = null;
  private recordingStatus: HTMLDivElement | null = null;
  private connectionStatus: HTMLDivElement | null = null;
  private patientIdInput: HTMLInputElement | null = null;
  private dateInput: HTMLInputElement | null = null;
  private timeInput: HTMLInputElement | null = null;
  private reasonInput: HTMLInputElement | null = null;
  private doctorInput: HTMLInputElement | null = null;
  private bookBtn: HTMLButtonElement | null = null;
  private getAppointmentsBtn: HTMLButtonElement | null = null;
  private languageButtons: NodeListOf<HTMLButtonElement> | null = null;
  private conversationDiv: HTMLDivElement | null = null;

  constructor() {
    this.patientId = 'patient-' + Math.random().toString(36).substr(2, 9);
    
    // Only initialize browser-specific properties if we're in a browser context
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      this.serverUrl =
        window.location.protocol === 'https:' ? 'wss://' : 'ws://';
      this.serverUrl += window.location.host;

      this.initializeElements();
      this.setupEventListeners();
    } else {
      // Fallback for Node.js/testing context
      this.serverUrl = 'ws://localhost:8000';
    }
  }

  private initializeElements(): void {
    // Control buttons
    this.recordBtn = document.getElementById('recordBtn') as HTMLButtonElement;
    this.stopBtn = document.getElementById('stopBtn') as HTMLButtonElement;
    this.clearBtn = document.getElementById('clearBtn') as HTMLButtonElement;
    this.connectBtn = document.getElementById('connectBtn') as HTMLButtonElement;
    this.disconnectBtn = document.getElementById(
      'disconnectBtn'
    ) as HTMLButtonElement;

    // Display elements
    this.responseBox = document.getElementById('responseBox') as HTMLDivElement;
    this.latencyInfo = document.getElementById(
      'latencyInfo'
    ) as HTMLDivElement;
    this.recordingStatus = document.getElementById(
      'recordingStatus'
    ) as HTMLDivElement;
    this.connectionStatus = document.getElementById(
      'connectionStatus'
    ) as HTMLDivElement;

    // Form elements
    this.patientIdInput = document.getElementById('patientId') as HTMLInputElement;
    this.dateInput = document.getElementById('appointmentDate') as HTMLInputElement;
    this.timeInput = document.getElementById(
      'appointmentTime'
    ) as HTMLInputElement;
    this.reasonInput = document.getElementById(
      'appointmentReason'
    ) as HTMLInputElement;
    this.doctorInput = document.getElementById('doctorName') as HTMLInputElement;
    this.bookBtn = document.getElementById('bookBtn') as HTMLButtonElement;
    this.getAppointmentsBtn = document.getElementById(
      'getAppointmentsBtn'
    ) as HTMLButtonElement;

    // Language selector
    this.languageButtons = document.querySelectorAll(
      '.lang-btn'
    ) as NodeListOf<HTMLButtonElement>;

    // Conversation display
    this.conversationDiv = document.getElementById(
      'conversation'
    ) as HTMLDivElement;

    // Set patient ID
    if (this.patientIdInput) {
      this.patientIdInput.value = this.patientId;
    }

    // Set today's date
    if (this.dateInput) {
      const today = new Date().toISOString().split('T')[0];
      this.dateInput.value = today;
    }
  }

  private setupEventListeners(): void {
    this.recordBtn?.addEventListener('click', () => this.startRecording());
    this.stopBtn?.addEventListener('click', () => this.stopRecording());
    this.clearBtn?.addEventListener('click', () => this.clearChat());
    this.connectBtn?.addEventListener('click', () => this.connect());
    this.disconnectBtn?.addEventListener('click', () => this.disconnect());
    this.bookBtn?.addEventListener('click', () => this.bookAppointment());
    this.getAppointmentsBtn?.addEventListener('click', () =>
      this.getAppointments()
    );

    this.languageButtons?.forEach((btn: Element) => {
      btn.addEventListener('click', (e: Event) => {
        const target = e.target as HTMLButtonElement;
        this.selectLanguage(target.dataset.lang || 'en');
      });
    });
  }

  private selectLanguage(lang: string): void {
    this.currentLanguage = lang;
    this.languageButtons?.forEach((btn: Element) => btn.classList.remove('active'));
    document
      .querySelector(`[data-lang="${lang}"]`)
      ?.classList.add('active');
    this.addMessage(
      `Language changed to ${this.getLanguageName(lang)}`,
      'system'
    );

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'set_language',
          language: lang,
        })
      );
    }
  }

  private getLanguageName(code: string): string {
    const names: Record<string, string> = {
      en: 'English',
      es: 'Spanish',
      fr: 'French',
      de: 'German',
      hi: 'Hindi',
      ta: 'Tamil',
      pt: 'Portuguese',
      it: 'Italian',
    };
    return names[code] || code.toUpperCase();
  }

  async connect(): Promise<void> {
    try {
      if (this.patientIdInput) {
        this.patientId = this.patientIdInput.value || this.patientId;
      }

      const wsUrl = `${this.serverUrl}/voice/${this.patientId}`;
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = (): void => {
        this.updateConnectionStatus(true);
        this.addMessage('Connected to Voice AI Agent', 'system');
        if (this.recordBtn) this.recordBtn.disabled = false;
        if (this.connectBtn) this.connectBtn.disabled = true;
        if (this.disconnectBtn) this.disconnectBtn.disabled = false;
      };

      this.ws.onmessage = (event: MessageEvent): void => {
        const message: WebSocketMessage = JSON.parse(event.data);
        this.handleMessage(message);
      };

      this.ws.onerror = (): void => {
        this.addMessage('Connection error occurred', 'system');
      };

      this.ws.onclose = (): void => {
        this.updateConnectionStatus(false);
        this.addMessage('Disconnected from server', 'system');
        if (this.recordBtn) this.recordBtn.disabled = true;
        if (this.connectBtn) this.connectBtn.disabled = false;
        if (this.disconnectBtn) this.disconnectBtn.disabled = true;
      };
    } catch (error) {
      console.error('Connection error:', error);
      this.addMessage('Failed to connect to server', 'system');
    }
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  private async startRecording(): Promise<void> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      this.audioContext = new (window.AudioContext ||
        (window as any).webkitAudioContext)();
      this.mediaRecorder = new MediaRecorder(stream);

      const audioChunks: Blob[] = [];

      this.mediaRecorder.ondataavailable = (event: BlobEvent): void => {
        audioChunks.push(event.data);
      };

      this.mediaRecorder.onstop = async (): Promise<void> => {
        const audioBlob = new Blob(audioChunks, { type: 'audio/wav' });
        await this.sendAudio(audioBlob);
      };

      this.mediaRecorder.start();
      this.isRecording = true;

      if (this.recordBtn) this.recordBtn.disabled = true;
      if (this.stopBtn) this.stopBtn.disabled = false;
      if (this.recordingStatus) {
        this.recordingStatus.innerHTML =
          '<span class="recording-indicator">🔴 Recording...</span>';
      }
    } catch (error) {
      console.error('Recording error:', error);
      this.addMessage('Failed to access microphone', 'system');
    }
  }

  private stopRecording(): void {
    if (this.mediaRecorder && this.isRecording) {
      this.mediaRecorder.stop();
      this.isRecording = false;

      if (this.recordBtn) this.recordBtn.disabled = false;
      if (this.stopBtn) this.stopBtn.disabled = true;
      if (this.recordingStatus) {
        this.recordingStatus.innerHTML =
          '<span style="color: #10b981;">✓ Recording stopped</span>';
      }

      // Stop all tracks
      this.mediaRecorder.stream.getTracks().forEach((track: MediaStreamTrack) => {
        track.stop();
      });
    }
  }

  private async sendAudio(audioBlob: Blob): Promise<void> {
    try {
      const reader = new FileReader();
      reader.onload = async (): Promise<void> => {
        const arrayBuffer = reader.result as ArrayBuffer;
        const base64Audio = this.arrayBufferToBase64(arrayBuffer);

        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(
            JSON.stringify({
              type: 'audio',
              audio: base64Audio,
            })
          );
          this.addMessage('🎤 Processing your voice...', 'system');
        }
      };
      reader.readAsArrayBuffer(audioBlob);
    } catch (error) {
      console.error('Audio send error:', error);
    }
  }

  private arrayBufferToBase64(arrayBuffer: ArrayBuffer): string {
    const bytes = new Uint8Array(arrayBuffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  private handleMessage(message: WebSocketMessage): void {
    switch (message.type) {
      case 'connected':
        this.addMessage('✓ WebSocket connected', 'system');
        break;

      case 'response':
        this.handleResponse(message);
        break;

      case 'language_set':
        this.addMessage(`Language set to ${message.language}`, 'system');
        break;

      case 'error':
        this.addMessage(`❌ Error: ${message.message}`, 'system');
        break;

      default:
        console.log('Unknown message type:', message.type);
    }
  }

  private handleResponse(message: WebSocketMessage): void {
    this.addMessage(message.text, 'agent');

    if (message.audio) {
      this.playAudio(message.audio);
    }

    if (message.latency) {
      this.displayLatency(message.latency);
    }

    if (message.intent) {
      this.addMessage(`Intent: ${message.intent}`, 'system');
    }
  }

  private async playAudio(base64Audio: string): Promise<void> {
    try {
      const binary = atob(base64Audio);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }

      const audioBlob = new Blob([bytes], { type: 'audio/wav' });
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      audio.play().catch((error: Error) => {
        console.error('Audio playback error:', error);
      });
    } catch (error) {
      console.error('Audio decoding error:', error);
    }
  }

  private displayLatency(metrics: LatencyMetrics): void {
    if (!this.latencyInfo) return;

    const latencyHtml = `
      <div style="padding: 15px; background: #f3f4f6; border-radius: 8px;">
        <div><strong>STT:</strong> ${metrics.stt}ms</div>
        <div><strong>Agent:</strong> ${metrics.agent}ms</div>
        <div><strong>TTS:</strong> ${metrics.tts}ms</div>
        <div style="margin-top: 10px; border-top: 1px solid #ddd; padding-top: 10px;">
          <strong>Total:</strong> <span style="color: ${metrics.total < 450 ? '#10b981' : '#ef4444'}">${metrics.total}ms</span>
        </div>
      </div>
    `;
    this.latencyInfo.innerHTML = latencyHtml;
  }

  private addMessage(text: string, type: 'user' | 'agent' | 'system'): void {
    const message: ConversationMessage = {
      type,
      text,
      timestamp: new Date(),
    };

    this.conversationHistory.push(message);

    if (this.responseBox) {
      const messageEl = document.createElement('div');
      messageEl.className = `message message-${type}`;
      messageEl.innerHTML = `
        <div class="message-content">
          <span class="message-type">${type === 'agent' ? '🤖' : type === 'user' ? '👤' : '💬'}</span>
          <span>${text}</span>
        </div>
        <span class="message-time">${message.timestamp.toLocaleTimeString()}</span>
      `;

      this.responseBox.appendChild(messageEl);
      this.responseBox.scrollTop = this.responseBox.scrollHeight;
    }
  }

  private clearChat(): void {
    this.conversationHistory = [];
    if (this.responseBox) {
      this.responseBox.innerHTML = '';
    }
    this.addMessage('Chat cleared', 'system');
  }

  private async bookAppointment(): Promise<void> {
    try {
      const date = this.dateInput?.value;
      const time = this.timeInput?.value;
      const reason = this.reasonInput?.value;
      const doctor = this.doctorInput?.value || 'General';

      if (!date || !time || !reason) {
        alert('Please fill in all required fields');
        return;
      }

      const response = await fetch('/api/appointments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId: this.patientId,
          date,
          time,
          reason,
          doctor,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        this.addMessage(
          `✓ Appointment booked with ${doctor} on ${date} at ${time}`,
          'system'
        );
        // Clear form
        if (this.dateInput) this.dateInput.value = new Date().toISOString().split('T')[0];
        if (this.timeInput) this.timeInput.value = '';
        if (this.reasonInput) this.reasonInput.value = '';
      } else {
        this.addMessage(`❌ ${result.error}`, 'system');
      }
    } catch (error) {
      console.error('Booking error:', error);
      this.addMessage('Failed to book appointment', 'system');
    }
  }

  private async getAppointments(): Promise<void> {
    try {
      const response = await fetch(`/api/appointments/list/${this.patientId}`);
      const result = (await response.json()) as { appointments?: Array<Record<string, string>>; count?: number };

      if (result.appointments && result.appointments.length > 0) {
        let message = `📅 Your appointments (${result.count}):\n`;
        result.appointments.forEach(
          (appt: Record<string, string>, index: number) => {
            message += `\n${index + 1}. ${appt.reason} with ${appt.doctor}\n   ${appt.date} at ${appt.time}`;
          }
        );
        this.addMessage(message, 'system');
      } else {
        this.addMessage('No appointments found', 'system');
      }
    } catch (error) {
      console.error('Fetch error:', error);
      this.addMessage('Failed to retrieve appointments', 'system');
    }
  }

  private updateConnectionStatus(connected: boolean): void {
    if (!this.connectionStatus) return;

    if (connected) {
      this.connectionStatus.innerHTML = `
        <span class="status-dot" style="background: #10b981;"></span>
        <span>Connected</span>
      `;
    } else {
      this.connectionStatus.innerHTML = `
        <span class="status-dot" style="background: #ef4444;"></span>
        <span>Disconnected</span>
      `;
    }
  }
}

// Export class
export { VoiceAIClient };

// Initialize on DOM ready (only in browser context)
if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    const client = new VoiceAIClient();
    (window as any).voiceAIClient = client;
  });
}
