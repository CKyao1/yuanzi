@echo off
echo ========================================
echo 智能工厂监控系统 - 启动脚本
echo ========================================
echo.

echo 1. 启动后端C服务器...
cd backend
gcc -o smart_factory_server main.c -lws2_32 -lpthread
if %errorlevel% neq 0 (
    echo 编译失败，请检查GCC环境
    pause
    exit /b 1
)
start cmd /k "smart_factory_server.exe"
cd ..

echo 2. 启动分布式通信模块...
cd distributed
gcc -o distributed_manager distributed_manager.c -lws2_32 -lpthread
if %errorlevel% neq 0 (
    echo 编译失败，请检查GCC环境
    pause
    exit /b 1
)
start cmd /k "distributed_manager.exe"
cd ..

echo 3. 启动AI分析服务...
cd ai_models
python deepseek_integration.py
if %errorlevel% neq 0 (
    echo Python环境检查失败，请确保已安装Python
    pause
    exit /b 1
)
cd ..

echo 4. 打开前端界面...
start frontend/index.html

echo.
echo ========================================
echo 所有服务已启动！
echo ========================================
echo 后端API: http://localhost:8080
echo 前端界面: frontend/index.html
echo 分布式通信: UDP端口 8888
echo ========================================
pause
