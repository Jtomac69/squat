@echo off
REM Test locale: serve la cartella e la espone in HTTPS con un tunnel Cloudflare (nessun account)
REM Per l uso offline su iPhone serve un URL fisso: vedi README (GitHub Pages)
cd /d "%~dp0"
where cloudflared >nul 2>nul || (echo Installo cloudflared... & winget install --id Cloudflare.cloudflared -e --accept-source-agreements --accept-package-agreements)
REM MIME forzati: su Windows il registro puo servire .js/.mjs come text/plain e i moduli non partono
start "squat-server" /min python -c "import http.server as h;H=h.SimpleHTTPRequestHandler;H.extensions_map.update({'.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.webmanifest':'application/manifest+json'});h.test(H,port=8000,bind='127.0.0.1')"
echo.
echo Apri su iPhone l indirizzo https://....trycloudflare.com che compare qui sotto
echo (Ctrl+C per chiudere; chiudi anche la finestra squat-server)
echo.
cloudflared tunnel --url http://localhost:8000
