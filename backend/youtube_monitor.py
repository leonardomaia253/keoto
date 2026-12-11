import os
import subprocess
import json
from supabase import create_client, Client
from dotenv import load_dotenv
from processor import VideoProcessor
from publisher import Publisher
from logger import logger

load_dotenv()

class YouTubeMonitor:
    def __init__(self):
        url = os.getenv("SUPABASE_URL") or os.getenv("VITE_SUPABASE_URL")
        key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        if not url or not key:
            raise ValueError("Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env")
        self.supabase: Client = create_client(url, key)
        self.processor = VideoProcessor()
        self.publisher = Publisher()

    def get_tracked_channels(self):
        result = self.supabase.table("youtube_channels").select("*").eq("is_active", True).execute()
        return result.data

    def check_for_new_videos(self, channel_id, user_id):
        print(f"Verificando canal: {channel_id}")
        # Use yt-dlp to get the latest videos (last 5)
        # --playlist-end 5 gets the 5 most recent
        command = [
            "yt-dlp",
            "--playlist-end", "5",
            "--dump-json",
            "--flat-playlist",
            f"https://www.youtube.com/channel/{channel_id}"
        ]
        
        try:
            output = subprocess.check_output(command).decode('utf-8')
            videos = [json.loads(line) for line in output.splitlines() if line.strip()]
            
            for video in videos:
                video_url = f"https://www.youtube.com/watch?v={video['id']}"
                self.save_video_if_new(video, channel_id, user_id)
                
        except Exception as e:
            print(f"Erro ao verificar canal {channel_id}: {e}")

    def save_video_if_new(self, video_data, channel_id, user_id):
        # Check if video already exists in source_videos
        video_id = video_data['id']
        existing = self.supabase.table("source_videos").select("id").eq("youtube_video_id", video_id).eq("user_id", user_id).execute()
        
        if not existing.data:
            self.supabase.table("source_videos").insert({
                "title": video_data['title'],
                "video_url": f"https://www.youtube.com/watch?v={video_id}",
                "youtube_video_id": video_id,
                "channel_id": channel_id,
                "user_id": user_id,
                "status": "new"
            }).execute()
            
            logger.info("MONITOR", f"Novo vídeo detectado: {video_data['title']}", {"video_id": video_id})
            
            # Start processing
            try:
                self.process_video(video_id, f"https://www.youtube.com/watch?v={video_id}", user_id)
            except Exception as e:
                logger.error("MONITOR", f"Erro fatal ao processar vídeo {video_id}: {e}")
                self.supabase.table("source_videos").update({"status": "failed"}).eq("youtube_video_id", video_id).eq("user_id", user_id).execute()

    def process_video(self, video_id, url, user_id):
        print(f"Iniciando processamento do vídeo {video_id}...")
        video_path = f"temp_{video_id}.mp4"
        
        # Download
        downloaded_path = self.processor.download_video(url, video_path)
        if not downloaded_path: return
        
        # Transcribe
        segments = self.processor.transcribe(downloaded_path)
        
        # Save transcript to Supabase
        self.supabase.table("source_videos").update({
            "transcript": segments
        }).eq("youtube_video_id", video_id).eq("user_id", user_id).execute()
        
        # Find viral segments
        viral_segments = self.processor.find_viral_segments(segments)
        
        # Save viral insights to Supabase
        self.supabase.table("source_videos").update({
            "viral_insights": viral_segments
        }).eq("youtube_video_id", video_id).eq("user_id", user_id).execute()
        
        # Create clips
        for i, clip_info in enumerate(viral_segments):
            output_name = f"clip_{video_id}_{i}.mp4"
            self.processor.create_clip(
                downloaded_path, 
                output_name, 
                clip_info["start"], 
                clip_info["end"], 
                segments,
                narration_text=clip_info.get("script")
            )
            
            # Upload to Supabase Storage
            storage_path = f"{user_id}/{video_id}/{output_name}"
            try:
                print(f"Fazendo upload do clip {output_name} para o Supabase Storage...")
                with open(output_name, 'rb') as f:
                    self.supabase.storage.from_("clips").upload(storage_path, f, {"content-type": "video/mp4"})
                print("Upload concluído no bucket privado.")
            except Exception as e:
                print(f"Aviso: Erro no upload para storage (verifique se o bucket 'clips' existe): {e}")

            # Update Supabase
            self.supabase.table("clips").insert({
                "user_id": user_id,
                "source_video_id": None, 
                "youtube_video_id": video_id,
                "video_path": output_name,
                "storage_path": storage_path,
                "status": "completed",
                "title": clip_info["caption"],
                "metadata": clip_info
            }).execute()
            
            logger.info("PROCESSOR", f"Clip gerado com sucesso: {output_name}", {"clip_info": clip_info})

            # Publish
            print(f"Publicando clip {output_name} nas redes sociais...")
            self.publisher.publish_all(
                output_name,
                clip_info["caption"],
                f"Corte do vídeo original: {url}",
                "#shorts #cortes",
            )
            logger.info("PUBLISHER", f"Clip enviado para processamento de postagem: {output_name}")

        # Update source video status
        self.supabase.table("source_videos").update({"status": "processed"}).eq("youtube_video_id", video_id).eq("user_id", user_id).execute()
        
        # Cleanup
        if os.path.exists(downloaded_path):
            os.remove(downloaded_path)

    def run(self):
        channels = self.get_tracked_channels()
        if not channels:
            print("Nenhum canal cadastrado para monitoramento.")
            return

        for channel in channels:
            self.check_for_new_videos(channel['channel_id'], channel['user_id'])

if __name__ == "__main__":
    monitor = YouTubeMonitor()
    monitor.run()
