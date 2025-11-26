# Makefile for Smart Factory Monitoring System Backend
CC = gcc
CFLAGS = -Wall -g -pthread
TARGET = smart_factory_server
SOURCES = main.c

# For Windows compilation
ifeq ($(OS),Windows_NT)
    TARGET = smart_factory_server.exe
    CFLAGS += -lws2_32
endif

all: $(TARGET)

$(TARGET): $(SOURCES)
	$(CC) $(CFLAGS) -o $(TARGET) $(SOURCES)

clean:
	rm -f $(TARGET) *.o

run: $(TARGET)
	./$(TARGET)

.PHONY: all clean run
