/**
 * Tarik AI - Main Script
 * Handles Chat, Voice, Theme, and LocalStorage
 */

document.addEventListener('DOMContentLoaded', () => {
    const chatDisplay = document.getElementById('chat-display');
    const userInput = document.getElementById('user-input');
    const sendBtn = document.getElementById('send-btn');
    const voiceBtn = document.getElementById('voice-btn');
    const themeToggle = document.getElementById('theme-toggle');
    const clearChat = document.getElementById('clear-chat');
    const typingIndicator = document.getElementById('typing-indicator');
    const whatsappBtn = document.getElementById('whatsapp-btn');

    let isRecording = false;
    let chatHistory = JSON.parse(localStorage.getItem('tarik_chat_history')) || [];

    // Initialize
    loadHistory();
    updateWhatsAppLink();

    // --- CHAT LOGIC ---

    async function handleSendMessage() {
        const text = userInput.value.trim();
        if (!text) return;

        // Add User Message
        addMessage(text, 'user');
        userInput.value = '';
        userInput.style.height = 'auto';
        
        // Save to history
        chatHistory.push({ role: 'user', text });
        saveHistory();

        // Show Typing
        typingIndicator.classList.remove('hidden');
        scrollToBottom();

        try {
            const response = await callGeminiAPI(text);
            typingIndicator.classList.add('hidden');
            
            if (response) {
                addMessage(response, 'ai');
                chatHistory.push({ role: 'model', text: response });
                saveHistory();
                speak(response); // Text to Speech
            }
        } catch (error) {
            typingIndicator.classList.add('hidden');
            addMessage("Sorry, I encountered an error. Please check your API key in config.js.", 'ai');
            console.error(error);
        }
    }

    async function callGeminiAPI(prompt) {
        if (CONFIG.GEMINI_API_KEY === "YOUR_API_KEY_HERE") {
            throw new Error("API Key missing");
        }

        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${CONFIG.GEMINI_API_KEY}`;
        
        const historyContext = chatHistory.slice(-6).map(msg => ({
            role: msg.role === 'user' ? 'user' : 'model',
            parts: [{ text: msg.text }]
        }));

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [
                    ...historyContext,
                    { role: 'user', parts: [{ text: prompt }] }
                ],
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 800,
                }
            })
        });

        const data = await response.json();
        if (data.error) throw new Error(data.error.message);
        return data.candidates[0].content.parts[0].text;
    }

    function addMessage(text, sender) {
        // Remove welcome screen if present
        const welcome = document.querySelector('.welcome-screen');
        if (welcome) welcome.remove();

        const msgDiv = document.createElement('div');
        msgDiv.className = `message ${sender}-message`;
        msgDiv.innerText = text;
        chatDisplay.appendChild(msgDiv);
        scrollToBottom();
    }

    // --- VOICE FEATURES ---

    // Speech to Text
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new Recognition();
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => {
            isRecording = true;
            voiceBtn.classList.add('active');
            voiceBtn.innerHTML = '<i class="fas fa-stop"></i>';
        };

        recognition.onend = () => {
            isRecording = false;
            voiceBtn.classList.remove('active');
            voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        };

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            userInput.value = transcript;
            handleSendMessage();
        };

        voiceBtn.onclick = () => {
            if (isRecording) recognition.stop();
            else recognition.start();
        };
    } else {
        voiceBtn.style.display = 'none';
    }

    // Text to Speech
    function speak(text) {
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 1;
            utterance.pitch = 1;
            // window.speechSynthesis.speak(utterance); // Uncomment to enable auto-speak
        }
    }

    // --- UTILS ---

    function scrollToBottom() {
        chatDisplay.scrollTop = chatDisplay.scrollHeight;
    }

    function saveHistory() {
        localStorage.setItem('tarik_chat_history', JSON.stringify(chatHistory));
    }

    function loadHistory() {
        if (chatHistory.length > 0) {
            const welcome = document.querySelector('.welcome-screen');
            if (welcome) welcome.remove();
            chatHistory.forEach(msg => addMessage(msg.text, msg.role === 'user' ? 'user' : 'ai'));
        }
    }

    function updateWhatsAppLink() {
        whatsappBtn.href = `https://wa.me/${CONFIG.WHATSAPP_NUMBER}`;
    }

    // --- EVENT LISTENERS ---

    sendBtn.addEventListener('click', handleSendMessage);

    userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    });

    userInput.addEventListener('input', () => {
        userInput.style.height = 'auto';
        userInput.style.height = userInput.scrollHeight + 'px';
    });

    themeToggle.addEventListener('click', () => {
        document.body.classList.toggle('dark-theme');
        const isDark = document.body.classList.contains('dark-theme');
        themeToggle.innerHTML = isDark ? '<i class="fas fa-moon"></i>' : '<i class="fas fa-sun"></i>';
    });

    clearChat.addEventListener('click', () => {
        if (confirm("Clear all chat history?")) {
            chatHistory = [];
            localStorage.removeItem('tarik_chat_history');
            location.reload();
        }
    });

    // Global suggestion helper
    window.setQuery = (text) => {
        userInput.value = text;
        handleSendMessage();
    };
});
