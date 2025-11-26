#!/usr/bin/env python3
"""
智能工厂监控系统 - Python后端服务器
提供设备状态API和AI集成功能
"""

import http.server
import socketserver
import json
import threading
import time
import random
from datetime import datetime
import subprocess
import sys
import os

# 添加AI模型路径
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'ai_models'))

# 设备状态数据
devices = [
    {
        "id": 1,
        "name": "CNC加工中心",
        "type": "生产设备",
        "status": "运行中",
        "temperature": 45.2,
        "vibration": 2.1,
        "power": 85.3,
        "last_maintenance": "2024-11-20",
        "next_maintenance": "2024-12-20",
        "location": "A区-01",
        "health_score": 92
    },
    {
        "id": 2,
        "name": "工业机器人",
        "type": "装配设备",
        "status": "待机",
        "temperature": 32.1,
        "vibration": 0.8,
        "power": 15.2,
        "last_maintenance": "2024-11-15",
        "next_maintenance": "2024-12-15",
        "location": "B区-03",
        "health_score": 88
    },
    {
        "id": 3,
        "name": "3D打印机",
        "type": "快速成型",
        "status": "运行中",
        "temperature": 68.5,
        "vibration": 1.5,
        "power": 72.8,
        "last_maintenance": "2024-11-10",
        "next_maintenance": "2024-12-10",
        "location": "C区-02",
        "health_score": 95
    },
    {
        "id": 4,
        "name": "质量检测仪",
        "type": "检测设备",
        "status": "故障",
        "temperature": 28.3,
        "vibration": 3.2,
        "power": 5.1,
        "last_maintenance": "2024-10-25",
        "next_maintenance": "2024-11-25",
        "location": "D区-01",
        "health_score": 65
    },
    {
        "id": 5,
        "name": "物料输送带",
        "type": "输送设备",
        "status": "运行中",
        "temperature": 35.7,
        "vibration": 1.8,
        "power": 42.3,
        "last_maintenance": "2024-11-18",
        "next_maintenance": "2024-12-18",
        "location": "A区-02",
        "health_score": 78
    }
]

class SmartFactoryHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        """处理GET请求"""
        if self.path == '/api/devices':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            
            # 模拟实时数据更新
            self.update_device_data()
            
            response = {
                "success": True,
                "data": devices,
                "timestamp": datetime.now().isoformat(),
                "total_devices": len(devices)
            }
            self.wfile.write(json.dumps(response, ensure_ascii=False).encode('utf-8'))
            
        elif self.path == '/api/health':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            
            response = {
                "success": True,
                "status": "running",
                "server_time": datetime.now().isoformat(),
                "connected_devices": len(devices)
            }
            self.wfile.write(json.dumps(response, ensure_ascii=False).encode('utf-8'))
            
        elif self.path.startswith('/api/ai/analyze/'):
            device_id = int(self.path.split('/')[-1])
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            
            # 调用AI分析
            analysis_result = self.analyze_device_with_ai(device_id)
            self.wfile.write(json.dumps(analysis_result, ensure_ascii=False).encode('utf-8'))
            
        else:
            # 对于其他请求，返回404
            self.send_response(404)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            response = {"success": False, "error": "Endpoint not found"}
            self.wfile.write(json.dumps(response).encode('utf-8'))

    def do_POST(self):
        """处理POST请求 - 添加新设备"""
        if self.path == '/api/devices':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            try:
                new_device = json.loads(post_data.decode('utf-8'))
                
                # 为新设备生成ID
                new_device['id'] = max([d['id'] for d in devices]) + 1 if devices else 1
                new_device['timestamp'] = datetime.now().isoformat()
                
                # 添加默认值
                if 'status' not in new_device:
                    new_device['status'] = '待机'
                if 'health_score' not in new_device:
                    new_device['health_score'] = random.randint(70, 95)
                if 'temperature' not in new_device:
                    new_device['temperature'] = round(random.uniform(25, 70), 1)
                if 'vibration' not in new_device:
                    new_device['vibration'] = round(random.uniform(0.5, 3.5), 1)
                if 'power' not in new_device:
                    new_device['power'] = round(random.uniform(10, 90), 1)
                
                devices.append(new_device)
                
                self.send_response(201)
                self.send_header('Content-type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                
                response = {
                    "success": True,
                    "message": "设备添加成功",
                    "device": new_device
                }
                self.wfile.write(json.dumps(response, ensure_ascii=False).encode('utf-8'))
                
            except Exception as e:
                self.send_response(400)
                self.send_header('Content-type', 'application/json')
                self.end_headers()
                response = {"success": False, "error": str(e)}
                self.wfile.write(json.dumps(response).encode('utf-8'))
                
        else:
            self.send_response(404)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            response = {"success": False, "error": "Endpoint not found"}
            self.wfile.write(json.dumps(response).encode('utf-8'))

    def update_device_data(self):
        """模拟设备数据更新"""
        for device in devices:
            # 随机更新设备状态
            if random.random() < 0.1:  # 10%概率改变状态
                status_options = ['运行中', '待机', '维护中', '故障']
                device['status'] = random.choice(status_options)
            
            # 更新传感器数据
            if device['status'] == '运行中':
                device['temperature'] = round(random.uniform(30, 75), 1)
                device['vibration'] = round(random.uniform(0.5, 3.0), 1)
                device['power'] = round(random.uniform(50, 95), 1)
                device['health_score'] = random.randint(75, 98)
            elif device['status'] == '故障':
                device['temperature'] = round(random.uniform(20, 90), 1)
                device['vibration'] = round(random.uniform(2.5, 5.0), 1)
                device['power'] = round(random.uniform(5, 30), 1)
                device['health_score'] = random.randint(40, 70)
            else:
                device['temperature'] = round(random.uniform(25, 35), 1)
                device['vibration'] = round(random.uniform(0.2, 1.5), 1)
                device['power'] = round(random.uniform(10, 20), 1)
                device['health_score'] = random.randint(80, 95)

    def analyze_device_with_ai(self, device_id):
        """使用AI分析设备状态"""
        device = next((d for d in devices if d['id'] == device_id), None)
        
        if not device:
            return {"success": False, "error": "设备未找到"}
        
        try:
            # 尝试导入DeepSeek AI模块
            from deepseek_integration import analyze_device_health, generate_maintenance_recommendation
            
            # 使用AI分析设备健康状态
            health_analysis = analyze_device_health(device)
            
            # 生成维护建议
            maintenance_recommendation = generate_maintenance_recommendation(device)
            
            return {
                "success": True,
                "device_id": device_id,
                "health_analysis": health_analysis,
                "maintenance_recommendation": maintenance_recommendation,
                "ai_timestamp": datetime.now().isoformat()
            }
            
        except ImportError:
            # 如果AI模块不可用，返回模拟分析
            return {
                "success": True,
                "device_id": device_id,
                "health_analysis": {
                    "risk_level": "中等" if device['health_score'] < 80 else "低",
                    "predicted_failure": "2周内" if device['health_score'] < 70 else "1月内",
                    "confidence": 0.85
                },
                "maintenance_recommendation": {
                    "action": "建议检查" if device['health_score'] < 80 else "正常运行",
                    "schedule": "尽快安排" if device['health_score'] < 70 else "按计划维护",
                    "priority": "高" if device['health_score'] < 70 else "中"
                },
                "ai_timestamp": datetime.now().isoformat(),
                "note": "使用模拟AI分析（DeepSeek AI模块未加载）"
            }

def start_backend_server(port=8080):
    """启动后端服务器"""
    with socketserver.TCPServer(("", port), SmartFactoryHandler) as httpd:
        print(f"智能工厂后端服务器启动成功!")
        print(f"服务器运行在: http://localhost:{port}")
        print(f"API端点:")
        print(f"  - GET /api/devices - 获取所有设备状态")
        print(f"  - GET /api/health - 服务器健康检查")
        print(f"  - GET /api/ai/analyze/<device_id> - AI分析设备")
        print(f"  - POST /api/devices - 添加新设备")
        print(f"\n按 Ctrl+C 停止服务器")
        
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n服务器正在关闭...")
            httpd.shutdown()

if __name__ == "__main__":
    start_backend_server()
