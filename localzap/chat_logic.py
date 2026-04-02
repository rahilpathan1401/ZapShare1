import socketio
from typing import Dict, Any

sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*', logger=True, engineio_logger=True)

sio_app = socketio.ASGIApp(sio)

# Keep track of online users: {user_id: sid}
online_users: Dict[int, str] = {}

@sio.event
async def connect(sid, environ, auth=None):
    print(f"DEBUG: Client connected | sid: {sid} | auth: {auth}")

@sio.event
async def join(sid, data):
    print(f"DEBUG: Join event | sid: {sid} | data: {data}")
    user_id = data.get("user_id")
    if user_id:
        user_id = int(user_id)
        online_users[user_id] = sid
        await sio.emit("user_status", {"user_id": user_id, "status": "online"})
        print(f"DEBUG: User {user_id} mapped to sid {sid}")
    else:
        print(f"DEBUG: Join event failed - no user_id in data")



@sio.event
async def disconnect(sid):
    user_id_to_remove = None
    for user_id, user_sid in online_users.items():
        if user_sid == sid:
            user_id_to_remove = user_id
            break
    
    if user_id_to_remove:
        del online_users[user_id_to_remove]
        await sio.emit("user_status", {"user_id": user_id_to_remove, "status": "offline"})
        print(f"User {user_id_to_remove} disconnected")

@sio.event
async def send_msg(sid, data):
    sender_id = int(data.get("sender_id"))
    receiver_id = int(data.get("receiver_id"))
    message = data.get("message")
    
    print(f"Attempting to send msg from {sender_id} to {receiver_id}")
    print(f"Online users map: {online_users}")

    if receiver_id in online_users:
        receiver_sid = online_users[receiver_id]
        print(f"DEBUG: Emitting to {receiver_id} at {receiver_sid}")
        # Mark as delivered if recipient is online
        data['status'] = 'delivered'
        await sio.emit("receive_msg", data, room=receiver_sid)
    else:
        print(f"DEBUG: Receiver {receiver_id} not found in {online_users.keys()}")
    
    # Broadcast to ALL just for debugging - remove after test
    # await sio.emit("debug_msg", {"info": f"Msg from {sender_id} sent"})

@sio.event
async def msg_read(sid, data):
    sender_id = int(data.get("sender_id"))
    receiver_id = int(data.get("receiver_id"))
    if receiver_id in online_users:
        await sio.emit("msg_read_update", {"sender_id": sender_id}, room=online_users[receiver_id])

@sio.event
async def typing(sid, data):
    receiver_id = int(data.get("receiver_id"))
    sender_id = next((uid for uid, usid in online_users.items() if usid == sid), None)
    if sender_id and receiver_id in online_users:
        await sio.emit("typing_update", {"sender_id": sender_id, "is_typing": True}, room=online_users[receiver_id])

@sio.event
async def stop_typing(sid, data):
    receiver_id = int(data.get("receiver_id"))
    sender_id = next((uid for uid, usid in online_users.items() if usid == sid), None)
    if sender_id and receiver_id in online_users:
        await sio.emit("typing_update", {"sender_id": sender_id, "is_typing": False}, room=online_users[receiver_id])




    
    # Message is also stored in DB via REST API by the sender client, 
    # but we could also do it here if needed.
    # For simplicity, let's assume the sender hits a REST endpoint to save and this is for real-time delivery.
