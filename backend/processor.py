import os
import json
import asyncio
import whisper
import google.generativeai as genai
import moviepy.editor as mp
from moviepy.video.VideoClip import TextClip
from moviepy.video.compositing.CompositeVideoClip import CompositeVideoClip
from moviepy.audio.AudioClip import AudioArrayClip
import edge_tts

class VideoProcessor:
    def __init__(self, model_size="base"):
        self.model_size = model_size
        self._model = None
        
        # Configure Gemini
        gemini_key = os.getenv("GEMINI_API_KEY")
        if gemini_key:
            genai.configure(api_key=gemini_key)
            self.gemini_model = genai.GenerativeModel(os.getenv('GEMINI_MODEL', 'gemini-3.8-flash'))
        else:
            self.gemini_model = None

    @property
    def model(self):
        if self._model is None:
            print(f"Carregando modelo Whisper ({self.model_size})...")
            # Force model to use CPU/GPU correctly and handle errors
            try:
                self._model = whisper.load_model(self.model_size)
            except Exception as e:
                print(f"Erro ao carregar Whisper: {e}")
                raise
        return self._model

    def transcribe(self, video_path):
        """
        Transcreve o áudio do vídeo usando Whisper.
        Retorna uma lista de segmentos com start, end e text.
        """
        print(f"Iniciando transcrição de {video_path}...")
        try:
            result = self.model.transcribe(video_path, verbose=False)
            return result.get("segments", [])
        except Exception as e:
            print(f"Erro na transcrição: {e}")
            return []

    def download_video(self, url, output_path):
        import subprocess
        print(f"Baixando vídeo de: {url}...")
        try:
            subprocess.run(["yt-dlp", "-f", "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best", "-o", output_path, url], check=True)
            return output_path
        except Exception as e:
            print(f"Erro ao baixar vídeo: {e}")
            return None

    def find_viral_segments(self, transcript_segments, min_duration=30, max_duration=60):
        """
        Usa o Gemini para identificar os momentos mais virais baseados na transcrição.
        """
        print("Analisando transcrição com Gemini para encontrar momentos virais...")
        
        if not transcript_segments:
            return [{"start": 0, "end": min_duration, "caption": "Sem transcrição", "script": ""}]

        if not self.gemini_model:
            print("AVISO: GEMINI_API_KEY não configurada. Usando lógica de 60s iniciais.")
            return [{"start": 0, "end": max_duration, "caption": "Gancho Inicial", "script": "Bem vindos ao canal."}]

        # Preparar texto para o Gemini
        full_text = "\n".join([f"[{s['start']:.2f}-{s['end']:.2f}] {s['text']}" for s in transcript_segments])
        
        prompt = f"""
        Você é um especialista em viralização de vídeos.
        Analise a transcrição e identifique um momento impactante entre {min_duration} e {max_duration} segundos.
        
        Retorne APENAS um JSON no formato:
        {{
          "start": tempo_inicio, 
          "end": tempo_fim, 
          "caption": "Legenda Viral",
          "script": "Roteiro curto para narração de introdução (máximo 5 segundos)"
        }}
        
        Transcrição:
        {full_text}
        """

        try:
            response = self.gemini_model.generate_content(prompt)
            text_response = response.text
            if "```json" in text_response:
                text_response = text_response.split("```json")[1].split("```")[0].strip()
            
            data = json.loads(text_response)
            return [data] if isinstance(data, dict) else data
        except Exception as e:
            print(f"Erro ao processar com Gemini: {e}")
            return [{"start": 0, "end": max_duration, "caption": "Erro na IA", "script": ""}]

    async def generate_narration(self, text, output_path, voice="pt-BR-AntonioNeural"):
        """
        Gera áudio de narração usando Edge-TTS.
        """
        print(f"Gerando narração: '{text}'...")
        communicate = edge_tts.Communicate(text, voice)
        await communicate.save(output_path)
        return output_path

    def create_clip(self, input_path, output_path, start_time, end_time, transcript_segments, narration_text=None):
        print(f"Criando corte de {start_time}s até {end_time}s...")
        
        video = mp.VideoFileClip(input_path).subclip(start_time, end_time)
        
        # Audio Ducking se houver narração
        final_audio = video.audio
        if narration_text:
            tts_path = "temp_narration.mp3"
            asyncio.run(self.generate_narration(narration_text, tts_path))
            
            narration_audio = mp.AudioFileClip(tts_path)
            # Ducking: Baixar áudio original para 20% durante a narração
            original_audio_ducked = video.audio.volumebalance(level=0.2)
            # Sobrepor narração (começa no início do clip)
            final_audio = mp.CompositeAudioClip([
                original_audio_ducked.set_end(narration_audio.duration),
                narration_audio,
                video.audio.set_start(narration_audio.duration)
            ])
        
        # Adjust aspect ratio to 9:16 (vertical)
        w, h = video.size
        target_ratio = 9/16
        current_ratio = w/h
        
        if current_ratio > target_ratio:
            new_w = h * target_ratio
            video = video.crop(x_center=w/2, width=new_w)
        else:
            new_h = w / target_ratio
            video = video.crop(y_center=h/2, height=new_h)
        
        video = video.resize(height=1920).set_audio(final_audio)
        
        # Captions
        clips = [video]
        for segment in transcript_segments:
            if segment["start"] >= start_time and segment["end"] <= end_time:
                rel_start = segment["start"] - start_time
                rel_end = segment["end"] - start_time
                
                txt_clip = TextClip(
                    segment["text"].upper(), 
                    fontsize=80, 
                    color='yellow', 
                    font='Arial-Bold',
                    stroke_color='black',
                    stroke_width=2,
                    method='caption',
                    size=(video.w * 0.8, None)
                ).set_start(rel_start).set_end(rel_end).set_position(('center', video.h * 0.8))
                
                clips.append(txt_clip)

        final_video = CompositeVideoClip(clips)
        final_video.write_videofile(output_path, codec="libx264", audio_codec="aac", fps=30)
        
        # Cleanup TTS
        if narration_text and os.path.exists("temp_narration.mp3"):
            os.remove("temp_narration.mp3")
            
        print(f"Vídeo exportado com sucesso: {output_path}")

if __name__ == "__main__":
    # Test skeleton
    pass
