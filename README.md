# Clent AI
A local AI chat. No install or build for the site itself, no API keys.

## Walkthrough
1. Install Ollama from https://ollama.com/download, then run `ollama pull llama3.2`.
2. In GitHub Desktop, create a repository called `clent-ai`, copy these files into it, commit and publish.
3. In Vercel, import the repository and deploy (no build settings needed).
4. Allow your site to talk to Ollama, using your real Vercel address:
   - Windows: `setx OLLAMA_ORIGINS "https://YOUR-SITE.vercel.app"`
   - Mac: `launchctl setenv OLLAMA_ORIGINS "https://YOUR-SITE.vercel.app"`
5. Quit Ollama, reopen it, then open your site in Chrome or Edge. Allow local network access if asked.

## Customise
Edit `config.json`: name, tagline, accent colour, model and personality.

## Good to know
- Each visitor needs Ollama on their own computer.
- Chats and memory stay in your browser and are not encrypted.
- "Learning" reuses memory, notes and liked answers; the model is not retrained.
