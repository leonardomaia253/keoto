from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from brand_factory import BrandFactory
from pydantic import BaseModel
import os

app = FastAPI(title="Keoto Backend API")

# Enable CORS for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, replace with your Railway frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

factory = BrandFactory()

class BrandRequest(BaseModel):
    niche: str

@app.get("/")
def read_root():
    return {"status": "online", "message": "Keoto Backend AI Engine is running"}

@app.post("/generate-brand")
async def generate_brand(request: BrandRequest):
    try:
        result = factory.generate_channel_identity(request.niche)
        if not result or "error" in result:
            raise HTTPException(status_code=500, detail=result.get("error", "Erro desconhecido"))
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
