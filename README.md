# LifeLens: An Intelligent Digital Memory Assistant for Dementia Patients

> **LifeLens** is an AI-powered digital memory assistant and healthcare platform designed to help individuals living with dementia, Alzheimer's, and memory loss reconnect with meaningful personal memories.

---

## 🌟 Executive Summary & Core Objective

Dementia and Alzheimer's patients often experience progressive memory fragmentation, yet their long-term autobiographical recall can be profoundly stimulated when presented with multi-sensory anchors (photographs, official certificates, and familiar family voice notes). 

LifeLens allows caregivers to upload fragmented life artifacts. The system processes these files through a 5-Stage AI pipeline, correlates related files into unified **Memory Events**, and publishes confirmed memories to a chronological **Digital Memory Twin**. Patients can then interact with a warm, voice-enabled **AI Memory Companion** that answers questions strictly using the patient's verified personal memories with a **zero-hallucination guarantee**.

---

## 🧠 Core Innovation: The Memory Builder Engine

The most critical component of LifeLens is the **Memory Builder** (Stage 4 of the pipeline). Rather than keeping uploaded media as disconnected files, the Memory Builder calculates multi-attribute similarity across people, dates, geographic locations, and semantic themes to fuse related assets into a single comprehensive memory.

### Correlation Formula

$$\text{Correlation Score} = 0.45 \cdot \text{PeopleOverlap} + 0.25 \cdot \text{DateCloseness} + 0.15 \cdot \text{LocationProximity} + 0.15 \cdot \text{SemanticOverlap}$$

When the weighted correlation score meets or exceeds the threshold ($\ge 0.40$), the Memory Builder:
1. Merges the new media asset into the matching `MemoryEvent`.
2. Appends the asset to `sourceFiles` for full evidence traceability.
3. Invokes the LLM narrative synthesis engine to combine multi-source evidence into a cohesive autobiographical summary.
4. Marks the memory for caregiver review (`caregiverReviewed: false`) prior to publishing to the patient's Digital Memory Twin.

#### Multi-Source Fusion Example (Included in Demo Dataset):
```
Wedding Photograph (Raj & Sunita) 
+ Official Marriage Registration Certificate (CHD/MR/1985/0429)
+ Voice Recording ("Crisp sunny afternoon in Chandigarh...")
                ↓
    [ Memory Builder Engine ]
                ↓
  Unified "Wedding Ceremony with Sunita" Memory Event
  (Preserves all 3 raw sources for clinical traceability)
```

---

## 🚀 5-Stage AI Processing Pipeline

1. **Stage 1 — Upload:** Caregiver uploads photos, audio voice notes, documents, or video clips with optional metadata (date, place, people, notes).
2. **Stage 2 — AI Extraction:**
   - **Images:** Vision AI identifies people, scene context, objects, and setting.
   - **Audio:** Whisper / Speech-to-Text generates high-accuracy transcripts.
   - **Documents:** OCR (PaddleOCR / Tesseract) extracts official records, certificates, and dates.
   - **Videos:** Key frame extraction and dual speech-vision transcription.
3. **Stage 3 — Information Extraction:** LLM converts extracted raw data into structured candidate JSON with confidence metrics.
4. **Stage 4 — Memory Builder:** Multi-attribute correlation engine matches or creates candidate `MemoryEvent`s and generates semantic embeddings.
5. **Stage 5 — Caregiver Verification & RAG Publishing:** Caregiver reviews and confirms the memory (`caregiverReviewed: true`), activating it for the patient's **Digital Memory Twin** and the **AI Memory Companion**.

---

## 💻 Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS v4, React Router v7, Axios, Lucide React, Canvas Confetti |
| **Backend** | Node.js, Express.js, REST Architecture, JWT Authentication, bcryptjs, Multer |
| **Database** | MongoDB Atlas / Local MongoDB + Mongoose (*with automatic zero-config in-memory fallback for portable evaluations*) |
| **AI Layer** | Pluggable Provider Architecture (Vision AI, Whisper Speech-to-Text, OCR, LLM Narrative Structuring, Vector Embeddings + Cosine Semantic Store) |

---

## 🔑 Demo Dataset & Out-of-the-Box Credentials

LifeLens comes with a complete pre-populated demo dataset:
- **Caregiver Account:**
  - Email: `caregiver@lifelens.health`
  - Password: `Lifelens123!`
- **Demo Patient:** **Raj Kumar** (Born June 12, 1955 in Chandigarh)
- **Pre-Populated Life Events:**
  1. *Childhood:* Childhood School Days in Sector 16 (1965)
  2. *Education:* Graduation from Punjab Engineering College (1979)
  3. *Career:* First Job as Assistant Engineer at PSEB (1980)
  4. *Marriage (Multi-Source Fused):* Wedding Ceremony with Sunita (1985-02-15) — Fused from 3 sources
  5. *Family:* Birth of Son Rahul at PGI Hospital (1990)
  6. *Career Achievement:* Distinguished Public Service Award (2005)
