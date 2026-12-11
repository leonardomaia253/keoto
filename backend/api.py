from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from brand_factory import BrandFactory
from pydantic import BaseModel, Field
from dotenv import load_dotenv
import os
load_dotenv()
app = FastAPI(title="Clipa API", version="1.0.0")
# Enable CORS for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
factory = BrandFactory()
class BrandRequest(BaseModel):
    niche: str = Field(min_length=1, max_length=160)
@app.get("/")
def read_root():
    return {"status": "online", "message": "Clipa API is running"}
@app.get("/health")
def health():
    return {"status": "ok", "service": "clipa-api"}
@app.post("/generate-brand")
async def generate_brand(request: BrandRequest):
    if not request.niche.strip():
        raise HTTPException(status_code=422, detail="Informe um nicho para gerar a identidade.")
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
