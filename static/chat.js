const chatMessages = document.getElementById("chat-messages");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const clearBtn = document.getElementById("clear-btn");

let conversationHistory = [];
let isStreaming = false;

function scrollToBottom() {
    chatMessages.scrollTo({ top: chatMessages.scrollHeight, behavior: "smooth" });
}

function autoResize(el) {
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 120) + "px";
}

function createMessageRow(role, content) {
    const row = document.createElement("div");
    row.className = `message-row ${role}`;

    const avatar = document.createElement("div");
    avatar.className = `msg-avatar ${role}`;
    avatar.textContent = role === "bot" ? "T" : "U";

    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    if (content) bubble.innerHTML = formatMarkdown(content);

    row.appendChild(avatar);
    row.appendChild(bubble);
    return row;
}

function formatMarkdown(text) {
    let html = text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/`([^`]+)`/g, "<code>$1</code>");
    html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

    const lines = html.split("\n");
    let result = [];
    let inList = false;
    let listType = null;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const bulletMatch = line.match(/^[\s]*[-•]\s+(.*)/);
        const numberedMatch = line.match(/^[\s]*\d+\.\s+(.*)/);

        if (bulletMatch) {
            if (!inList || listType !== "ul") {
                if (inList) result.push(listType === "ul" ? "</ul>" : "</ol>");
                result.push("<ul>");
                inList = true;
                listType = "ul";
            }
            result.push(`<li>${bulletMatch[1]}</li>`);
        } else if (numberedMatch) {
            if (!inList || listType !== "ol") {
                if (inList) result.push(listType === "ul" ? "</ul>" : "</ol>");
                result.push("<ol>");
                inList = true;
                listType = "ol";
            }
            result.push(`<li>${numberedMatch[1]}</li>`);
        } else {
            if (inList) {
                result.push(listType === "ul" ? "</ul>" : "</ol>");
                inList = false;
                listType = null;
            }
            if (line.trim() === "") {
                result.push("<br>");
            } else {
                result.push(`<p>${line}</p>`);
            }
        }
    }
    if (inList) result.push(listType === "ul" ? "</ul>" : "</ol>");
    return result.join("");
}

function showTyping() {
    const row = createMessageRow("bot", "");
    row.id = "typing-row";
    const bubble = row.querySelector(".msg-bubble");
    bubble.innerHTML = `<div class="typing-indicator"><span></span><span></span><span></span></div>`;
    chatMessages.appendChild(row);
    scrollToBottom();
}

function removeTyping() {
    const el = document.getElementById("typing-row");
    if (el) el.remove();
}

function hideWelcome() {
    const welcome = chatMessages.querySelector(".welcome-card");
    const quick = chatMessages.querySelector(".quick-actions");
    if (welcome) welcome.style.display = "none";
    if (quick) quick.style.display = "none";
}

async function sendMessage(text) {
    if (!text.trim() || isStreaming) return;
    isStreaming = true;
    sendBtn.disabled = true;
    hideWelcome();

    const userRow = createMessageRow("user", text);
    chatMessages.appendChild(userRow);
    conversationHistory.push({ role: "user", content: text });
    scrollToBottom();

    userInput.value = "";
    autoResize(userInput);

    showTyping();

    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages: conversationHistory }),
        });

        removeTyping();

        const botRow = createMessageRow("bot", "");
        chatMessages.appendChild(botRow);
        const bubble = botRow.querySelector(".msg-bubble");

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullContent = "";
        let buffer = "";

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop();

            for (const line of lines) {
                if (!line.startsWith("data: ")) continue;
                const data = line.slice(6).trim();
                if (data === "[DONE]") break;

                try {
                    const parsed = JSON.parse(data);
                    if (parsed.error) {
                        bubble.classList.add("error");
                        bubble.innerHTML = formatMarkdown(parsed.error);
                        scrollToBottom();
                        isStreaming = false;
                        sendBtn.disabled = false;
                        return;
                    }
                    if (parsed.content) {
                        fullContent += parsed.content;
                        bubble.innerHTML = formatMarkdown(fullContent);
                        scrollToBottom();
                    }
                } catch {}
            }
        }

        if (fullContent) {
            conversationHistory.push({ role: "assistant", content: fullContent });
        }
    } catch (err) {
        removeTyping();
        const errRow = createMessageRow("bot", "");
        chatMessages.appendChild(errRow);
        const bubble = errRow.querySelector(".msg-bubble");
        bubble.classList.add("error");
        bubble.textContent = "Something went wrong. Please try again.";
    }

    isStreaming = false;
    sendBtn.disabled = false;
    scrollToBottom();
}

sendBtn.addEventListener("click", () => sendMessage(userInput.value));

userInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendMessage(userInput.value);
    }
});

userInput.addEventListener("input", () => autoResize(userInput));

clearBtn.addEventListener("click", () => {
    conversationHistory = [];
    chatMessages.innerHTML = "";

    const welcomeCard = document.createElement("div");
    welcomeCard.className = "welcome-card";
    welcomeCard.innerHTML = `
        <div class="welcome-icon">👋</div>
        <h2>Welcome to TechShavy!</h2>
        <p>I'm your virtual assistant. Ask me about our services, technology expertise, certifications, or anything else about TechShavy LLC.</p>
    `;
    chatMessages.appendChild(welcomeCard);

    const quickActions = document.createElement("div");
    quickActions.className = "quick-actions";
    quickActions.innerHTML = `
        <button class="quick-btn" data-msg="What services does TechShavy offer?">Our Services</button>
        <button class="quick-btn" data-msg="What technologies does TechShavy specialize in?">Tech Expertise</button>
        <button class="quick-btn" data-msg="Tell me about TechShavy's certifications and compliance.">Certifications</button>
        <button class="quick-btn" data-msg="How can I contact TechShavy?">Contact Info</button>
    `;
    chatMessages.appendChild(quickActions);
    bindQuickButtons();
});

function bindQuickButtons() {
    document.querySelectorAll(".quick-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            const msg = btn.getAttribute("data-msg");
            userInput.value = msg;
            sendMessage(msg);
        });
    });
}

bindQuickButtons();
userInput.focus();
