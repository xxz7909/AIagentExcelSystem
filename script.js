// 配置
const CONFIG = {
    // API配置 - 根据你的需求修改
    apiType: 'custom', // 'openai', 'custom', 'mock'
    apiEndpoint: 'http://127.0.0.1:3000/api/fill-management-table',
    apiKey: '', // custom 模式通常不需要
    model: 'gpt-4o-mini',
    maxTokens: 2000,
    temperature: 0.7,
};

// 状态管理
const state = {
    messages: [],
    currentChatId: null,
    chatHistory: [],
    isWaiting: false,
};

// DOM元素
const elements = {
    messageInput: document.getElementById('messageInput'),
    sendBtn: document.getElementById('sendBtn'),
    messagesContainer: document.getElementById('messagesContainer'),
    welcomeMessage: document.getElementById('welcomeMessage'),
    chatHistory: document.getElementById('chatHistory'),
    newChatBtn: document.getElementById('newChatBtn'),
};

// 初始化
function init() {
    loadChatHistory();
    setupEventListeners();
    adjustTextareaHeight();
}

// 设置事件监听器
function setupEventListeners() {
    elements.sendBtn.addEventListener('click', handleSendMessage);
    elements.messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    });
    elements.messageInput.addEventListener('input', () => {
        adjustTextareaHeight();
        updateSendButton();
    });
    elements.newChatBtn.addEventListener('click', startNewChat);
}

// 调整文本区域高度
function adjustTextareaHeight() {
    const textarea = elements.messageInput;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px';
}

// 更新发送按钮状态
function updateSendButton() {
    const hasText = elements.messageInput.value.trim().length > 0;
    elements.sendBtn.disabled = !hasText || state.isWaiting;
}

// 处理发送消息
async function handleSendMessage() {
    const message = elements.messageInput.value.trim();
    if (!message || state.isWaiting) return;

    // 隐藏欢迎消息
    if (elements.welcomeMessage) {
        elements.welcomeMessage.style.display = 'none';
    }

    // 添加用户消息
    addMessage('user', message);
    elements.messageInput.value = '';
    adjustTextareaHeight();
    updateSendButton();

    // 显示AI正在输入
    const typingId = showTypingIndicator();

    // 发送到API
    state.isWaiting = true;
    updateSendButton();

    try {
        const response = await sendToAPI(message);
        removeTypingIndicator(typingId);
        addMessage('ai', response);
    } catch (error) {
        removeTypingIndicator(typingId);
        addMessage('ai', `抱歉，发生了错误：${error.message}`);
        console.error('API错误:', error);
    } finally {
        state.isWaiting = false;
        updateSendButton();
    }
}

// 添加消息到界面
function addMessage(role, content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;
    
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = role === 'user' ? 'U' : 'AI';
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    
    const textDiv = document.createElement('div');
    textDiv.className = 'message-text';
    textDiv.textContent = content;
    
    // 简单的Markdown支持（代码块）
    textDiv.innerHTML = formatMessage(content);
    
    contentDiv.appendChild(textDiv);
    messageDiv.appendChild(avatar);
    messageDiv.appendChild(contentDiv);
    
    elements.messagesContainer.appendChild(messageDiv);
    
    // 保存消息到状态
    state.messages.push({ role, content });
    
    // 滚动到底部
    scrollToBottom();
    
    // 保存聊天历史
    saveChatHistory();
}

// 格式化消息（简单的Markdown支持）
function formatMessage(text) {
    // 转义HTML
    let html = text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    
    // 代码块
    html = html.replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
        return `<pre><code>${code.trim()}</code></pre>`;
    });
    
    // 行内代码
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    
    // 换行
    html = html.replace(/\n/g, '<br>');
    
    return html;
}

// 显示输入指示器
function showTypingIndicator() {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message ai';
    messageDiv.id = 'typing-indicator';
    
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.textContent = 'AI';
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    
    const typingDiv = document.createElement('div');
    typingDiv.className = 'typing-indicator';
    typingDiv.innerHTML = `
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
    `;
    
    contentDiv.appendChild(typingDiv);
    messageDiv.appendChild(avatar);
    messageDiv.appendChild(contentDiv);
    
    elements.messagesContainer.appendChild(messageDiv);
    scrollToBottom();
    
    return 'typing-indicator';
}

// 移除输入指示器
function removeTypingIndicator(id) {
    const indicator = document.getElementById(id);
    if (indicator) {
        indicator.remove();
    }
}

// 发送到API
async function sendToAPI(message) {
    // 构建消息历史
    const messages = [
        ...state.messages.map(msg => ({
            role: msg.role === 'user' ? 'user' : 'assistant',
            content: msg.content
        })),
        { role: 'user', content: message }
    ];

    if (CONFIG.apiType === 'mock') {
        // 模拟API响应
        return new Promise((resolve) => {
            setTimeout(() => {
                resolve('这是一个模拟响应。请配置真实的API端点来使用实际的大模型服务。');
            }, 1000);
        });
    }

    if (CONFIG.apiType === 'openai') {
        return await callOpenAIAPI(messages);
    }

    if (CONFIG.apiType === 'deepseek') {
        return await callDeepSeekAPI(messages);
    }

    if (CONFIG.apiType === 'custom') {
        return await callCustomAPI(message);
    }
}

