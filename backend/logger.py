import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

class AuditLogger:
    def __init__(self):
        load_dotenv()
        url = os.getenv("VITE_SUPABASE_URL")
        key = os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("VITE_SUPABASE_ANON_KEY")
        
        if not url or not key:
            print("Aviso: Credenciais Supabase ausentes para o logger.")
            self.supabase = None
        else:
            try:
                self.supabase: Client = create_client(url, key)
            except Exception as e:
                print(f"Erro ao inicializar cliente Supabase: {e}")
                self.supabase = None

    def log(self, level, module, message, details=None):
        print(f"[{level}] [{module}] {message}")
        if self.supabase:
            try:
                self.supabase.table("audit_logs").insert({
                    "level": level,
                    "module": module,
                    "message": message,
                    "details": details or {}
                }).execute()
            except Exception as e:
                print(f"Erro ao persistir log: {e}")

    def info(self, module, message, details=None):
        self.log("INFO", module, message, details)

    def warning(self, module, message, details=None):
        self.log("WARNING", module, message, details)

    def error(self, module, message, details=None):
        self.log("ERROR", module, message, details)

# Global instances
logger = AuditLogger()
