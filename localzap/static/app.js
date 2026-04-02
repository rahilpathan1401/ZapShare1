const app = {
    user: null,
    token: null,
    selectedUser: null,
    socket: null,
    users: [],

    init() {
        this.token = localStorage.getItem('token');
        this.user = JSON.parse(localStorage.getItem('user'));
        this.selectedUser = null;
        this.socket = null;
        this.users = [];
        if (this.token && this.user) {
            this.showApp();
        } else {
            this.showLogin();
        }
    },

    showLogin() {
        document.getElementById('auth-section').classList.remove('hidden');
        document.getElementById('app-section').style.display = 'none';
        document.getElementById('login-form').classList.remove('hidden');
        document.getElementById('register-form').classList.add('hidden');
    },

    showRegister() {
        document.getElementById('login-form').classList.add('hidden');
        document.getElementById('register-form').classList.remove('hidden');
    },

    showApp() {
        document.getElementById('auth-section').classList.add('hidden');
        document.getElementById('app-section').style.display = 'grid';
        if (document.getElementById('current-user-email')) {
            document.getElementById('current-user-email').innerText = this.user.email || '';
        }
        this.initSocket();
        this.fetchUsers();
    },


    async register() {
        const name = document.getElementById('reg-name').value;
        const email = document.getElementById('reg-email').value;
        const password = document.getElementById('reg-password').value;

        try {
            const res = await fetch('/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password })
            });
            const data = await res.json();
            if (res.ok) {
                alert("Registration successful! Please login.");
                this.showLogin();
            } else {
                alert(data.detail || "Registration failed");
            }
        } catch (e) {
            console.error(e);
            alert("Registration failed: Network error or server is down.");
        }

    },

    async login() {
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        try {
            const res = await fetch('/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            if (res.ok) {
                this.token = data.access_token;
                this.user = data.user;
                localStorage.setItem('token', this.token);
                localStorage.setItem('user', JSON.stringify(this.user));
                this.showApp();
            }
 else {
                alert(data.detail || "Login failed");
            }
        } catch (e) {
            console.error(e);
            alert("Login failed: Network error or server is down.");
        }

    },

    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (this.socket) this.socket.disconnect();
        window.location.reload();
    },

    initSocket() {
        this.socket = io({
            auth: { token: this.token }
        });

        this.socket.on('connect', () => {
            this.socket.emit('join', { user_id: this.user.id });
        });

        this.socket.on('receive_msg', (data) => {
            console.log("Received message via socket:", data);
            if (this.selectedUser && Number(data.sender_id) === Number(this.selectedUser.user_id)) {
                this.renderMessage(data, 'received');
                this.scrollToBottom();
            } else {

                // If another user messages, maybe highlight them in the list?
                const userIdx = this.users.findIndex(u => u.user_id === data.sender_id);
                if (userIdx !== -1) {
                    // Simple highlight for now: refresh the user list
                    this.fetchUsers();
                }
            }
        });


        this.socket.on('msg_read_update', (data) => {
            if (this.selectedUser && Number(data.sender_id) === Number(this.selectedUser.user_id)) {
                this.fetchMessages();
            }
        });

        this.socket.on('typing_update', (data) => {
            if (this.selectedUser && Number(data.sender_id) === Number(this.selectedUser.user_id)) {
                const statusText = document.getElementById('chat-with-bio');
                if (data.is_typing) {
                    statusText.innerText = 'typing...';
                    statusText.style.color = 'var(--accent)';
                } else {
                    statusText.innerText = this.selectedUser.bio || '';
                    statusText.style.color = 'var(--text-muted)';
                }
            }
        });


        this.socket.on('user_status', (data) => {
            const userIdx = this.users.findIndex(u => u.user_id === data.user_id);
            if (userIdx !== -1) {
                this.users[userIdx].status = data.status;
                this.renderUserList();
            }
        });
    },



    async fetchUsers() {
        console.log("Fetching users...");
        const res = await fetch('/users');
        this.users = await res.json();
        console.log("Total users fetched:", this.users.length);
        this.renderUserList();

        if (this.user) {
            const me = this.users.find(u => Number(u.user_id) === Number(this.user.id));
            if (me) {
                document.getElementById('my-avatar').src = me.profile_pic || '/static/default_avatar.png';
                this.user.profile_pic = me.profile_pic;
                this.user.bio = me.bio;
                localStorage.setItem('user', JSON.stringify(this.user));
            }
        }
    },


    renderUserList() {
        console.log("Rendering user list. Current user state:", this.user);
        const list = document.getElementById('user-list');
        list.innerHTML = '';
        
        if (!this.users || !Array.isArray(this.users)) {
            console.error("Users list is invalid:", this.users);
            return;
        }

        this.users.forEach(u => {
            // Robust ID check
            const isMe = this.user && (Number(u.user_id) === Number(this.user.id));
            if (isMe) return;

            const div = document.createElement('div');
            div.className = `user-item ${this.selectedUser?.user_id === u.user_id ? 'active' : ''}`;
            div.onclick = () => this.selectUser(u);
            div.innerHTML = `
                <img src="${u.profile_pic || '/static/default_avatar.png'}" class="avatar">
                <div class="user-info">
                    <strong>${u.name || 'Unknown'}</strong>
                    <span class="user-bio">${u.bio || ''}</span>
                </div>
                <div class="status-dot ${u.status || 'offline'}"></div>
            `;
            list.appendChild(div);
        });
        console.log("Rendered " + list.children.length + " users in sidebar");
    },


    selectUser(user) {
        this.selectedUser = user;
        document.getElementById('no-chat-selected').classList.add('hidden');
        document.getElementById('chat-active').classList.remove('hidden');
        document.getElementById('chat-active').classList.add('flex');
        document.getElementById('chat-with-name').innerText = user.name;
        document.getElementById('chat-with-bio').innerText = user.bio || '';
        document.getElementById('chat-with-avatar').src = user.profile_pic || '/static/default_avatar.png';
        
        const dot = document.getElementById('chat-status-dot');
        dot.className = `status-dot ${user.status}`;
        
        this.fetchMessages();
        this.renderUserList();
        this.markAsRead(user.user_id);
        lucide.createIcons();
    },

    async markAsRead(otherUserId) {
        this.socket.emit('msg_read', { sender_id: this.user.id, receiver_id: otherUserId });
    },



    async fetchMessages() {
        try {
            const res = await fetch(`/messages/${this.selectedUser.user_id}`, {
                headers: { 'Authorization': `Bearer ${this.token}` }
            });
            const msgs = await res.json();
            const container = document.getElementById('messages-container');
            container.innerHTML = '';
            msgs.forEach(m => {
                const type = m.sender_id === this.user.id ? 'sent' : 'received';
                this.renderMessage(m, type);
            });
            this.scrollToBottom();
        } catch (e) {
            console.error(e);
        }
    },

    async sendMessage() {
        const input = document.getElementById('message-input');
        const text = input.value.trim();
        if (!text || !this.selectedUser) return;

        const msgData = {
            sender_id: this.user.id,
            receiver_id: this.selectedUser.user_id,
            message: text,
            timestamp: new Date().toISOString()
        };

        // Save to DB
        try {
            await fetch('/messages', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.token}`
                },
                body: JSON.stringify(msgData)
            });
            
            // Emit via Socket
            this.socket.emit('send_msg', msgData);
            
            this.renderMessage(msgData, 'sent');
            input.value = '';
            this.scrollToBottom();
        } catch (e) {
            console.error(e);
        }
    },

    renderMessage(m, type) {
        const container = document.getElementById('messages-container');
        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${type}`;

        let content = '';
        // Check if it's a file link (simple heuristic: starts with /download/)
        if (m.message && m.message.startsWith('/download/')) {
            const parts = m.message.split('|'); // /download/id|filename
            const url = parts[0];
            const name = parts[1] || 'File';
            const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(name);

            if (isImage) {
                content = `
                    <div class="msg-image-container">
                        <img src="${url}" class="chat-img" onclick="window.open('${url}')">
                        <a href="${url}" class="msg-file-link" target="_blank">${name}</a>
                    </div>
                `;
            } else {
                content = `
                    <a href="${url}" class="msg-file" target="_blank">
                        <i data-lucide="file"></i>
                        <span>${name}</span>
                    </a>
                `;
            }
        } else {
            content = m.message;
        }

        let statusIcon = '';
        if (type === 'sent') {
            if (m.status === 'read') {
                statusIcon = '<i data-lucide="check-check" style="color: #3498db; width: 14px;"></i>';
            } else if (m.status === 'delivered') {
                statusIcon = '<i data-lucide="check-check" style="color: var(--text-muted); width: 14px;"></i>';
            } else {
                statusIcon = '<i data-lucide="check" style="color: var(--text-muted); width: 14px;"></i>';
            }
        }

        msgDiv.innerHTML = `
            <div class="msg-content">${content}</div>
            <div class="msg-meta">
                ${statusIcon}
            </div>
        `;
        container.appendChild(msgDiv);
        lucide.createIcons();
    },




    async handleFileUpload(input) {
        if (!input.files || !input.files[0] || !this.selectedUser) return;
        const file = input.files[0];
        const formData = new FormData();
        formData.append('file', file);
        formData.append('receiver_id', this.selectedUser.user_id);

        try {
            const res = await fetch(`/upload?receiver_id=${this.selectedUser.user_id}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${this.token}` },
                body: formData
            });
            const data = await res.json();
            if (res.ok) {
                const msgText = `${data.file_path}|${data.file_name}`;
                const msgData = {
                    sender_id: this.user.id,
                    receiver_id: this.selectedUser.user_id,
                    message: msgText,
                    timestamp: new Date().toISOString()
                };

                // Save message link to DB
                await fetch('/messages', {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${this.token}`
                    },
                    body: JSON.stringify(msgData)
                });

                this.socket.emit('send_msg', msgData);
                this.renderMessage(msgData, 'sent');
                this.scrollToBottom();
            }
        } catch (e) {
            console.error(e);
        }
        input.value = ''; // Reset
    },

    scrollToBottom() {
        const container = document.getElementById('messages-container');
        container.scrollTop = container.scrollHeight;
    },

    toggleEmojiPicker() {
        document.getElementById('emoji-picker').classList.toggle('hidden');
    },

    addEmoji(emoji) {
        const input = document.getElementById('message-input');
        input.value += emoji;
        input.focus();
        this.toggleEmojiPicker();
    },

    showSettings() {
        document.getElementById('settings-modal').classList.remove('hidden');
        document.getElementById('settings-name').value = this.user.name;
        document.getElementById('settings-bio').value = this.user.bio || '';
        document.getElementById('settings-avatar').src = this.user.profile_pic || '/static/default_avatar.png';
    },

    hideSettings() {
        document.getElementById('settings-modal').classList.add('hidden');
    },

    async handleAvatarUpload(input) {
        const file = input.files[0];
        if (!file) return;
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/profile/upload_pic', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${this.token}` },
            body: formData
        });
        const data = await res.json();
        document.getElementById('settings-avatar').src = data.profile_pic;
        this.user.profile_pic = data.profile_pic;
        localStorage.setItem('user', JSON.stringify(this.user));
        this.fetchUsers();
    },

    async updateProfile() {
        const name = document.getElementById('settings-name').value;
        const bio = document.getElementById('settings-bio').value;
        await fetch('/profile/update', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.token}`
            },
            body: JSON.stringify({ name, bio })
        });
        this.user.name = name;
        this.user.bio = bio;
        localStorage.setItem('user', JSON.stringify(this.user));
        this.hideSettings();
        this.fetchUsers();
    },

    typingTimeout: null,

    handleTyping() {
        if (!this.selectedUser) return;
        if (this.typingTimeout) clearTimeout(this.typingTimeout);
        
        this.socket.emit('typing', { receiver_id: this.selectedUser.user_id });
        
        this.typingTimeout = setTimeout(() => {
            this.socket.emit('stop_typing', { receiver_id: this.selectedUser.user_id });
        }, 2000);
    }
};




document.addEventListener('DOMContentLoaded', () => app.init());
