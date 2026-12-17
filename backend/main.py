
import os
import json
from pydantic import BaseModel
from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from google.genai import types

load_dotenv()

app = FastAPI(title="NaviVoice API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"message": "NaviVoice backend is running!"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.post("/analyze")
def analyze_environment(file: UploadFile = File(...)):

    # 1. Validate the uploaded image
    if file.content_type not in ["image/jpeg", "image/png", "image/webp"]:
        raise HTTPException(
            status_code=400,
            detail="Please upload a JPEG, PNG, or WEBP image."
        )

    image_bytes = file.file.read()

    if len(image_bytes) > 8 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="Image must be smaller than 8 MB."
        )

    # 2. Check API configuration
    api_key = os.getenv("GEMINI_API_KEY")
    model = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")

    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured."
        )

    # 3. Give Gemini its instructions
    prompt = """
    You are NaviVoice, an accessibility-focused environmental
    description assistant for blind and low-vision users.

    Analyze the attached image of a possible public washroom.

    Identify only objects that are visibly supported by the image.

    Return valid JSON with exactly these keys:

    {
      "environment_summary": "Brief description",
      "landmarks": [
        {
          "name": "Object name",
          "relative_position": "Position relative to visible surroundings",
          "evidence": "What visual evidence supports this",
          "confidence": "high, medium, or low"
        }
      ],
      "possible_hazards": [
        {
          "description": "Visible potential hazard",
          "relative_position": "Approximate visible position",
          "confidence": "high, medium, or low"
        }
      ],
      "limitations": [
        "Things that cannot be reliably determined from this image"
      ]
    }

    Rules:
    - Do not invent objects or locations.
    - Do not claim exact distances.
    - Do not assume an unseen entrance or room layout.
    - Do not claim a route is safe to walk.
    - If something is uncertain, say so.
    - If the image is not a washroom, describe that honestly.
    - Return JSON only, without markdown fences.
    """

    try:
        # 4. Send image and prompt to Gemini
        client = genai.Client(api_key=api_key)

        response = client.models.generate_content(
            model=model,
            contents=[
                prompt,
                types.Part.from_bytes(
                    data=image_bytes,
                    mime_type=file.content_type
                )
            ],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                temperature=0.2
            )
        )

        # 5. Convert Gemini's response into JSON
        result = json.loads(response.text)

        return {
            "success": True,
            "analysis": result
        }

    except json.JSONDecodeError:
        raise HTTPException(
            status_code=502,
            detail="Gemini returned an invalid JSON response."
        )

    except Exception as error:
        print("Gemini analysis error:", str(error))
        raise HTTPException(
            status_code=502,
            detail="Unable to analyze the image. Please try again."
        )

class ChatRequest(BaseModel):
    question: str
    analysis: dict
    conversation_history: list = []
    language: str = "English"
    

@app.post("/chat")
def chat_with_navivoice(request: ChatRequest):

    api_key = os.getenv("GEMINI_API_KEY")
    model = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")

    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="Gemini API key is not configured."
        )

    if not request.question.strip():
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty."
        )

    try:
        client = genai.Client(api_key=api_key)

        prompt = f"""
        You are NaviVoice, a voice-first environmental
        description assistant for blind and low-vision users.

        You have been given a visual analysis of a washroom.

        SESSION SCANS AND ENVIRONMENT INFORMATION:
        {json.dumps(request.analysis)}

        PREVIOUS CONVERSATION:
        {json.dumps(request.conversation_history)}

        USER QUESTION:
        {request.question}

        RESPONSE LANGUAGE:
        {request.language}

        INSTRUCTIONS:

        1. Answer using only the supplied environment information.
        2. Never invent objects, locations, distances or directions.
        3. If the information is unavailable, clearly say so.
        4. Use simple, natural, conversational English.
        5. Keep answers concise and suitable for speech.
        6. Never claim that a route is safe to walk.
        7. Never give exact navigation instructions based only
           on a single image.
        8. If the user asks about something not visible,
           explain that another camera scan may help.
        9. The user may have captured multiple images during one session.
        10. Treat each scan as a separate observation.
        11. Do not assume two objects are physically connected just
            because they appear in different scans.
        12. If observations conflict, explain the uncertainty.
        13. Do not combine relative positions from separate views
            into an invented floor plan.
        14. Respond in the requested response language.
        15. Use natural, simple spoken language.
        16. Do not switch languages unnecessarily.
        Return only the conversational answer.
        """

        response = client.models.generate_content(
            model=model,
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.2
            )
        )

        return {
            "success": True,
            "answer": response.text.strip()
        }

    except Exception as error:
        print("NaviVoice chat error:", str(error))

        raise HTTPException(
            status_code=502,
            detail="NaviVoice could not answer right now."
        )
