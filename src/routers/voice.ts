/**
 * Voice WebSocket Router - TypeScript
 * Handles real-time voice interaction for appointment booking
 */

import express, { Router, Request, Response, Express } from 'express';
import type expressWs from 'express-ws';
import { redis } from '../main.js';
import { execSync } from 'child_process';
import type { WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';

interface WebSocketRequest extends Request {
  ws?: WebSocket;
}

interface ConversationSession {
  patientId: string;
  language: string;
  conversationHistory: string[];
  startTime: number;
  latencies: {
    stt: number;
    agent: number;
    tts: number;
    total: number;
  };
}

const router: Router = express.Router();

/**
 * Function to set up WebSocket routes with express-ws
 */
export function setupVoiceRoutes(app: Express): void {
  (app as any).ws('/voice/:patientId', handleVoiceConnection);
}

/**
 * Handle voice WebSocket connection
 */
async function handleVoiceConnection(ws: WebSocket, req: Request): Promise<void> {
  const patientId = (req.params as any).patientId;
  const sessionId = uuidv4();

  const session: ConversationSession = {
    patientId,
    language: 'en',
    conversationHistory: [],
    startTime: Date.now(),
    latencies: { stt: 0, agent: 0, tts: 0, total: 0 },
  };

  console.log(`[WS] New connection - Patient: ${patientId}, Session: ${sessionId}`);

  // Store session in Redis
  await redis.setEx(
    `session:${sessionId}`,
    3600,
    JSON.stringify(session)
  );

  // Send connection confirmation
  ws.send(
    JSON.stringify({
      type: 'connected',
      message: 'Connected to Voice AI Agent',
      patientId,
      sessionId,
    })
  );

  // Handle incoming messages
  ws.on('message', async (data: any) => {
    const startTime = Date.now();

    try {
      const message = JSON.parse(data.toString());

      if (message.type === 'audio') {
        // STT Processing
        const sttStart = Date.now();
        const transcribedText = await callSTTService(
          Buffer.from(message.audio, 'base64'),
          session.language
        );
        const sttTime = Date.now() - sttStart;
        session.latencies.stt = sttTime;

        console.log(`[STT] Transcribed: "${transcribedText}" (${sttTime}ms)`);

        // Language Detection
        const detectedLang = await detectLanguage(transcribedText);
        session.language = detectedLang;

        // LLM Agent
        const agentStart = Date.now();
        const agentResponse = await callLLMAgent(
          transcribedText,
          session.language,
          session.conversationHistory
        );
        const agentTime = Date.now() - agentStart;
        session.latencies.agent = agentTime;

        // Update conversation history
        session.conversationHistory.push(`User: ${transcribedText}`);
        session.conversationHistory.push(`Agent: ${agentResponse.response}`);

        // TTS Processing
        const ttsStart = Date.now();
        const audioBuffer = await callTTSService(
          agentResponse.response,
          session.language
        );
        const ttsTime = Date.now() - ttsStart;
        session.latencies.tts = ttsTime;

        const totalLatency = Date.now() - startTime;
        session.latencies.total = totalLatency;

        console.log(
          `[Latency] STT: ${sttTime}ms, Agent: ${agentTime}ms, TTS: ${ttsTime}ms, Total: ${totalLatency}ms`
        );

        // Send response
        ws.send(
          JSON.stringify({
            type: 'response',
            text: agentResponse.response,
            audio: audioBuffer.toString('base64'),
            latencies: session.latencies,
          })
        );
      }
    } catch (error) {
      console.error('[WS Message Error]', error);
      ws.send(
        JSON.stringify({
          type: 'error',
          message: 'Failed to process message',
        })
      );
    }
  });

  ws.on('error', (error: Error) => {
    console.error('[WS Connection Error]', error);
  });

  ws.on('close', () => {
    console.log(`[WS] Connection closed - Patient: ${patientId}`);
    redis.del(`session:${sessionId}`);
  });
}

/**
 * Call Python STT service
 */
async function callSTTService(audioData: Buffer, language?: string): Promise<string> {
  try {
    const pythonScript = `
import sys
sys.path.insert(0, '/app/backend')
from services.stt import transcribe_audio
import base64

audio_data = base64.b64decode("""${audioData.toString('base64')}""")
result = transcribe_audio(audio_data, language="${language || 'en'}")
print(result)
`;

    const result = execSync(`python3 -c "${pythonScript}"`, {
      encoding: 'utf-8',
      timeout: 10000,
    });

    return result.trim();
  } catch (error) {
    console.error('STT Error:', error);
    return 'Unable to transcribe audio';
  }
}

/**
 * Detect language from text
 */
async function detectLanguage(text: string): Promise<string> {
  try {
    const pythonScript = `
import sys
sys.path.insert(0, '/app/backend')
from services.language import detect_language

lang = detect_language("${text}")
print(lang)
`;

    const result = execSync(`python3 -c "${pythonScript}"`, {
      encoding: 'utf-8',
      timeout: 5000,
    });

    return result.trim() || 'en';
  } catch (error) {
    console.error('Language Detection Error:', error);
    return 'en';
  }
}

/**
 * Call TTS service
 */
async function callTTSService(text: string, language: string): Promise<Buffer> {
  try {
    const pythonScript = `
import sys
sys.path.insert(0, '/app/backend')
from services.tts import synthesize_speech
import base64

audio_data = synthesize_speech("${text}", "${language}")
print(base64.b64encode(audio_data).decode())
`;

    const result = execSync(`python3 -c "${pythonScript}"`, {
      encoding: 'utf-8',
      timeout: 10000,
    });

    return Buffer.from(result.trim(), 'base64');
  } catch (error) {
    console.error('TTS Error:', error);
    return Buffer.from('');
  }
}

/**
 * Call LLM agent
 */
async function callLLMAgent(
  text: string,
  language: string,
  conversationHistory: string[]
): Promise<{ intent: string; response: string }> {
  try {
    const historyStr = conversationHistory.join('\\n');
    const pythonScript = `
import sys
sys.path.insert(0, '/app/backend')
import json

# Mock LLM response based on intent detection
intent = "book" if "book" in '${text}'.lower() else "check"
response = f"Processing your {intent} request..."

print(json.dumps({
  "intent": intent,
  "response": response
}))
`;

    const result = execSync(`python3 -c "${pythonScript}"`, {
      encoding: 'utf-8',
      timeout: 10000,
    });

    return JSON.parse(result.trim());
  } catch (error) {
    console.error('LLM Error:', error);
    return {
      intent: 'unknown',
      response: "I'm having trouble processing your request. Please try again.",
    };
  }
}

export default router;
