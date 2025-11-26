#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <pthread.h>
#include <time.h>

#define PORT 8080
#define MAX_DEVICES 10
#define BUFFER_SIZE 1024

// 设备状态结构体
typedef struct {
    int device_id;
    char device_name[50];
    char status[20];  // running, warning, error, maintenance
    float temperature;
    float vibration;
    int rpm;
    char last_update[20];
} DeviceStatus;

// 分布式设备管理
typedef struct {
    int device_count;
    DeviceStatus devices[MAX_DEVICES];
    pthread_mutex_t lock;
} DeviceManager;

DeviceManager device_manager;

// 初始化设备管理器
void init_device_manager() {
    device_manager.device_count = 0;
    pthread_mutex_init(&device_manager.lock, NULL);
    
    // 初始化示例设备
    DeviceStatus device1 = {1, "CNC Machine 1", "running", 45.5, 2.1, 1500, "2024-01-01 10:00:00"};
    DeviceStatus device2 = {2, "Assembly Robot 1", "warning", 52.3, 3.8, 1200, "2024-01-01 10:00:00"};
    DeviceStatus device3 = {3, "Packaging Line 1", "running", 38.7, 1.5, 800, "2024-01-01 10:00:00"};
    
    device_manager.devices[device_manager.device_count++] = device1;
    device_manager.devices[device_manager.device_count++] = device2;
    device_manager.devices[device_manager.device_count++] = device3;
}

// 获取当前时间字符串
void get_current_time(char* buffer, int size) {
    time_t now = time(NULL);
    struct tm* t = localtime(&now);
    strftime(buffer, size, "%Y-%m-%d %H:%M:%S", t);
}

// 处理设备状态更新
void update_device_status(int device_id, float temp, float vib, int rpm) {
    pthread_mutex_lock(&device_manager.lock);
    
    for (int i = 0; i < device_manager.device_count; i++) {
        if (device_manager.devices[i].device_id == device_id) {
            device_manager.devices[i].temperature = temp;
            device_manager.devices[i].vibration = vib;
            device_manager.devices[i].rpm = rpm;
            get_current_time(device_manager.devices[i].last_update, 20);
            
            // 简单的状态判断逻辑
            if (temp > 60.0 || vib > 5.0) {
                strcpy(device_manager.devices[i].status, "error");
            } else if (temp > 50.0 || vib > 3.0) {
                strcpy(device_manager.devices[i].status, "warning");
            } else {
                strcpy(device_manager.devices[i].status, "running");
            }
            break;
        }
    }
    
    pthread_mutex_unlock(&device_manager.lock);
}

// 生成设备状态JSON
char* generate_devices_json() {
    pthread_mutex_lock(&device_manager.lock);
    
    static char json_buffer[4096];
    char temp_buffer[256];
    
    strcpy(json_buffer, "{\"devices\":[");
    
    for (int i = 0; i < device_manager.device_count; i++) {
        snprintf(temp_buffer, sizeof(temp_buffer),
                "{\"id\":%d,\"name\":\"%s\",\"status\":\"%s\",\"temperature\":%.1f,\"vibration\":%.1f,\"rpm\":%d,\"lastUpdate\":\"%s\"}",
                device_manager.devices[i].device_id,
                device_manager.devices[i].device_name,
                device_manager.devices[i].status,
                device_manager.devices[i].temperature,
                device_manager.devices[i].vibration,
                device_manager.devices[i].rpm,
                device_manager.devices[i].last_update);
        
        strcat(json_buffer, temp_buffer);
        if (i < device_manager.device_count - 1) {
            strcat(json_buffer, ",");
        }
    }
    
    strcat(json_buffer, "]}");
    pthread_mutex_unlock(&device_manager.lock);
    
    return json_buffer;
}

// HTTP响应处理
void send_http_response(int client_socket, const char* content, const char* content_type) {
    char response[BUFFER_SIZE];
    int content_length = strlen(content);
    
    snprintf(response, sizeof(response),
            "HTTP/1.1 200 OK\r\n"
            "Content-Type: %s\r\n"
            "Content-Length: %d\r\n"
            "Access-Control-Allow-Origin: *\r\n"
            "Connection: close\r\n"
            "\r\n"
            "%s", content_type, content_length, content);
    
    send(client_socket, response, strlen(response), 0);
}

