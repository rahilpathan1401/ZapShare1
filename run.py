import uvicorn
import socket

def get_local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        # doesn't even have to be reachable
        s.connect(('10.255.255.255', 1))
        IP = s.getsockname()[0]
    except Exception:
        IP = '127.0.0.1'
    finally:
        s.close()
    return IP

if __name__ == "__main__":
    ip = get_local_ip()
    print(f"Starting ZapShare on LAN IP: {ip}")
    print(f"Access it at: http://{ip}:8000")

    uvicorn.run("localzap.main:full_app", host="0.0.0.0", port=8000, reload=True)

