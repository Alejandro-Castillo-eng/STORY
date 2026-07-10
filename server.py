import http.server
import socketserver
import webbrowser
import threading
import os
import sys

PORT = 8000
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

class SafeHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

def open_browser():
    try:
        print(f"Abriendo navegador en http://localhost:{PORT}...")
        webbrowser.open(f"http://localhost:{PORT}")
    except Exception as e:
        print("No se pudo abrir el navegador automáticamente:", e)

def run_server():
    # Use allow_reuse_address to avoid "address already in use" errors on quick restarts
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), SafeHTTPRequestHandler) as httpd:
        print(f"Servidor local iniciado en puerto {PORT}.")
        print(f"Sirviendo archivos desde: {DIRECTORY}")
        print("Presiona Ctrl+C para detener el servidor.")
        
        # Start browser open thread
        threading.Timer(1.0, open_browser).start()
        
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServidor detenido por el usuario.")
            sys.exit(0)

if __name__ == "__main__":
    run_server()
