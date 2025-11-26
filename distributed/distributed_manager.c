#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>
#include <pthread.h>
#include <time.h>

#define DISTRIBUTED_PORT 9090
#define MAX_DEVICES 20
#define BUFFER_SIZE 1024

// 分布式设备节点结构
typedef struct {
    int device_id;
    char device_type[50];  // phone, tablet, watch, industrial
    char ip_address[16];
    int port;
    char status[20];  // online, offline, busy
    time_t last_heartbeat;
} DeviceNode;

// 分布式管理器
typedef struct {
    DeviceNode nodes[MAX_DEVICES];
    int node_count;
    pthread_mutex_t lock;
} DistributedManager;

DistributedManager dist_manager;

// 初始化分布式管理器
void init_distributed_manager() {
    dist_manager.node_count = 0;
    pthread_mutex_init(&dist_manager.lock, NULL);
    
    printf("分布式管理器初始化完成\n");
}

// 添加设备节点
int add_device_node(int device_id, const char* device_type, const char* ip, int port) {
    pthread_mutex_lock(&dist_manager.lock);
    
    if (dist_manager.node_count >= MAX_DEVICES) {
        pthread_mutex_unlock(&dist_manager.lock);
        return -1;
    }
    
    DeviceNode* node = &dist_manager.nodes[dist_manager.node_count];
    node->device_id = device_id;
    strcpy(node->device_type, device_type);
    strcpy(node->ip_address, ip);
    node->port = port;
    strcpy(node->status, "online");
    node->last_heartbeat = time(NULL);
    
    dist_manager.node_count++;
    
    printf("设备节点添加成功: ID=%d, 类型=%s, IP=%s:%d\n", 
           device_id, device_type, ip, port);
    
    pthread_mutex_unlock(&dist_manager.lock);
    return 0;
}

// 更新设备心跳
void update_device_heartbeat(int device_id) {
    pthread_mutex_lock(&dist_manager.lock);
    
    for (int i = 0; i < dist_manager.node_count; i++) {
        if (dist_manager.nodes[i].device_id == device_id) {
            dist_manager.nodes[i].last_heartbeat = time(NULL);
            strcpy(dist_manager.nodes[i].status, "online");
            break;
        }
    }
    
    pthread_mutex_unlock(&dist_manager.lock);
}

// 检查设备在线状态
void check_device_status() {
    pthread_mutex_lock(&dist_manager.lock);
    
    time_t current_time = time(NULL);
    for (int i = 0; i < dist_manager.node_count; i++) {
        if (current_time - dist_manager.nodes[i].last_heartbeat > 30) {
            strcpy(dist_manager.nodes[i].status, "offline");
            printf("设备 %d 离线\n", dist_manager.nodes[i].device_id);
        }
    }
    
    pthread_mutex_unlock(&dist_manager.lock);
}

// 生成设备节点JSON
char* generate_nodes_json() {
    pthread_mutex_lock(&dist_manager.lock);
    
    static char json_buffer[4096];
    char temp_buffer[256];
    
    strcpy(json_buffer, "{\"nodes\":[");
    
    for (int i = 0; i < dist_manager.node_count; i++) {
        char last_heartbeat[20];
        struct tm* t = localtime(&dist_manager.nodes[i].last_heartbeat);
        strftime(last_heartbeat, sizeof(last_heartbeat), "%Y-%m-%d %H:%M:%S", t);
        
        snprintf(temp_buffer, sizeof(temp_buffer),
                "{\"id\":%d,\"type\":\"%s\",\"ip\":\"%s\",\"port\":%d,\"status\":\"%s\",\"lastHeartbeat\":\"%s\"}",
                dist_manager.nodes[i].device_id,
                dist_manager.nodes[i].device_type,
                dist_manager.nodes[i].ip_address,
                dist_manager.nodes[i].port,
                dist_manager.nodes[i].status,
                last_heartbeat);
        
        strcat(json_buffer, temp_buffer);
        if (i < dist_manager.node_count - 1) {
            strcat(json_buffer, ",");
        }
    }
    
    strcat(json_buffer, "]}");
    pthread_mutex_unlock(&dist_manager.lock);
    
    return json_buffer;
}

// 处理分布式消息
void handle_distributed_message(const char* message, int source_device_id) {
    printf("收到来自设备 %d 的分布式消息: %s\n", source_device_id, message);
    
    // 这里可以实现分布式任务分配、数据同步等逻辑
    if (strstr(message, "HEARTBEAT")) {
        update_device_heartbeat(source_device_id);
    } else if (strstr(message, "ALERT")) {
        // 分布式告警传播
        printf("分布式告警传播: %s\n", message);
    } else if (strstr(message, "DATA_SYNC")) {
        // 数据同步请求
        printf("处理数据同步请求\n");
    }
}

// UDP服务器线程
void* udp_server_thread(void* arg) {
    int sockfd;
    struct sockaddr_in server_addr, client_addr;
    socklen_t addr_len = sizeof(client_addr);
    char buffer[BUFFER_SIZE];
    
    // 创建UDP socket
    if ((sockfd = socket(AF_INET, SOCK_DGRAM, 0)) < 0) {
        perror("UDP socket creation failed");
        return NULL;
    }
    
    // 配置服务器地址
    memset(&server_addr, 0, sizeof(server_addr));
    server_addr.sin_family = AF_INET;
    server_addr.sin_addr.s_addr = INADDR_ANY;
    server_addr.sin_port = htons(DISTRIBUTED_PORT);
    
    // 绑定socket
    if (bind(sockfd, (const struct sockaddr *)&server_addr, sizeof(server_addr)) < 0) {
        perror("UDP bind failed");
        close(sockfd);
        return NULL;
    }
    
    printf("分布式UDP服务器启动在端口 %d\n", DISTRIBUTED_PORT);
    
    while (1) {
        int n = recvfrom(sockfd, buffer, BUFFER_SIZE, 0,
                        (struct sockaddr *)&client_addr, &addr_len);
        if (n > 0) {
            buffer[n] = '\0';
            
            // 解析消息格式: "DEVICE_ID:MESSAGE"
            char* colon = strchr(buffer, ':');
            if (colon) {
                *colon = '\0';
                int device_id = atoi(buffer);
                char* message = colon + 1;
                
                handle_distributed_message(message, device_id);
            }
        }
    }
    
    close(sockfd);
    return NULL;
}

// 状态检查线程
void* status_check_thread(void* arg) {
    while (1) {
        sleep(10); // 每10秒检查一次设备状态
        check_device_status();
    }
    return NULL;
}

// 启动分布式服务
void start_distributed_service() {
    pthread_t udp_thread, status_thread;
    
    init_distributed_manager();
    
    // 添加一些示例设备节点
    add_device_node(1001, "phone", "192.168.1.101", 8080);
    add_device_node(1002, "tablet", "192.168.1.102", 8080);
    add_device_node(1003, "watch", "192.168.1.103", 8080);
    add_device_node(1004, "industrial", "192.168.1.104", 8080);
    
    // 启动UDP服务器线程
    if (pthread_create(&udp_thread, NULL, udp_server_thread, NULL) != 0) {
        perror("Failed to create UDP server thread");
        return;
    }
    
    // 启动状态检查线程
    if (pthread_create(&status_thread, NULL, status_check_thread, NULL) != 0) {
        perror("Failed to create status check thread");
        return;
    }
    
    printf("分布式服务启动成功\n");
    
    pthread_detach(udp_thread);
    pthread_detach(status_thread);
}

// 测试函数
int main() {
    start_distributed_service();
    
    // 保持主线程运行
    while (1) {
        sleep(1);
    }
    
    return 0;
}
