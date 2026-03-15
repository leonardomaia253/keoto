# Use Python 3.10 as base
FROM python:3.10-slim

# Install system dependencies
RUN apt-get update && apt-get install -y \
    ffmpeg \
    libnss3 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libcups2 \
    libdrm2 \
    libxkbcommon0 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxrandr2 \
    libgbm1 \
    libasound2 \
    libpangocairo-1.0-0 \
    libgtk-3-0 \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy requirements and install
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Install Playwright browsers (Specifically Chromium)
RUN playwright install chromium
RUN playwright install-deps chromium

# Copy the rest of the code
COPY . .

# Environment variables
ENV PYTHONUNBUFFERED=1

# Expose the API port
EXPOSE 8000

# Make startup script executable
RUN chmod +x start.sh

# Command to run both processes
CMD ["./start.sh"]