// 调用OpenAI API
async function callOpenAIAPI(messages) {
    const apiKey = CONFIG.apiKey || prompt('请输入OpenAI API密钥:');
    if (!apiKey) {
        throw new Error('需要API密钥');
    }

    const response = await fetch(CONFIG.apiEndpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: CONFIG.model,
            messages: messages,
            max_tokens: CONFIG.maxTokens,
            temperature: CONFIG.temperature,
            stream: false
        })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'API请求失败');
    }

    const data = await response.json();
    return data.choices[0].message.content;
}
// 调用DeepSeek API
async function callDeepSeekAPI(messages) {
    const apiKey = CONFIG.apiKey || prompt('请输入DeepSeek API密钥:');
    if (!apiKey) {
        throw new Error('需要API密钥');
    }

    const response = await fetch(CONFIG.apiEndpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: CONFIG.model,
            messages: messages,
            max_tokens: CONFIG.maxTokens,
            temperature: CONFIG.temperature,
            stream: false
        })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'API请求失败');
    }

    const data = await response.json();
    return data.choices[0].message.content;
}
// 调用自定义API
async function callCustomAPI(message) {
    // 将用户输入直接作为 tableText 发送到后端自动填表接口
    const payload = {
        tableText: message,
        campuses: null, // 允许后端使用默认校区
    };

    const response = await fetch(CONFIG.apiEndpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(CONFIG.apiKey && { 'Authorization': `Bearer ${CONFIG.apiKey}` })
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        const errText = await response.text();
        throw new Error(`API请求失败: ${errText}`);
    }

    const data = await response.json();
    // 将 downloadUrl 友好展示
    if (data.downloadUrl) {
        const url = data.downloadUrl.startsWith('http')
            ? data.downloadUrl
            : `${new URL(CONFIG.apiEndpoint).origin}${data.downloadUrl.startsWith('/') ? data.downloadUrl : `/${data.downloadUrl}`}`;
        return `生成完成：\n下载链接：${url}\n文件ID：${data.fileId || ''}\n预览：${JSON.stringify(data.preview || data.metadata?.preview || [], null, 2)}`;
    }
    return data.response || data.content || data.message || JSON.stringify(data);
}

// 滚动到底部
function scrollToBottom() {
    elements.messagesContainer.scrollTop = elements.messagesContainer.scrollHeight;
}

// 开始新对话
function startNewChat() {
    if (state.messages.length > 0) {
        if (!confirm('确定要开始新对话吗？当前对话将被保存。')) {
            return;
        }
    }
    
    state.messages = [];
    state.currentChatId = null;
    elements.messagesContainer.innerHTML = '';
    if (elements.welcomeMessage) {
        elements.welcomeMessage.style.display = 'flex';
    }
    saveChatHistory();
}

// 保存聊天历史
function saveChatHistory() {
    if (state.messages.length === 0) return;
    
    if (!state.currentChatId) {
        state.currentChatId = Date.now().toString();
    }
    
    const chatTitle = state.messages[0]?.content?.substring(0, 30) || '新对话';
    
    const chatData = {
        id: state.currentChatId,
        title: chatTitle,
        messages: state.messages,
        timestamp: Date.now()
    };
    
    // 更新或添加聊天历史
    const existingIndex = state.chatHistory.findIndex(chat => chat.id === state.currentChatId);
    if (existingIndex >= 0) {
        state.chatHistory[existingIndex] = chatData;
    } else {
        state.chatHistory.unshift(chatData);
    }
    
    // 限制历史记录数量
    if (state.chatHistory.length > 50) {
        state.chatHistory = state.chatHistory.slice(0, 50);
    }
    
    // 保存到本地存储
    localStorage.setItem('chatHistory', JSON.stringify(state.chatHistory));
    
    // 更新UI
    renderChatHistory();
}

// 加载聊天历史
function loadChatHistory() {
    const saved = localStorage.getItem('chatHistory');
    if (saved) {
        try {
            state.chatHistory = JSON.parse(saved);
            renderChatHistory();
        } catch (e) {
            console.error('加载聊天历史失败:', e);
        }
    }
}

// 渲染聊天历史
function renderChatHistory() {
    elements.chatHistory.innerHTML = '';
    
    state.chatHistory.forEach(chat => {
        const item = document.createElement('div');
        item.className = 'chat-history-item';
        item.textContent = chat.title;
        item.title = chat.title;
        item.addEventListener('click', () => loadChat(chat));
        elements.chatHistory.appendChild(item);
    });
}

// 加载聊天
function loadChat(chatData) {
    state.currentChatId = chatData.id;
    state.messages = chatData.messages;
    
    // 清空并重新渲染消息
    elements.messagesContainer.innerHTML = '';
    if (elements.welcomeMessage) {
        elements.welcomeMessage.style.display = 'none';
    }
    
    state.messages.forEach(msg => {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${msg.role}`;
        
        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.textContent = msg.role === 'user' ? 'U' : 'AI';
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        
        const textDiv = document.createElement('div');
        textDiv.className = 'message-text';
        textDiv.innerHTML = formatMessage(msg.content);
        
        contentDiv.appendChild(textDiv);
        messageDiv.appendChild(avatar);
        messageDiv.appendChild(contentDiv);
        
        elements.messagesContainer.appendChild(messageDiv);
    });
    
    scrollToBottom();
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', init);

