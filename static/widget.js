(function () {
    const CHATBOT_URL = window.TECHSHAVY_CHATBOT_URL || "https://your-chatbot-server.com";

    const style = document.createElement("style");
    style.textContent = `
        #ts-chat-toggle {
            position: fixed;
            bottom: 24px;
            right: 24px;
            z-index: 99999;
            width: 60px;
            height: 60px;
            border-radius: 50%;
            border: none;
            background: linear-gradient(135deg, #0066FF, #004ACC);
            color: #fff;
            font-size: 26px;
            cursor: pointer;
            box-shadow: 0 4px 20px rgba(0, 102, 255, 0.45);
            transition: transform 0.2s ease, box-shadow 0.2s ease;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        #ts-chat-toggle:hover {
            transform: scale(1.1);
            box-shadow: 0 6px 28px rgba(0, 102, 255, 0.55);
        }
        #ts-chat-toggle .ts-close { display: none; }
        #ts-chat-toggle.open .ts-open { display: none; }
        #ts-chat-toggle.open .ts-close { display: inline; }

        #ts-chat-frame {
            position: fixed;
            bottom: 96px;
            right: 24px;
            z-index: 99998;
            width: 400px;
            height: 580px;
            border: none;
            border-radius: 16px;
            box-shadow: 0 8px 40px rgba(0, 0, 0, 0.2);
            display: none;
            background: #fff;
        }
        #ts-chat-frame.open {
            display: block;
            animation: tsSlideUp 0.3s ease;
        }

        @keyframes tsSlideUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
        }

        @media (max-width: 480px) {
            #ts-chat-frame {
                width: calc(100vw - 16px);
                height: calc(100vh - 120px);
                right: 8px;
                bottom: 88px;
                border-radius: 12px;
            }
        }
    `;
    document.head.appendChild(style);

    const btn = document.createElement("button");
    btn.id = "ts-chat-toggle";
    btn.setAttribute("aria-label", "Open TechShavy Chat");
    btn.innerHTML = '<span class="ts-open">💬</span><span class="ts-close">✕</span>';
    document.body.appendChild(btn);

    const iframe = document.createElement("iframe");
    iframe.id = "ts-chat-frame";
    iframe.src = CHATBOT_URL;
    iframe.title = "TechShavy Chatbot";
    iframe.allow = "clipboard-write";
    document.body.appendChild(iframe);

    btn.addEventListener("click", function () {
        const isOpen = btn.classList.toggle("open");
        iframe.classList.toggle("open", isOpen);
        btn.setAttribute("aria-label", isOpen ? "Close TechShavy Chat" : "Open TechShavy Chat");
    });
})();
