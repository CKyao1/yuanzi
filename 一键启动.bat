@echo off
echo 正在启动智能工厂监控系统...
echo.
echo 方法1：直接打开HTML文件（推荐）
start frontend\index.html
echo.
echo 方法2：启动Python服务器（备用）
echo 如果方法1不行，请手动在浏览器输入：http://localhost:8000/frontend/index.html
python -m http.server 8000
pause
