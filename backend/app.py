from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from PIL import Image
import base64, io
import os
import uvicorn
from dotenv import load_dotenv

load_dotenv()

from rewire_final_model import extract_visual_scores

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class AnalyzeRequest(BaseModel):
    image: str

@app.post("/api/analyze")
async def analyze(request: AnalyzeRequest):
    try:
        image_data = request.image.split(",")[1]
        image = Image.open(io.BytesIO(base64.b64decode(image_data)))
        visual_scores = extract_visual_scores(image)
        return {"visual": visual_scores}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

class ForgotPasswordRequest(BaseModel):
    email: str

@app.post("/api/auth/forgot-password")
async def forgot_password(request: ForgotPasswordRequest):
    email = request.email.strip()
    if not email:
        raise HTTPException(status_code=400, detail="Email is required")
    return {"message": "Reset link sent if account exists"}

if __name__ == "__main__":
    uvicorn.run("app:app", port=5000, reload=True)