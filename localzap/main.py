import os
import socketio
from fastapi import FastAPI, Depends, HTTPException, status, UploadFile, File as FastAPIFile, Request

from fastapi.responses import JSONResponse, FileResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
import shutil
import datetime

from .database import engine, Base, get_db
from .models import User, Message, File as FileModel
from .auth import get_password_hash, verify_password, create_access_token, decode_access_token
from .chat_logic import sio, sio_app, online_users



BASE_DIR = os.path.dirname(os.path.abspath(__file__))
# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="ZapShare")



# CORS and Socket.IO
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static and Templates
app.mount("/static", StaticFiles(directory=os.path.join(BASE_DIR, "static")), name="static")
UPLOAD_DIR = os.path.join(BASE_DIR, "static", "uploads")
if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)


# JWT Dependency
async def get_current_user(request: Request, db: Session = Depends(get_db)):
    token = request.headers.get("Authorization")
    if not token or not token.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authorized")
    
    token = token.split(" ")[1]
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    email = payload.get("sub")
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

@app.get("/")
async def read_index():
    return FileResponse(os.path.join(BASE_DIR, "templates", "index.html"))


# Auth Endpoints
@app.post("/register")
async def register(data: dict, db: Session = Depends(get_db)):
    # Simple validation
    name = data.get("name")
    email = data.get("email")
    password = data.get("password")
    print(f"Received password length: {len(password) if password else 0}")
    
    if db.query(User).filter(User.email == email).first():

        raise HTTPException(status_code=400, detail="Email already registered")
    
    try:
        db_user = User(name=name, email=email, password=get_password_hash(password))
        db.add(db_user)
        db.commit()
    except Exception as e:
        print(f"Registration Error: {e}")
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    return {"message": "User registered successfully"}


@app.post("/login")
async def login(data: dict, db: Session = Depends(get_db)):
    email = data.get("email")
    password = data.get("password")
    
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(password, user.password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token = create_access_token(data={"sub": user.email})
    return {
        "access_token": access_token, 
        "token_type": "bearer", 
        "user": {
            "id": user.user_id,
            "name": user.name,
            "email": user.email,
            "bio": user.bio,
            "profile_pic": user.profile_pic
        }
    }


# User Management
@app.get("/users")
async def get_users(db: Session = Depends(get_db)):
    users = db.query(User).all()
    # Mask sensitive data
    result = []
    for u in users:
        result.append({
            "user_id": u.user_id,
            "name": u.name,
            "email": u.email,
            "status": "online" if u.user_id in online_users else "offline",
            "bio": u.bio or "",
            "profile_pic": u.profile_pic or "/static/default_avatar.png"
        })
    return result


# Chat History
@app.get("/messages/{other_user_id}")
async def get_messages(other_user_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    msgs = db.query(Message).filter(
        ((Message.sender_id == current_user.user_id) & (Message.receiver_id == other_user_id)) |
        ((Message.sender_id == other_user_id) & (Message.receiver_id == current_user.user_id))
    ).order_by(Message.timestamp.asc()).all()
    return msgs

@app.post("/messages")
async def save_message(msg_data: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    receiver_id = int(msg_data.get("receiver_id"))
    from .chat_logic import online_users
    # Set status to delivered if online
    status = "delivered" if receiver_id in online_users else "sent"
    
    new_msg = Message(
        sender_id=current_user.user_id,
        receiver_id=receiver_id,
        message=msg_data.get("message"),
        timestamp=datetime.datetime.utcnow(),
        status=status
    )
    db.add(new_msg)
    db.commit()
    return {"status": status}



# Profile Management
@app.post("/profile/update")
async def update_profile(data: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    current_user.name = data.get("name", current_user.name)
    current_user.bio = data.get("bio", current_user.bio)
    db.commit()
    return {"message": "Profile updated"}

@app.post("/profile/upload_pic")
async def upload_profile_pic(file: UploadFile = FastAPIFile(...), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    file_path = os.path.join(UPLOAD_DIR, f"profile_{current_user.user_id}_{file.filename}")
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    current_user.profile_pic = f"/static/uploads/{os.path.basename(file_path)}"
    db.commit()
    return {"profile_pic": current_user.profile_pic}

@app.post("/messages/mark_read/{other_user_id}")
async def mark_read(other_user_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(Message).filter(
        (Message.sender_id == other_user_id) & 
        (Message.receiver_id == current_user.user_id) &
        (Message.status != "read")
    ).update({"status": "read"})
    db.commit()
    return {"status": "updated"}


# File Sharing
@app.post("/upload")
async def upload_file(
    receiver_id: int,
    file: UploadFile = FastAPIFile(...), 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    file_path = os.path.join(UPLOAD_DIR, f"{datetime.datetime.now().timestamp()}_{file.filename}")
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    file_metadata = FileModel(
        file_name=file.filename,
        file_size=os.path.getsize(file_path),
        file_type=file.content_type,
        sender_id=current_user.user_id,
        receiver_id=receiver_id,
        file_path=file_path
    )
    db.add(file_metadata)
    db.commit()
    db.refresh(file_metadata)
    
    return {
        "file_id": file_metadata.file_id, 
        "file_name": file.filename, 
        "file_path": f"/download/{file_metadata.file_id}"
    }

@app.get("/download/{file_id}")
async def download_file(file_id: int, db: Session = Depends(get_db)):
    file_obj = db.query(FileModel).filter(FileModel.file_id == file_id).first()
    if not file_obj:
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(file_obj.file_path, filename=file_obj.file_name)

# Wrap the FastAPI app with Socket.IO ASGIApp
full_app = socketio.ASGIApp(sio, other_asgi_app=app)

