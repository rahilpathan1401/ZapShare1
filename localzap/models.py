from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, BigInteger, Enum
from sqlalchemy.orm import relationship
import datetime
from .database import Base

class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    email = Column(String, unique=True, index=True)
    password = Column(String)
    status = Column(String, default="offline") # online / offline
    bio = Column(String, default="")
    profile_pic = Column(String, default="/static/default_avatar.png")


class Message(Base):
    __tablename__ = "messages"

    chat_id = Column(Integer, primary_key=True, index=True)
    sender_id = Column(Integer, ForeignKey("users.user_id"))
    receiver_id = Column(Integer, ForeignKey("users.user_id"))
    message = Column(Text)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    status = Column(String, default="sent") # sent / delivered / read


class File(Base):
    __tablename__ = "files"

    file_id = Column(Integer, primary_key=True, index=True)
    file_name = Column(String)
    file_size = Column(BigInteger)
    file_type = Column(String)
    sender_id = Column(Integer, ForeignKey("users.user_id"))
    receiver_id = Column(Integer, ForeignKey("users.user_id"))
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    file_path = Column(String)
