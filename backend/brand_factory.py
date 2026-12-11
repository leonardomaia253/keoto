import os
import google.generativeai as genai
import json
from openai import OpenAI
from logger import logger

class BrandFactory:
    def __init__(self):
        # Gemini setup
        gemini_key = os.getenv("GEMINI_API_KEY")
        if gemini_key:
            genai.configure(api_key=gemini_key)
            self.model = genai.GenerativeModel(os.getenv('GEMINI_MODEL', 'gemini-3.8-flash'))
        else:
            self.model = None
            logger.warning("BRAND_FACTORY", "GEMINI_API_KEY ausente.")

        # OpenAI setup (DALL-E)
        openai_key = os.getenv("OPENAI_API_KEY")
        if openai_key:
            self.openai = OpenAI(api_key=openai_key)
        else:
            self.openai = None
            logger.warning("BRAND_FACTORY", "OPENAI_API_KEY ausente. Geração de imagens desabilitada.")

    def generate_image(self, prompt, size="1024x1024"):
        if not self.openai:
            return None
        
        try:
            logger.info("BRAND_FACTORY", f"Gerando imagem: {prompt[:50]}...")
            response = self.openai.images.generate(
                model="dall-e-3",
                prompt=prompt,
                size=size,
                quality="standard",
                n=1,
            )
            return response.data[0].url
        except Exception as e:
            logger.error("BRAND_FACTORY", f"Erro DALL-E: {e}")
            return None

    def generate_channel_identity(self, niche):
        if not self.model:
            return {"error": "Gemini não configurado"}

        logger.info("BRAND_FACTORY", f"Iniciando criação para nicho: {niche}")
        
        prompt = f"""
        Você é um estrategista de branding para YouTube.
        Crie uma identidade completa para um novo canal no nicho: {niche}.
        
        Retorne APENAS um JSON no formato:
        {{
          "channel_name": "Nome Criativo",
          "bio": "Bio curta e magnética",
          "about_section": "Texto longo para a aba Sobre",
          "logo_prompt": "Prompt em inglês para gerar o LOGO do canal",
          "banner_prompt": "Prompt em inglês para gerar o BANNER do canal",
          "target_keywords": ["keyword1", "keyword2"]
        }}
        """

        try:
            response = self.model.generate_content(prompt)
            data = json.loads(response.text.replace('```json', '').replace('```', ''))
            
            # Auto-generate visual assets
            data['logo_url'] = self.generate_image(data['logo_prompt'])
            data['banner_url'] = self.generate_image(data['banner_prompt'])
            
            return data
        except Exception as e:
            logger.error("BRAND_FACTORY", f"Erro: {e}")
            return {"error": str(e)}

if __name__ == "__main__":
    factory = BrandFactory()
    # test_data = factory.generate_channel_identity("Space Curiosities")
    # print(test_data)
