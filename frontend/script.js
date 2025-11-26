// 工厂设备智能监控系统
class SmartFactoryMonitor {
    constructor() {
        this.apiUrl = 'http://localhost:8080/api/devices';
        this.devices = [];
        this.isConnected = false;
        this.recognition = null;
        this.isListening = false;
        
        this.init();
    }

    // 启动系统
    init() {
        this.updateCurrentTime();
        this.setupEventListeners();
        this.startPolling();
        this.initSpeechRecognition();
        
        // 每秒更新当前时间
        setInterval(() => this.updateCurrentTime(), 1000);
    }

    // 更新当前时间
    updateCurrentTime() {
        const now = new Date();
        const timeString = now.toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        document.getElementById('current-time').textContent = timeString;
    }

    // 设置按钮功能
    setupEventListeners() {
        const voiceBtn = document.getElementById('voice-btn');
        voiceBtn.addEventListener('click', () => this.toggleVoiceControl());

        // 添加设备按钮
        const addDeviceBtn = document.getElementById('add-device-btn');
        addDeviceBtn.addEventListener('click', () => this.showAddDeviceModal());

        // 关闭弹窗
        const closeModalBtn = document.getElementById('close-modal');
        closeModalBtn.addEventListener('click', () => this.hideAddDeviceModal());

        // 提交新设备表单
        const addDeviceForm = document.getElementById('add-device-form');
        addDeviceForm.addEventListener('submit', (e) => this.handleAddDevice(e));
    }

    // 开始自动更新数据
    startPolling() {
        this.fetchDeviceData();
        setInterval(() => this.fetchDeviceData(), 3000); // 每3秒更新一次
    }

    // 获取设备数据
    async fetchDeviceData() {
        try {
            // 首先尝试从本地存储加载数据
            const savedDevices = localStorage.getItem('smartFactoryDevices');
            if (savedDevices) {
                this.devices = JSON.parse(savedDevices);
                this.isConnected = true;
            } else {
                // 如果没有保存的数据，使用初始数据
                this.devices = this.getInitialDevices();
                this.saveDevicesToStorage();
                this.isConnected = true;
            }
            
        } catch (error) {
            console.error('获取设备数据错误:', error);
            // 如果出错，使用初始数据
            this.devices = this.getInitialDevices();
            this.isConnected = true;
        }
        
        this.updateConnectionStatus();
        this.updateOverviewCards();
        this.renderDeviceCards();
        this.updateAIAnalysis();
    }

    // 获取初始设备数据
    getInitialDevices() {
        return [
            {
                id: 1,
                name: "CNC加工中心",
                type: "生产设备",
                status: "运行中",
                temperature: 45.2,
                vibration: 2.1,
                power: 85.3,
                last_maintenance: "2024-11-20",
                next_maintenance: "2024-12-20",
                location: "A区-01",
                health_score: 92,
                timestamp: new Date().toISOString()
            },
            {
                id: 2,
                name: "工业机器人",
                type: "装配设备",
                status: "待机",
                temperature: 32.1,
                vibration: 0.8,
                power: 15.2,
                last_maintenance: "2024-11-15",
                next_maintenance: "2024-12-15",
                location: "B区-03",
                health_score: 88,
                timestamp: new Date().toISOString()
            },
            {
                id: 3,
                name: "3D打印机",
                type: "快速成型",
                status: "运行中",
                temperature: 68.5,
                vibration: 1.5,
                power: 72.8,
                last_maintenance: "2024-11-10",
                next_maintenance: "2024-12-10",
                location: "C区-02",
                health_score: 95,
                timestamp: new Date().toISOString()
            },
            {
                id: 4,
                name: "质量检测仪",
                type: "检测设备",
                status: "故障",
                temperature: 28.3,
                vibration: 3.2,
                power: 5.1,
                last_maintenance: "2024-10-25",
                next_maintenance: "2024-11-25",
                location: "D区-01",
                health_score: 65,
                timestamp: new Date().toISOString()
            },
            {
                id: 5,
                name: "物料输送带",
                type: "输送设备",
                status: "运行中",
                temperature: 35.7,
                vibration: 1.8,
                power: 42.3,
                last_maintenance: "2024-11-18",
                next_maintenance: "2024-12-18",
                location: "A区-02",
                health_score: 78,
                timestamp: new Date().toISOString()
            }
        ];
    }

    // 保存设备数据到本地存储
    saveDevicesToStorage() {
        localStorage.setItem('smartFactoryDevices', JSON.stringify(this.devices));
    }

    // 更新连接状态
    updateConnectionStatus() {
        const statusElement = document.getElementById('connection-status');
        if (this.isConnected) {
            statusElement.textContent = '系统正常';
            statusElement.className = 'status-connected';
        } else {
            statusElement.textContent = '系统离线';
            statusElement.className = 'status-disconnected';
        }
    }

