# ZapShare - Offline LAN Chat & File Sharing

ZapShare is a high-performance, 100% offline-capable real-time chat and file-sharing platform designed for Local Area Networks (LAN). Ideal for offices, colleges, or home networks where internet speed is a constraint or privacy is a priority.

## 🚀 Key Features
- **PWA Support**: Install it as a desktop or mobile application.
- **Real-Time 1v1 Chat**: Using Socket.IO for low latency.
- **Large File Sharing**: Send files up to 500MB over local Wi-Fi.
- **Typing Indicators**: See when the other person is writing.
- **Read Receipts**: Tracking message status (Sent, Delivered, Read).
- **Profile Customization**: Personal avatars and bio settings.
- **Premium UI**: Modern dark-mode interface with glassmorphism.

---

## 🛠️ Step-by-Step Installation Guide

Assume you have unzipped the project folder `ZapShare_Project` on your desktop.

### 1. Prerequisites
- **Python 3.10+**: Download from [python.org](https://www.python.org/downloads/) (Make sure "Add Python to PATH" is checked during installation).

### 2. Setup (Run these commands from the root folder)
Open your terminal (PowerShell or CMD) and navigate to the project folder:

```powershell
# Create a virtual environment
python -m venv venv

# Activate the virtual environment
.\venv\Scripts\activate

# Install all required libraries
pip install -r requirements.txt
```

### 3. Start the Application
Run the main startup script:
```powershell
python run.py
```
After running, the terminal will show your **LAN IP**, for example:
`Starting ZapShare on LAN IP: 192.168.1.36`
`Access it at: http://192.168.1.36:8000`

---

## 📱 How to Chat With Friends on the Same Wi-Fi
1.  Ensure all devices (laptops/phones) are connected to the **same Wi-Fi router**.
2.  On the other device, open any browser (Chrome, Safari, Edge).
3.  Type the **LAN IP address** shown on the host machine (e.g., `http://192.168.1.36:8000`).
4.  Register a new account and start chatting!

---

## 📂 Project Structure
- `localzap/`: Core application logic (FastAPI, Socket.IO).
- `static/`: Frontend assets (CSS, JS, Icons, Images).
- `templates/`: HTML structure.
- `zapshare.db`: SQLite database for persistent storage.
- `run.py`: Entry point for starting the server.
