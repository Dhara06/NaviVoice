# NaviVoice

NaviVoice is a voice-first accessibility assistant that helps blind and low-vision users understand their surroundings. It captures a photo with the device camera, sends it to a FastAPI backend for analysis with Google Gemini, and speaks the result aloud. Users can ask follow-up questions and maintain a short session history across multiple camera scans.

The project also supports English and Hindi voice input and output.

## Features

- Camera-based environment scanning
- AI-generated descriptions of visible landmarks and possible hazards
- Voice recognition and spoken responses
- English and Hindi language support
- Follow-up questions grounded in current and previous scans
- Multiple scans within one session
- Voice commands for scanning, repeating, pausing, changing language, starting a new session, stopping, and closing
- Basic low-light detection before image analysis
- Automatic camera and microphone cleanup when the app is closed or hidden

## Project structure

```text
NaviVoice/
├── backend/
│   ├── main.py          # FastAPI application and Gemini integration
│   ├── requirements.txt # Python dependencies
│   └── .gitignore
└── navivoice/
    ├── src/
    │   ├── App.jsx
    │   └── components/
    │       └── CameraCapture.jsx
    ├── public/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── vercel.json
```

## Technology stack

**Frontend**

- React 19
- Vite 8
- Tailwind CSS 4
- Web Speech API
- MediaDevices camera API

**Backend**

- Python
- FastAPI
- Uvicorn
- Google Gen AI SDK
- python-dotenv

## Prerequisites

- Windows 10 or 11
- Node.js 20 or newer
- npm
- Python 3.10 or newer
- A Google Gemini API key
- A browser that supports camera access, Web Speech recognition, and speech synthesis
- HTTPS for camera access in production

Camera, microphone, and speech features work best in a current version of Chrome or Edge. Voice recognition support varies by browser.

## Local setup

### 1. Configure the backend

Open a terminal in the repository root.

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

Create `backend/.env`:

```dotenv
GEMINI_API_KEY=your_gemini_api_key
# Optional:
# GEMINI_MODEL=gemini-model-name
```

Start the API:

```powershell
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`.

Useful API locations:

- `http://localhost:8000/`
- `http://localhost:8000/health`
- `http://localhost:8000/docs` for the interactive Swagger API documentation

### 2. Configure and start the frontend

Open a second terminal in the repository root:

```powershell
cd navivoice
npm install
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`.

Vite proxies `/api` to `http://localhost:8000` during local development. No frontend API key is required.

## Using NaviVoice

1. Open the app and tap **Tap to start Netra**.
2. Allow camera and microphone permissions.
3. Hold the phone upright and facing forward.
4. Say **scan** or tap the **Scan** button.
5. Listen to the hazard and environment description.
6. Say **Netra** followed by a question, for example: “Netra, where is the door?”
7. Capture another scan or use the same session for follow-up questions.

### Voice commands

| English | Hindi | Action |
|---|---|---|
| `scan` | `स्कैन` or `देखो` | Capture and analyze a photo |
| `repeat` | `दोबारा` | Repeat the last response |
| `stop` | `रुको` or `स्टॉप` | Stop the current task |
| `pause` | `ठहरो` | Pause voice listening |
| `help` | `मदद` | List available commands |
| `Hindi` | `हिंदी` | Switch to Hindi |
| `English` | `इंग्लिश` | Switch to English |
| `new session` | `नया सत्र` | Clear the current session history |
| `close` | `बंद करो` | Close camera and microphone |

## API overview

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Return a backend status message |
| `GET` | `/health` | Health check |
| `POST` | `/analyze` | Analyze a JPEG, PNG, or WebP image |
| `POST` | `/chat` | Answer a question using scan and conversation context |

`POST /analyze` accepts a multipart form with an image in the `file` field and limits uploads to 8 MB.

`POST /chat` expects:

```json
{
  "question": "Where is the door?",
  "analysis": {},
  "conversation_history": [],
  "language": "English"
}
```

## Build and quality checks

Build the frontend:

```powershell
cd navivoice
npm run build
```

Run frontend lint checks:

```powershell
npm run lint
```

Preview the frontend production build:

```powershell
npm run preview
```

## Deployment

The frontend includes a Vercel rewrite from `/api/:path*` to the configured backend URL. The backend must be deployed and publicly accessible. Update `navivoice/vercel.json` if the backend URL changes.

Set `GEMINI_API_KEY` and, when needed, `GEMINI_MODEL` in the backend deployment environment. Do not place the API key in frontend source code or commit it to the repository.

## Safety and limitations

NaviVoice is intended as an assistance tool, not a replacement for human judgment or physical navigation aids. The model can make mistakes, may miss hazards, and does not verify exact distances or route safety.

The backend is designed to avoid inventing unseen objects or locations, but users should still verify important details independently and exercise caution in unfamiliar or potentially hazardous environments.

## Troubleshooting

- **The camera does not open:** Allow camera and microphone permissions in the browser and serve the app through localhost or HTTPS.
- **Speech recognition is unavailable:** Try Chrome or Edge and confirm the site has microphone permission.
- **The backend returns “Gemini API key is not configured”:** Confirm `GEMINI_API_KEY` exists in `backend/.env` or the deployment environment.
- **The frontend cannot reach the API:** Make sure FastAPI is running on port `8000`, or verify the Vercel backend rewrite and deployment URL.
- **The image is rejected:** Upload or capture a JPEG, PNG, or WebP smaller than 8 MB.
