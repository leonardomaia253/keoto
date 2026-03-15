#!/bin/bash

# Inicia o monitor de YouTube em segundo plano
echo "Iniciando Monitor de YouTube..."
python main.py &

# Inicia a API FastAPI no primeiro plano (Railway capturará o log e porta)
echo "Iniciando API de Branding..."
python api.py
