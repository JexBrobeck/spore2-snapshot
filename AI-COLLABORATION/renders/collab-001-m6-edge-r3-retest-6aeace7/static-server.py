from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
class Server(ThreadingHTTPServer):
    request_queue_size = 128
with Server(('127.0.0.1', 8000), SimpleHTTPRequestHandler) as server:
    server.serve_forever()
