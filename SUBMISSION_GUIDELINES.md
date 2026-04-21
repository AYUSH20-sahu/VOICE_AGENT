# Submission Guidelines - Requirement 14

## Overview

This document provides complete submission requirements for the Voice AI Agent project, including GitHub repository setup, Loom video guidelines, and architecture diagram specifications.

---

## 1. GitHub Repository Setup

### Required Project Structure

```
voice-ai-agent/
├── src/                              # TypeScript backend source
│   ├── main.ts                       # Express server
│   └── routers/
│       ├── voice.ts                  # WebSocket handler
│       └── appointments.ts           # REST API
│
├── backend/                          # Python AI services
│   ├── services/
│   │   ├── stt.py                    # Speech-to-Text
│   │   ├── tts.py                    # Text-to-Speech
│   │   ├── language.py               # Language detection
│   │   └── campaign_service.py       # Reminders
│   └── utils/
│       ├── latency_logger.py         # Metrics
│       └── prompts.py                # Multilingual prompts
│
├── frontend/                         # Web interface
│   ├── index.html                    # UI markup
│   └── assets/
│       ├── css/
│       │   └── style.css             # Styling
│       └── js/
│           └── app.js                # Compiled frontend code
│
├── dist/                             # Compiled JavaScript (auto-generated)
│   ├── main.js
│   └── routers/
│       ├── voice.js
│       └── appointments.js
│
├── Readme.md                         # Main documentation
├── DETAILED_FILE_EXPLANATIONS.md     # File-by-file breakdown
├── SUBMISSION_GUIDELINES.md          # This file
├── ARCHITECTURE_DIAGRAM.md           # Architecture (text/Mermaid)
│
├── package.json                      # Node.js dependencies
├── tsconfig.json                     # TypeScript config
├── requirements.txt                  # Python dependencies
│
├── docker-compose.yml                # Service orchestration
├── Dockerfile                        # Container build
│ 
├── .env.example                      # Environment template
├── .gitignore                        # Git ignore rules
│
└── README_SUBMISSION.md              # Quick start guide
```

### GitHub README Requirements

**File: Readme.md**

Must Include:
1. **Project Title & Description**
   - Real-Time Multilingual Voice AI Agent for Clinical Appointment Booking
   - 2-3 sentence overview

2. **Features**
   - Real-time voice interaction
   - 17+ language support
   - Appointment management (create, reschedule, cancel)
   - Contextual memory (session + persistent)
   - Latency tracking (< 450ms target)
   - Outbound reminder campaigns

3. **Tech Stack**
   ```
   Backend: TypeScript/Node.js (Express.js)
   AI Services: Python (Whisper STT, TTS, Language Detection)
   Memory: Redis (sessions) + PostgreSQL (persistent)
   Frontend: HTML5/CSS3/TypeScript
   Deployment: Docker/Docker Compose
   ```

4. **Quick Start**
   ```bash
   # Clone repository
   git clone https://github.com/yourusername/voice-ai-agent.git
   cd voice-ai-agent

   # Setup environment
   cp .env.example .env
   # Edit .env with your credentials

   # Run with Docker (recommended)
   docker-compose up --build

   # Or run locally
   npm install
   npm run build
   npm start
   ```

5. **API Endpoints**
   - GET / → Health check
   - WS /voice/{patientId} → Voice interaction
   - POST /api/appointments/create → Book appointment
   - GET /api/appointments/list/{patientId} → List appointments
   - PUT /api/appointments/{id} → Reschedule
   - DELETE /api/appointments/{id} → Cancel

6. **Architecture Overview** (link to ARCHITECTURE_DIAGRAM.md)

7. **File Structure Documentation** (link to DETAILED_FILE_EXPLANATIONS.md)

8. **Testing Instructions**
   - Manual testing with curl examples
   - Unit test setup
   - Load testing with Artillery

9. **Deployment**
   - Docker instructions
   - Environment variables required
   - Port mappings

10. **Contributing & License**

### .gitignore Configuration

```
# Dependencies
node_modules/
venv/
__pycache__/
*.pyc

# Environment
.env
.env.local
.env.*.local

# Build outputs
dist/
build/

# Logs
*.log
logs/

# IDE
.vscode/
.idea/
*.swp

# OS
.DS_Store
Thumbs.db

# Testing
.coverage/
test_results/

# Cache
.pytest_cache/
.jest_cache/
```

### .env.example Template