    // 更新概览卡片
    updateOverviewCards() {
        const runningCount = this.devices.filter(d => d.status === '运行中').length;
        const warningCount = this.devices.filter(d => d.status === '维护中').length;
        const errorCount = this.devices.filter(d => d.status === '故障').length;
        const totalCount = this.devices.length;

        document.getElementById('running-count').textContent = runningCount;
        document.getElementById('warning-count').textContent = warningCount;
        document.getElementById('error-count').textContent = errorCount;
        document.getElementById('total-count').textContent = totalCount;
    }

    // 渲染设备卡片
    renderDeviceCards() {
        const deviceGrid = document.getElementById('device-grid');
        deviceGrid.innerHTML = '';

        this.devices.forEach(device => {
            const deviceCard = this.createDeviceCard(device);
            deviceGrid.appendChild(deviceCard);
        });
    }

    // 创建设备卡片
    createDeviceCard(device) {
        const card = document.createElement('div');
        card.className = `device-card ${this.getStatusClass(device.status)}`;

        const statusText = device.status;
        const statusClass = this.getStatusClass(device.status);

        card.innerHTML = `
            <div class="device-header">
                <div class="device-name">${device.name}</div>
                <div class="device-status status-${statusClass}">${statusText}</div>
            </div>
            <div class="device-metrics">
                <div class="metric">
                    <div class="metric-label">温度</div>
                    <div class="metric-value">${device.temperature}°C</div>
                </div>
                <div class="metric">
                    <div class="metric-label">振动</div>
                    <div class="metric-value">${device.vibration} mm/s</div>
                </div>
                <div class="metric">
                    <div class="metric-label">功率</div>
                    <div class="metric-value">${device.power}%</div>
                </div>
                <div class="metric">
                    <div class="metric-label">健康度</div>
                    <div class="metric-value health-score">${device.health_score}%</div>
                </div>
            </div>
            <div class="device-footer">
                <div class="maintenance-info">
                    <div>类型: ${device.type}</div>
                    <div>位置: ${device.location}</div>
                    <div>上次维护: ${device.last_maintenance}</div>
                    <div>下次维护: ${device.next_maintenance}</div>
                </div>
                <button class="ai-analysis-btn" onclick="smartFactory.analyzeDeviceWithAI(${device.id})">
                    智能分析
                </button>
            </div>
        `;

        return card;
    }

    // 获取状态类名
    getStatusClass(status) {
        const statusMap = {
            '运行中': 'running',
            '待机': 'standby',
            '维护中': 'warning',
            '故障': 'error'
        };
        return statusMap[status] || 'unknown';
    }

    // 更新AI分析
    updateAIAnalysis() {
        this.updateFaultPrediction();
        this.updateMaintenanceRecommendation();
    }

    // 更新设备提醒
    updateFaultPrediction() {
        const predictionElement = document.getElementById('prediction-results');
        
        const highRiskDevices = this.devices.filter(d => 
            d.health_score < 70 || d.status === '故障'
        );

        if (highRiskDevices.length > 0) {
            let predictionHTML = '<ul style="list-style: none; padding: 0;">';
            highRiskDevices.forEach(device => {
                const riskLevel = device.health_score < 60 ? '需要立即关注' : '需要注意';
                predictionHTML += `
                    <li style="margin-bottom: 10px; padding: 10px; background: #fff3cd; border-radius: 5px;">
                        <strong>${device.name}</strong>: ${riskLevel}<br>
                        <small>当前状态: ${device.status}, 健康度: ${device.health_score}%</small>
                    </li>
                `;
            });
            predictionHTML += '</ul>';
            predictionElement.innerHTML = predictionHTML;
        } else {
            predictionElement.innerHTML = '<p style="color: #27ae60;">✓ 所有设备运行正常</p>';
        }
    }

    // 更新维护提醒
    updateMaintenanceRecommendation() {
        const recommendationElement = document.getElementById('recommendation-results');
        
        const maintenanceNeeded = this.devices.filter(d => 
            d.status === '维护中' || d.status === '故障' || d.health_score < 75
        );

        if (maintenanceNeeded.length > 0) {
            let recommendationHTML = '<ul style="list-style: none; padding: 0;">';
            maintenanceNeeded.forEach(device => {
                let recommendation = '';
                if (device.health_score < 60) {
                    recommendation = '需要立即处理，设备状态不佳';
                } else if (device.status === '故障') {
                    recommendation = '设备已停止工作，需要维修';
                } else if (device.health_score < 75) {
                    recommendation = '建议近期安排检查';
                } else {
                    recommendation = '建议进行常规检查';
                }
                
                recommendationHTML += `
                    <li style="margin-bottom: 10px; padding: 10px; background: #d1ecf1; border-radius: 5px;">
                        <strong>${device.name}</strong><br>
                        <small>${recommendation}</small>
                    </li>
                `;
            });
            recommendationHTML += '</ul>';
            recommendationElement.innerHTML = recommendationHTML;
        } else {
            recommendationElement.innerHTML = '<p style="color: #27ae60;">✓ 所有设备运行正常</p>';
        }
    }