// 处理客户端请求
void* handle_client(void* arg) {
    int client_socket = *(int*)arg;
    char buffer[BUFFER_SIZE];
    
    // 读取请求
    read(client_socket, buffer, sizeof(buffer) - 1);
    
    // 简单的路由处理
    if (strstr(buffer, "GET /api/devices")) {
        char* devices_json = generate_devices_json();
        send_http_response(client_socket, devices_json, "application/json");
    } else if (strstr(buffer, "GET / ")) {
        // 返回简单的HTML页面
        char* html_response = "<html><body><h1>智能工厂监控系统后端服务</h1><p>API服务运行中...</p></body></html>";
        send_http_response(client_socket, html_response, "text/html");
    } else {
        char* not_found = "{\"error\":\"Not Found\"}";
        send_http_response(client_socket, not_found, "application/json");
    }
    
    close(client_socket);
    free(arg);
    return NULL;
}

// 模拟设备数据更新线程
void* device_simulator(void* arg) {
    while (1) {
        sleep(5); // 每5秒更新一次
        
        pthread_mutex_lock(&device_manager.lock);
        for (int i = 0; i < device_manager.device_count; i++) {
            // 模拟设备数据变化
            float temp_change = (rand() % 100 - 50) / 10.0;
            float vib_change = (rand() % 50 - 25) / 10.0;
            int rpm_change = rand() % 100 - 50;
            
            device_manager.devices[i].temperature += temp_change;
            device_manager.devices[i].vibration += vib_change;
            device_manager.devices[i].rpm += rpm_change;
            
            // 确保数据在合理范围内
            if (device_manager.devices[i].temperature < 20) device_manager.devices[i].temperature = 20;
            if (device_manager.devices[i].temperature > 80) device_manager.devices[i].temperature = 80;
            if (device_manager.devices[i].vibration < 0) device_manager.devices[i].vibration = 0;
            if (device_manager.devices[i].vibration > 10) device_manager.devices[i].vibration = 10;
            if (device_manager.devices[i].rpm < 500) device_manager.devices[i].rpm = 500;
            if (device_manager.devices[i].rpm > 2000) device_manager.devices[i].rpm = 2000;
            
            get_current_time(device_manager.devices[i].last_update, 20);
            
            // 更新状态
            if (device_manager.devices[i].temperature > 60.0 || device_manager.devices[i].vibration > 5.0) {
                strcpy(device_manager.devices[i].status, "error");
            } else if (device_manager.devices[i].temperature > 50.0 || device_manager.devices[i].vibration > 3.0) {
                strcpy(device_manager.devices[i].status, "warning");
            } else {
                strcpy(device_manager.devices[i].status, "running");
            }
        }
        pthread_mutex_unlock(&device_manager.lock);
        
        printf("设备数据已更新\n");
    }
    return NULL;
}

int main() {
    int server_fd, client_socket;
    struct sockaddr_in address;
    int opt = 1;
    int addrlen = sizeof(address);
    pthread_t sim_thread;
    
    // 初始化设备管理器
    init_device_manager();
    
    // 创建服务器socket
    if ((server_fd = socket(AF_INET, SOCK_STREAM, 0)) == 0) {
        perror("socket failed");
        exit(EXIT_FAILURE);
    }
    
    // 设置socket选项
    if (setsockopt(server_fd, SOL_SOCKET, SO_REUSEADDR | SO_REUSEPORT, &opt, sizeof(opt))) {
        perror("setsockopt");
        exit(EXIT_FAILURE);
    }
    
    address.sin_family = AF_INET;
    address.sin_addr.s_addr = INADDR_ANY;
    address.sin_port = htons(PORT);
    
    // 绑定socket
    if (bind(server_fd, (struct sockaddr *)&address, sizeof(address)) < 0) {
        perror("bind failed");
        exit(EXIT_FAILURE);
    }
    
    // 监听
    if (listen(server_fd, 3) < 0) {
        perror("listen");
        exit(EXIT_FAILURE);
    }
    
    printf("智能工厂监控系统后端服务启动成功\n");
    printf("服务运行在: http://localhost:%d\n", PORT);
    printf("API端点: http://localhost:%d/api/devices\n", PORT);
    
    // 启动设备模拟线程
    pthread_create(&sim_thread, NULL, device_simulator, NULL);
    
    // 主循环接受连接
    while (1) {
        int* client_socket_ptr = malloc(sizeof(int));
        if ((*client_socket_ptr = accept(server_fd, (struct sockaddr *)&address, (socklen_t*)&addrlen)) < 0) {
            perror("accept");
            free(client_socket_ptr);
            continue;
        }
        
        // 为每个客户端创建新线程
        pthread_t thread_id;
        if (pthread_create(&thread_id, NULL, handle_client, client_socket_ptr) != 0) {
            perror("pthread_create");
            close(*client_socket_ptr);
            free(client_socket_ptr);
        }
        
        pthread_detach(thread_id);
    }
    
    close(server_fd);
    return 0;
}
