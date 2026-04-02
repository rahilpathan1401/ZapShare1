# Project Synopsis: ZapShare (Offline LAN Chat & File Sharing)

---

### 1. Project Title
**ZapShare** – A high-performance, real-time messaging and large-scale file-sharing platform designed for Local Area Networks (LAN) with a focus on Progressive Web App (PWA) architecture.

### 2. Introduction
In today’s collaborative work and academic environments, the need for fast, secure, and offline-capable communication is paramount. **ZapShare** provides a robust solution for local networks (Colleges, Offices, Hostels) by enabling instant 1v1 messaging and high-speed file transfer (up to 500MB+) without the need for an active internet connection.

### 3. Problem Statement
Traditional messaging apps (WhatsApp, Slack, Discord) rely heavily on cloud servers and internet connectivity. On local networks with limited internet access or high-latency issues, sharing large files or communicating across departments becomes a challenge. Privacy is also a concern when local sensitive data is routed through third-party global servers.

### 4. Objectives of the Proposed System
- **Offline Reliability**: 100% functionality without internet after initial setup.
- **Low Latency Real-Time Sync**: Instant message delivery using WebSockets (Socket.IO).
- **Large Scale File Transfer**: Direct peer-to-server-to-peer file sharing at LAN speeds.
- **Native Experience via PWA**: Allow users to "Install" the app on Windows, macOS, Android, and iOS.
- **Premium User Experience**: Modern typography, glassmorphism, and smooth animations to match industry standards.
- **Feature Richness**: Include typing indicators, read receipts (blue ticks), and user profile management.

### 5. Technical Stack
- **Backend (Server Side)**: 
    - **Language**: Python 3.10+
    - **Framework**: FastAPI (High-performance API)
    - **Real-Time Engine**: Socket.IO (with ASGI wrapper)
- **Frontend (Client Side)**:
    - **Core**: HTML5, Vanilla JavaScript (ES6+)
    - **Styling**: Modern CSS3 (Glassmorphism, Flexbox, CSS Grid)
    - **Icons**: Lucide Icons (Self-hosted)
- **Database**:
    - **Primary**: SQLite (Lightweight, serverless file-based DB)
    - **ORM**: SQLAlchemy
- **Authentication**:
    - **Session Management**: JWT (JSON Web Tokens)
    - **Security**: PBKDF2 Password Hashing

### 6. Key Modules
1.  **Authentication Module**: Manages local registration and JWT-based secure sessions.
2.  **Real-Time Messsaging Module**: Handles WebSocket connections for instant 1v1 chat.
3.  **File Management Module**: Optimized multipart file uploads and direct download links.
4.  **Peer Discovery Module**: Automatically lists all registered users on the network and tracks their online/offline status.
5.  **Profile Module**: Allows users to customize their display name, set a professional bio, and upload custom avatars.
6.  **PWA Module**: Implements Service Workers and Manifest.json for offline caching and installation.

### 7. Core Features
- **Typing Indicators**: Real-time status update ("typing...") in the chat header.
- **Read Receipts**: Visual confirmation (Sent/Delivered/Read) with industry-standard double ticks.
- **Offline Libraries**: All dependencies (Socket.IO, Icons) are local, ensuring the app works without any external CDNs.
- **Responsive Design**: Fluid layout that adapts to desktops, tablets, and mobile devices.

### 8. Conclusion
**ZapShare** bridges the gap between heavy cloud-based messengers and basic local file-sharing tools. By leveraging modern web technologies like FastAPI and Socket.IO, it provides a professional-grade communication suite that is fast, secure, and 100% internet-independent, making it an ideal choice for academic and corporate LAN environments.