```bash
# Server Configuration
HOST=0.0.0.0
PORT=8000
NODE_ENV=production

# Database
DATABASE_URL=postgresql://admin:password@localhost:5432/voice_ai
REDIS_URL=redis://localhost:6379

# API Keys
OPENAI_API_KEY=your_openai_api_key_here

# Application
APP_NAME=Voice AI Agent
DEBUG=False
LOG_LEVEL=INFO

# Feature Flags
ENABLE_VOICE=True
ENABLE_APPOINTMENTS=True
ENABLE_REMINDERS=True

# Performance
LATENCY_TARGET_MS=450
```

---

## 2. Loom Video Requirements

### Maximum Duration: 3 Minutes

**Focus Areas**:

### Video Segment 1: System Demo (1 minute)
1. **Show the Application Interface**
   - Open web browser
   - Navigate to http://localhost/
   - Show language selector (17 languages)
   - Show record button and conversation display
   - Show latency metrics panel

2. **Demo Complete Workflow**
   - Click record button
   - Speak: "I want to book an appointment"
   - Show transcription
   - Show agent response
   - Show latency breakdown

### Video Segment 2: Voice Interaction (1 minute)
1. **Multi-Turn Conversation**
   - User: "I need an appointment with Dr. Smith"
   - Agent: "When would you like to book?"
   - User: "Next Tuesday at 2 PM"
   - Agent: "Confirmed. Your appointment is booked."
   - Show all responses with latency

2. **Language Switching**
   - Switch language to Hindi
   - Speak in Hindi
   - Show agent responds in Hindi
   - Show language auto-detection working

3. **Conflict Handling**
   - Try to book same time twice
   - Show error message
   - Show alternative suggestions (e.g., 10:30 AM, 2:00 PM, 4:30 PM)

### Video Segment 3: Architecture Explanation (1 minute)
1. **Show Architecture Diagram**
   - Display STT component (Whisper)
   - Display Agent component (LLM)
   - Display Memory layers (Redis, PostgreSQL)
   - Display Tools (Appointments API)
   - Display Scheduling (Campaign Service)

2. **Explain Data Flow**
   - User speaks → Audio captured
   - Audio → STT (Whisper) → Text
   - Text → Language Detection → Language
   - Text + Language → LLM Agent → Response + Intent
   - Response → TTS → Audio
   - Audio + Metrics → Sent to client

3. **Performance Metrics**
   - Show latency breakdown:
     - STT: 250ms
     - Language: 15ms
     - Agent: 200ms
     - TTS: 130ms
     - Total: 420ms (under 450ms target)

### Video Quality Checklist
- ✓ Clear audio (easy to understand)
- ✓ Visible text (readable on camera)
- ✓ Good lighting
- ✓ Screen resolution 1080p or better
- ✓ No distracting background noise
- ✓ Professional tone and delivery
- ✓ Complete flow from start to finish

### Recording Tools Recommended
- Loom (loom.com)
- OBS Studio (free)
- ScreenFlow (Mac)
- Camtasia
- QuickTime (Mac)

### Loom Upload Checklist
- [ ] Upload to Loom.com
- [ ] Make video public/shareable
- [ ] Copy shareable link
- [ ] Include link in GitHub README
- [ ] Title: "Voice AI Agent - System Demo"
- [ ] Description includes:
  - GitHub repo link
  - Tech stack
  - Key features demonstrated
  - Architecture overview

---

## 3. Architecture Diagram Requirements

### Diagram Format
- **Required Format**: PNG or PDF
- **Alternative**: Mermaid diagram (markdown rendering)
- **Minimum Resolution**: 1920x1080 pixels
- **File Size**: < 2MB

### Required Components

**1. STT Component (Whisper)**
```
Input: Audio (WAV/MP3)
  ↓
Whisper API (OpenAI)
  ↓
Output: Transcribed Text + Confidence
Timeline: 200-300ms
```

**2. Agent Component (LLM)**
```
Input: Text + Conversation History + Language
  ↓
Intent Extraction
  ↓
LLM Processing (GPT-4)
  ↓
Tool Selection (Appointment APIs)
  ↓
Output: Response + Intent
Timeline: 150-250ms
```

**3. Memory Component (Dual Tier)**
```
Hot Memory (Redis):
  - Session State (30min TTL)
  - Conversation Context (30min TTL)
  - Latency Metrics (7day TTL)
  - Response Time: < 5ms

Cold Memory (PostgreSQL):
  - Appointments (persistent)
  - Patients (persistent)
  - Logs (persistent)
  - Response Time: 15-50ms
```

