import os
import time
from youtube_monitor import YouTubeMonitor
from brand_factory import BrandFactory

load_dotenv()

def main():
    print("=== YouTube Automation Started ===")
    
    monitor = YouTubeMonitor()

    while True:
        print(f"\n[{time.strftime('%Y-%m-%d %H:%M:%S')}] Iniciando ciclo de monitoramento...")
        
        try:
            monitor.run()
        except Exception as e:
            print(f"Erro no ciclo do monitor: {e}")

        # Aguarda 15 minutos antes da próxima verificação
        WAIT_TIME = 15 * 60 
        print(f"Aguardando {WAIT_TIME/60} minutos para a próxima verificação...")
        time.sleep(WAIT_TIME)

if __name__ == "__main__":
    main()