    // 使用AI分析设备
    async analyzeDeviceWithAI(deviceId) {
        try {
            const response = await fetch(`http://localhost:8080/api/ai/analyze/${deviceId}`);
            const data = await response.json();
            
            if (data.success) {
                this.showAIAnalysisModal(data);
            } else {
                alert('AI分析失败: ' + data.error);
            }
        } catch (error) {
            console.error('AI分析错误:', error);
            // 如果后端不可用，使用本地AI分析
            const device = this.devices.find(d => d.id === deviceId);
            if (device) {
                const analysis = await DeepSeekAI.analyzeDeviceData([device]);
                this.showAIAnalysisModal({
                    device_id: deviceId,
                    health_analysis: analysis.riskAssessment[0],
                    maintenance_recommendation: analysis.recommendations[0]
                });
            }
        }
    }

    // 显示AI分析弹窗
    showAIAnalysisModal(analysis) {
        const modal = document.getElementById('ai-analysis-modal');
        const content = document.getElementById('ai-analysis-content');
        
        content.innerHTML = `
            <h3>设备分析报告 - 设备 #${analysis.device_id}</h3>
            <div class="analysis-section">
                <h4>设备状态分析</h4>
                <p><strong>当前状态:</strong> ${analysis.health_analysis.risk_level}</p>
                <p><strong>可能出问题时间:</strong> ${analysis.health_analysis.predicted_failure}</p>
                <p><strong>分析可靠度:</strong> ${(analysis.health_analysis.confidence * 100).toFixed(1)}%</p>
            </div>
            <div class="analysis-section">
                <h4>处理建议</h4>
                <p><strong>建议操作:</strong> ${analysis.maintenance_recommendation.action}</p>
                <p><strong>建议时间:</strong> ${analysis.maintenance_recommendation.schedule}</p>
                <p><strong>紧急程度:</strong> ${analysis.maintenance_recommendation.priority}</p>
            </div>
            ${analysis.note ? `<div class="analysis-note"><small>${analysis.note}</small></div>` : ''}
        `;
        
        modal.style.display = 'block';
    }

    // 显示添加设备模态框
    showAddDeviceModal() {
        document.getElementById('add-device-modal').style.display = 'block';
    }

    // 隐藏添加设备模态框
    hideAddDeviceModal() {
        document.getElementById('add-device-modal').style.display = 'none';
    }

    // 处理添加设备
    async handleAddDevice(event) {
        event.preventDefault();
        
        const formData = new FormData(event.target);
        const newDevice = {
            id: Date.now(), // 使用时间戳作为唯一ID
            name: formData.get('device-name'),
            type: formData.get('device-type'),
            location: formData.get('device-location'),
            status: formData.get('device-status'),
            temperature: Math.random() * 30 + 20, // 随机温度 20-50°C
            vibration: Math.random() * 2 + 0.5, // 随机振动 0.5-2.5 mm/s
            power: Math.random() * 50 + 30, // 随机功率 30-80%
            last_maintenance: new Date().toISOString().split('T')[0], // 当前日期
            next_maintenance: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30天后
            health_score: Math.floor(Math.random() * 30 + 70), // 随机健康度 70-100%
            timestamp: new Date().toISOString()
        };

        try {
            // 添加到本地设备列表
            this.devices.push(newDevice);
            this.saveDevicesToStorage();
            
            alert('设备添加成功！');
            this.hideAddDeviceModal();
            this.fetchDeviceData(); // 刷新设备列表
            event.target.reset();
        } catch (error) {
            console.error('添加设备错误:', error);
            alert('添加设备失败: ' + error.message);
        }
    }

    // 初始化语音识别
    initSpeechRecognition() {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            
            this.recognition.continuous = false;
            this.recognition.interimResults = false;
            this.recognition.lang = 'zh-CN';

            this.recognition.onstart = () => {
                this.isListening = true;
                this.updateVoiceUI();
            };

            this.recognition.onend = () => {
                this.isListening = false;
                this.updateVoiceUI();
            };

            this.recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript.toLowerCase();
                this.processVoiceCommand(transcript);
            };