**4. Tools Component (Appointments API)**
```
Available Tools:
  - CREATE appointment
  - LIST appointments
  - RESCHEDULE appointment
  - CANCEL appointment
  - CHECK availability
  
All include:
  - Input validation
  - Conflict detection
  - Error handling
```

**5. Scheduling Component (Campaign Service)**
```
Background Service:
  - Monitor appointments (daily check)
  - Send reminders (24 hours before)
  - Via: WebSocket + TTS
  - Status tracking: reminder_sent flag
```

### Mermaid Diagram Example

```mermaid
graph LR
    A["🎤 User Voice Input"] -->|Base64 Audio| B["STT<br/>Whisper API<br/>200-300ms"]
    B -->|Text| C["Language<br/>Detection<br/>10-20ms"]
    C -->|Language| D["LLM Agent<br/>GPT-4<br/>150-250ms"]
    D -->|Intent + Response| E["TTS<br/>Speech Synthesis<br/>100-150ms"]
    E -->|Audio + Metrics| F["🔊 User Response"]
    
    D -->|Tool Call| G["Appointments API<br/>POST/GET/PUT/DELETE"]
    G -->|Result| D
    
    D -.->|Session Data| H["Redis Cache<br/>Hot Memory<br/>5ms"]
    G -.->|Persistent Data| I["PostgreSQL<br/>Cold Memory<br/>15-50ms"]
    
    J["Campaign Service<br/>Background Job"] -->|Query| I
    J -->|Send Reminders| A
    
    style B fill:#4CAF50
    style C fill:#2196F3
    style D fill:#FF9800
    style E fill:#F44336
    style G fill:#9C27B0
    style H fill:#00BCD4
    style I fill:#607D8B
    style J fill:#8BC34A
```

### Diagram Sections

**Section 1: Real-Time Voice Processing Pipeline**
```
User speaks
  ↓
Frontend (HTML5 Audio API)
  ↓
WebSocket connection to /voice/{patientId}
  ↓
Backend (Express.js)
  ↓
[STT] Whisper API (Python)
  ↓
[Language] Language Detection (Python)
  ↓
[Agent] LLM Processing (GPT-4)
  ↓
[Tools] Appointment APIs (TypeScript)
  ↓
[Memory] Redis/PostgreSQL
  ↓
[TTS] Speech Synthesis (Python)
  ↓
WebSocket response
  ↓
Frontend displays response + plays audio
```

**Section 2: Data Storage Architecture**
```
┌─────────────────────────────────────┐
│    Redis (In-Memory Cache)          │
├─────────────────────────────────────┤
│ session:{sessionId}                 │
│ conversation_history                │
│ latency_metrics                     │
│ TTL: 30min - 7days                  │
└─────────────────────────────────────┘
         ↓ (data sync)
┌─────────────────────────────────────┐
│   PostgreSQL (Persistent Storage)   │
├─────────────────────────────────────┤
│ appointments table                  │
│ patients table                      │
│ audit_logs table                    │
│ Permanent retention                 │
└─────────────────────────────────────┘
```

**Section 3: Deployment Architecture**
```
┌──────────────────────────────────────────┐
│         Docker Container                 │
├──────────────────────────────────────────┤
│                                          │
│  ┌────────────────────────────────────┐  │
│  │   Node.js Runtime                  │  │
│  │   - Express.js Server              │  │
│  │   - TypeScript Compiled Code       │  │
│  └────────────────────────────────────┘  │
│                ↓                         │
│  ┌────────────────────────────────────┐  │
│  │   Python Runtime                   │  │
│  │   - STT Service                    │  │
│  │   - TTS Service                    │  │
│  │   - Language Detection             │  │
│  │   - Campaign Service               │  │
│  └────────────────────────────────────┘  │
│                ↓                         │
│  ┌────────────────────────────────────┐  │
│  │   Docker Compose Services          │  │
│  │   - Redis (Port 6379)              │  │
│  │   - PostgreSQL (Port 5432)         │  │
│  │   - Nginx (Port 80)                │  │
│  └────────────────────────────────────┘  │
│                                          │
└──────────────────────────────────────────┘
```

### Diagram Creation Tools

**Option 1: Mermaid (Markdown)**
- Tool: https://mermaid.live/
- Export as PNG/SVG
- Include in README as markdown

**Option 2: Draw.io**
- Tool: https://draw.io
- Create professional diagram
- Export as PNG/PDF
- Upload to repository

