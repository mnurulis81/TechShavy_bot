# TechShavy Chatbot

A customer-facing AI chatbot for TechShavy LLC's website, powered by DeepSeek AI and FastAPI.

---

## Local Setup

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Configure API key** — edit `.env`:
   ```
   DEEPSEEK_API_KEY=sk-your-actual-key
   ```

3. **Run the server:**
   ```bash
   uvicorn main:app --reload --port 8000
   ```

4. **Open:** http://localhost:8000

---

## Deploy to Cloud

### Option A: Render (recommended, free tier)

1. Push this project to a GitHub repository
2. Go to [render.com](https://render.com) → New → **Web Service**
3. Connect your GitHub repo
4. Configure:
   - **Runtime:** Docker
   - **Environment Variable:** `DEEPSEEK_API_KEY` = your key
   - **Environment Variable:** `ALLOWED_ORIGINS` = `https://techshavy.com,https://www.techshavy.com`
5. Deploy — Render gives you a URL like `https://techshavy-chatbot.onrender.com`

### Option B: Railway

1. Install Railway CLI: `npm install -g @railway/cli`
2. Run:
   ```bash
   railway login
   railway init
   railway up
   ```
3. Set environment variables in the Railway dashboard:
   - `DEEPSEEK_API_KEY` = your key
   - `ALLOWED_ORIGINS` = `https://techshavy.com,https://www.techshavy.com`

### Option C: Any VPS with Docker

```bash
docker build -t techshavy-chatbot .
docker run -d -p 8000:8000 \
  -e DEEPSEEK_API_KEY=sk-your-key \
  -e ALLOWED_ORIGINS=https://techshavy.com,https://www.techshavy.com \
  techshavy-chatbot
```

Then set up a reverse proxy (Nginx/Caddy) with SSL pointing to port 8000.

---

## Integrate into WordPress (techshavy.com)

Once deployed, you get a chatbot URL (e.g. `https://chatbot.techshavy.com`).
Add the floating chat widget to your WordPress site using **one of these methods**:

### Method 1: WordPress Theme (functions.php)

1. In WordPress admin, go to **Appearance → Theme File Editor**
2. Open `functions.php` of your active theme
3. Add this at the bottom:

```php
function techshavy_chatbot_widget() {
    echo '<script>window.TECHSHAVY_CHATBOT_URL = "https://your-chatbot-server.com";</script>';
    echo '<script src="https://your-chatbot-server.com/static/widget.js" defer></script>';
}
add_action('wp_footer', 'techshavy_chatbot_widget');
```

4. Replace `https://your-chatbot-server.com` with your actual deployed chatbot URL
5. Save — the chat bubble appears on every page

### Method 2: WordPress Plugin (Insert Headers and Footers)

1. Install the **WPCode** plugin (or "Insert Headers and Footers")
2. Go to **Code Snippets → Add Snippet → Custom HTML**
3. Paste this in the **Footer** section:

```html
<script>window.TECHSHAVY_CHATBOT_URL = "https://your-chatbot-server.com";</script>
<script src="https://your-chatbot-server.com/static/widget.js" defer></script>
```

4. Replace the URL with your deployed chatbot URL
5. Save and activate

### Method 3: Elementor / Page Builder

If using Elementor or another page builder:

1. Add an **HTML widget** to your site footer template
2. Paste the same two `<script>` tags from Method 2
3. Save and publish

---

## Project Structure

```
TechShavy_bot/
├── main.py                  # FastAPI backend with CORS
├── Dockerfile               # Docker deployment
├── .dockerignore
├── Presentation/
│   └── brochure.txt         # Company info (knowledge base)
├── templates/
│   └── index.html           # Standalone chat UI
├── static/
│   ├── style.css            # Chat styles
│   ├── chat.js              # Chat frontend logic
│   └── widget.js            # Embeddable widget for WordPress
├── requirements.txt
├── .env                     # API key (not committed)
├── .env.example
└── README.md
```

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DEEPSEEK_API_KEY` | Your DeepSeek API key | `your-deepseek-api-key-here` |
| `ALLOWED_ORIGINS` | Comma-separated allowed origins for CORS | `https://techshavy.com,https://www.techshavy.com` |