            this.recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                this.updateVoiceStatus('语音识别错误: ' + event.error);
            };
        } else {
            this.updateVoiceStatus('浏览器不支持语音识别功能');
        }
    }

    // 切换语音控制
    toggleVoiceControl() {
        if (!this.recognition) {
            this.updateVoiceStatus('语音识别不可用');
            return;
        }

        if (this.isListening) {
            this.recognition.stop();
        } else {
            this.recognition.start();
            this.updateVoiceStatus('正在聆听...请说出指令');
        }
    }

    // 更新语音UI
    updateVoiceUI() {
        const voiceBtn = document.getElementById('voice-btn');
        const voiceStatus = document.getElementById('voice-status');

        if (this.isListening) {
            voiceBtn.classList.add('listening');
            voiceBtn.innerHTML = '<span class="voice-icon">🔴</span><span>停止聆听</span>';
        } else {
            voiceBtn.classList.remove('listening');
            voiceBtn.innerHTML = '<span class="voice-icon">🎤</span><span>开始语音控制</span>';
            voiceStatus.textContent = '点击按钮开始语音控制';
        }
    }

    // 更新语音状态
    updateVoiceStatus(message) {
        const voiceStatus = document.getElementById('voice-status');
        voiceStatus.textContent = message;
    }

    // 处理语音命令
    processVoiceCommand(command) {
        this.updateVoiceStatus(`识别到指令: "${command}"`);
        
        // 简单的语音命令处理
        if (command.includes('状态') || command.includes('设备')) {
            this.speakResponse('当前设备状态已更新显示');
        } else if (command.includes('警告') || command.includes('故障')) {
            const warningCount = this.devices.filter(d => d.status === '维护中').length;
            const errorCount = this.devices.filter(d => d.status === '故障').length;
            this.speakResponse(`当前有${warningCount}台设备需要维护，${errorCount}台设备故障`);
        } else if (command.includes('运行') || command.includes('正常')) {
            const runningCount = this.devices.filter(d => d.status === '运行中').length;
            this.speakResponse(`当前有${runningCount}台设备正常运行`);
        } else {
            this.speakResponse('指令已收到，正在处理');
        }
    }

    // 语音响应
    speakResponse(text) {
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'zh-CN';
            utterance.rate = 1.0;
            speechSynthesis.speak(utterance);
        }
    }
}

// 页面加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
    window.smartFactory = new SmartFactoryMonitor();
});

// 关闭AI分析模态框
function closeAIAnalysisModal() {
    document.getElementById('ai-analysis-modal').style.display = 'none';
}

// 添加一些模拟的DeepSeek AI集成功能
class DeepSeekAI {
    static async analyzeDeviceData(devices) {
        // 模拟DeepSeek AI分析
        return new Promise((resolve) => {
            setTimeout(() => {
                const analysis = {
                    overallHealth: this.calculateOverallHealth(devices),
                    riskAssessment: this.assessRisks(devices),
                    recommendations: this.generateRecommendations(devices)
                };
                resolve(analysis);
            }, 1000);
        });
    }

    static calculateOverallHealth(devices) {
        const total = devices.length;
        const healthy = devices.filter(d => d.status === '运行中').length;
        return Math.round((healthy / total) * 100);
    }

    static assessRisks(devices) {
        return devices.map(device => ({
            deviceId: device.id,
            deviceName: device.name,
            risk_level: this.calculateRiskLevel(device),
            predicted_failure: this.predictFailure(device),
            confidence: this.calculateConfidence(device)
        }));
    }

    static calculateRiskLevel(device) {
        let score = 0;
        if (device.temperature > 55) score += 2;
        if (device.vibration > 3.5) score += 2;
        if (device.status === '维护中') score += 1;
        if (device.status === '故障') score += 3;
        if (device.health_score < 70) score += 2;

        if (score >= 5) return '高风险';
        if (score >= 3) return '中风险';
        return '低风险';
    }

    static predictFailure(device) {
        if (device.health_score < 60) return '1周内';
        if (device.health_score < 70) return '2周内';
        if (device.health_score < 80) return '1月内';
        return '3月内';
    }

    static calculateConfidence(device) {
        let confidence = 0.8;
        if (device.health_score < 70) confidence += 0.1;
        if (device.status === '故障') confidence += 0.05;
        return Math.min(confidence, 0.95);
    }

    static generateRecommendations(devices) {
        return devices.map(device => ({
            deviceId: device.id,
            deviceName: device.name,
            action: this.getSpecificRecommendation(device),
            schedule: this.getSchedule(device),
            priority: this.getPriority(device)
        }));
    }

    static getSpecificRecommendation(device) {
        if (device.health_score < 60) return '立即停机检查设备';
        if (device.vibration > 5) return '立即进行设备校准';
        if (device.temperature > 55) return '建议检查散热系统';
        if (device.vibration > 3.5) return '建议检查设备部件';
        return '正常运行，继续监控';
    }

    static getSchedule(device) {
        if (device.health_score < 60) return '立即处理';
        if (device.health_score < 70) return '尽快处理';
        return '按计划处理';
    }

    static getPriority(device) {
        if (device.status === '故障') return '紧急';
        if (device.health_score < 70) return '重要';
        return '一般';
    }
}