**Option 3: Lucidchart**
- Tool: https://lucidchart.com
- Create flowchart
- Export as PNG/PDF

**Option 4: Custom Graphics**
- Adobe Illustrator
- Figma
- PowerPoint

### File Placement
- Save as: `ARCHITECTURE_DIAGRAM.png` or `.pdf`
- Alternative: Include in Readme.md as Mermaid diagram
- Include text description with each component

---

## 4. Submission Checklist

### GitHub Repository
- [ ] Repository name: `voice-ai-agent` or similar
- [ ] GitHub URL public and shareable
- [ ] All source files included (no binaries or secrets)
- [ ] .gitignore properly configured
- [ ] README.md with complete setup instructions
- [ ] DETAILED_FILE_EXPLANATIONS.md included
- [ ] SUBMISSION_GUIDELINES.md included
- [ ] ARCHITECTURE_DIAGRAM.md or image included
- [ ] .env.example template provided
- [ ] package.json with all dependencies
- [ ] tsconfig.json present
- [ ] Docker files included (Dockerfile, docker-compose.yml)
- [ ] Python requirements.txt present
- [ ] Frontend files complete (HTML, CSS, JS)
- [ ] No .env file (only .env.example)
- [ ] No node_modules/ folder
- [ ] No dist/ folder (auto-generated)
- [ ] Git commit history (meaningful commits)
- [ ] MIT or Apache license included

### Loom Video
- [ ] 3 minutes or less
- [ ] Clear audio and video
- [ ] Shows system demo
- [ ] Shows voice interaction
- [ ] Shows architecture explanation
- [ ] Includes latency metrics display
- [ ] Shows multi-language support
- [ ] Shows error handling
- [ ] Professional presentation
- [ ] Loom link shared (public/unlisted)
- [ ] Link included in GitHub README
- [ ] Video title: "Voice AI Agent - System Demo"

### Architecture Diagram
- [ ] PNG format (1920x1080+) or PDF
- [ ] Shows STT component (Whisper)
- [ ] Shows Agent component (LLM)
- [ ] Shows Memory components (Redis + PostgreSQL)
- [ ] Shows Tools/APIs (Appointments)
- [ ] Shows Scheduling component (Campaign)
- [ ] Shows data flow clearly
- [ ] Shows latency at each stage
- [ ] Includes legend/labels
- [ ] Professional appearance
- [ ] File size < 2MB
- [ ] Included in repository
- [ ] Referenced in README

### Code Quality
- [ ] TypeScript compiles with 0 errors
- [ ] Code is well-documented
- [ ] No hardcoded API keys
- [ ] Environment variables used
- [ ] Error handling implemented
- [ ] Input validation present
- [ ] Database operations safe (no SQL injection)
- [ ] Code follows conventions
- [ ] No console.log in production code
- [ ] Tests documented (if included)

### Documentation Quality
- [ ] README is comprehensive
- [ ] Setup instructions are clear
- [ ] Architecture is explained
- [ ] All files documented
- [ ] Dependencies listed
- [ ] Configuration explained
- [ ] API endpoints documented
- [ ] Error codes documented
- [ ] Examples provided
- [ ] Contact/support info included

---

## 5. Final Submission Format

### Email Subject
```
[Submission] Voice AI Agent - Clinical Appointment Booking System
```

### Email Body
```
Project Name: Voice AI Agent
Submitted by: [Your Name]
Date: April 20, 2026

Links:
- GitHub Repository: [URL]
- Loom Video: [URL]
- Architecture Diagram: [URL or attached file]

Summary:
Brief description of what was built and key features.

Highlights:
- Real-time voice interaction via WebSocket
- 17+ language support with auto-detection
- Complete appointment lifecycle management
- 2-tier memory design (Redis + PostgreSQL)
- Latency tracking (< 450ms target)
- Production-ready Docker deployment

Technologies:
- Frontend: HTML5, CSS3, TypeScript
- Backend: Express.js, TypeScript, Node.js
- AI Services: Python (Whisper, TTS, Language Detection)
- Database: Redis, PostgreSQL
- Deployment: Docker, Docker Compose
```

---

## 6. Post-Submission Verification

After submission, verify:
1. GitHub repository is public and accessible
2. Loom video plays without errors
3. Architecture diagram is visible and clear
4. README renders properly on GitHub
5. All links are working
6. Code builds without errors (`npm run build`)
7. Docker setup works (`docker-compose up --build`)
8. All files are present and correct