- **Patient PIN Mode:** `1234`

---

## 🛠️ Installation & Running the Project

### Prerequisites
- Node.js v18+ (tested on Node v25)
- npm v9+

### 1. Clone & Install Dependencies
```bash
# Clone the repository
git clone https://github.com/your-repo/LifeLens.git
cd LifeLens

# Install all dependencies (root, backend, and frontend)
npm run install:all
```

### 2. Environment Configuration
Copy the example environment file and configure your settings:
```bash
cp backend/.env.example backend/.env
```

Key environment variables in `backend/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/lifelens
JWT_SECRET=your_secure_random_secret_here
VISION_PROVIDER=mock      # mock | openai | gemini
SPEECH_PROVIDER=mock      # mock | openai | gemini
OCR_PROVIDER=mock         # mock | gemini
LLM_PROVIDER=mock         # mock | openai | gemini
EMBEDDING_PROVIDER=mock   # mock | openai | gemini
OPENAI_API_KEY=           # Optional: Provide to enable live OpenAI
GEMINI_API_KEY=           # Optional: Provide to enable live Gemini
MAX_UPLOAD_SIZE_MB=25
FRONTEND_URL=http://localhost:5173
ALLOW_DEMO_SEED=true
```

### 3. Seed Demo Data (Optional / Automated)
```bash
npm run seed
```

### 4. Start Development Servers
Run both backend and frontend concurrently with a single command:
```bash
npm run dev
```

- **Frontend Application:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000/api`
- **Health Check:** `http://localhost:5000/api/health`

---

## 🧭 Application Structure & Routing

### Frontend Routes (`/frontend/src/pages/`)
- `/login` — Caregiver Authentication, Instant Demo Login, and Patient PIN Entry
- `/register` — New Caregiver Registration
- `/dashboard` — Caregiver Analytics, Recent Memories Feed, and Pipeline Metrics
- `/patients` — Patient Profiles Directory & Profile Creator
- `/patients/:id` — Patient Biographical Overview & Anchor Cues
- `/patients/:id/upload` — Multimedia Ingestion & 4-Stage Live AI Pipeline
- `/patients/:id/memories` — Memory Builder Verification Hub & Stage 5 Review Queue
- `/patients/:id/timeline` — The **Digital Memory Twin** (Visual Chronological Timeline)
- `/patients/:id/companion` — The **AI Memory Companion** (Voice-Enabled Grounded RAG Chat)
- `/patient-view/:id` — Simplified Elderly-Accessible Patient Experience

### REST API Endpoints (`/backend/src/routes/`)
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/patient-pin-login`
- `GET /api/patients`, `POST /api/patients`, `GET /api/patients/:id`, `PUT /api/patients/:id`, `DELETE /api/patients/:id`
- `POST /api/uploads/:patientId` (Multipart upload for image, audio, video, document)
- `POST /api/ai/:mediaFileId/process`, `POST /api/ai/patient/:patientId/process-all`
- `GET /api/memories/:patientId`, `PUT /api/memories/:id`, `POST /api/memories/:id/confirm`, `GET /api/memories/:patientId/search`
- `GET /api/timeline/:patientId` (Returns confirmed chronological life events)
- `POST /api/chat/:patientId` (RAG semantic retrieval and grounded response generation)
- `GET /api/stats/dashboard` (Caregiver dashboard metrics)
- `POST /api/seed/run` (One-click seed reset endpoint)

---

## 🔒 Security, Privacy & Trust Mechanisms

1. **Strict Grounding / Zero Hallucination Guarantee:** The AI Memory Companion answers *only* from verified, caregiver-confirmed memory records. If the answer cannot be retrieved, the companion strictly returns:
   > *"I don't have enough information in your memories to answer that."*
2. **Caregiver Review Gate (Stage 5):** Unconfirmed events (`caregiverReviewed: false`) are excluded from patient timelines and RAG chat retrieval until approved.
3. **Password & Token Security:** Passwords hashed with `bcryptjs` (salt rounds: 10); JWT tokens scoped with role (`caregiver` vs `patient_mode`) and strict patient ownership enforcement across all patient, memory, AI, timeline, chat, and `/uploads/:filename` routes.
4. **Input & Upload Sanitization:** Server-side extension + MIME validation, 25MB file size limits, auth rate limiting, CORS origin allowlisting, and parameterized ODM queries.

---

## 📄 License
MIT License. Built with care for dementia and Alzheimer's patients and their dedicated caregivers.
