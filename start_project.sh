#!/bin/bash

echo "========================================"
echo "智能工厂监控系统 - Linux启动脚本"
echo "========================================"
echo

echo "1. 启动后端C服务器..."
cd backend
gcc -o smart_factory_server main.c -lpthread
if [ $? -ne 0 ]; then
    echo "编译失败，请检查GCC环境"
    exit 1
fi
./smart_factory_server &
cd ..

echo "2. 启动分布式通信模块..."
cd distributed
gcc -o distributed_manager distributed_manager.c -lpthread
if [ $? -ne 0 ]; then
    echo "编译失败，请检查GCC环境"
    exit 1
fi
./distributed_manager &
cd ..

echo "3. 启动AI分析服务..."
cd ai_models
python3 deepseek_integration.py &
cd ..

echo "4. 打开前端界面..."
# 检查是否有可用的浏览器
if command -v xdg-open &> /dev/null; then
    xdg-open frontend/index.html
elif command -v open &> /dev/null; then
    open frontend/index.html
else
    echo "请手动打开 frontend/index.html"
fi

echo
echo "========================================"
echo "所有服务已启动！"
echo "========================================"
echo "后端API: http://localhost:8080"
echo "前端界面: frontend/index.html"
echo "分布式通信: UDP端口 8888"
echo "========================================"
