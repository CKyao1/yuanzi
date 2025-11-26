@echo off
chcp 65001 > nul
echo ========================================
echo   智能工厂监控系统 - 完整启动
echo ========================================
echo.

echo 正在检查Python环境...
python --version > nul 2>&1
if %errorlevel% neq 0 (
    echo 错误: 未找到Python，请先安装Python 3.7+
    echo 下载地址: https://www.python.org/downloads/
    pause
    exit /b 1
)

echo Python环境正常
echo.

echo 正在启动后端服务器...
start "智能工厂后端服务器" python backend/server.py
timeout /t 3 /nobreak > nul

echo 正在启动前端界面...
start "" frontend\index.html

echo.
echo ========================================
echo   系统启动完成！
echo ========================================
echo.
echo 后端服务器: http://localhost:8080
echo 前端界面: frontend\index.html
echo.
echo 如果前端无法连接到后端，请检查:
echo 1. 后端服务器是否正常启动
echo 2. 防火墙是否允许端口8080
echo 3. 浏览器控制台是否有错误信息
echo.
echo 按任意键退出...
pause > nul
