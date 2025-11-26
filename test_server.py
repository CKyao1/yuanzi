#!/usr/bin/env python3
"""
测试后端服务器
"""

import http.server
import socketserver
import json
from datetime import datetime

class TestHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/api/test':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            
            response = {
                "success": True,
                "message": "服务器运行正常",
                "timestamp": datetime.now().isoformat()
            }
            self.wfile.write(json.dumps(response, ensure_ascii=False).encode('utf-8'))
        else:
            self.send_response(404)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            response = {"success": False, "error": "Endpoint not found"}
            self.wfile.write(json.dumps(response).encode('utf-8'))

def start_test_server(port=9090):
    """启动测试服务器"""
    with socketserver.TCPServer(("", port), TestHandler) as httpd:
        print(f"测试服务器启动成功!")
        print(f"服务器运行在: http://localhost:{port}")
        print(f"测试端点: GET /api/test")
        print(f"\n按 Ctrl+C 停止服务器")
        
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n服务器正在关闭...")

if __name__ == "__main__":
    start_test_server()
