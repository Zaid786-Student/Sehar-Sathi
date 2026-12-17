# SehatSaathi v58 | Groq demo

## Render
1. Put the contents of this directory at the root of a private GitHub repository. Keep render.yaml, package.json and server.js together. Do not upload .env or any personal data.
2. In Render select New → Blueprint, connect the repository, review the free web service and enter GROQ_API_KEY when prompted. Use a fresh key from https://console.groq.com/keys. Apply the Blueprint to publish. No other AI credentials are used.
3. Alternatively use New → Web Service with Node 24, build command npm run verify, start command npm start, health path /healthz and the same secret. Use the default onrender.com hostname. Render supplies PORT and RENDER_EXTERNAL_HOSTNAME. Custom domains require updating the host and origin checks in server.js.
4. Check /healthz for ok, then use fictional data to try Eye checkup → KGMU, Directions, the assistant, medicine price search and Try sample. Allow location only when needed. Confirm source links and transcription manually. Health checks do not confirm Groq account access.

## Local
Use Node 24 and run Start.cmd on Windows. Open http://127.0.0.1:4419/. Optional local AI setup uses a private .env file beside server.js with one line GROQ_API_KEY=your_key_here. On other systems run node --env-file-if-exists=.env server.js and open port 4418. Restart after changing secrets.
The compiled public/guide.js is included. No runtime packages are required. After editing JSX run npm install --include=dev then npm run build and commit the regenerated guide.js.

## Checks and limits
npm run verify runs offline navigation checks and a mocked Groq transport test. No live key was available for v58. Models are openai/gpt-oss-120b and openai/gpt-oss-20b for text, gpt-oss-120b for assistant web search and qwen/qwen3.8-27b for vision. Confirm availability on the target account. Web results are filtered against URLs returned in tool evidence. The assistant can return no sources. AI summaries can be wrong.
Groq is the only remote AI API. The medicine scanner can also use in-browser Tesseract OCR. External map, geocoding, routing and pharmacy links remain. Indoor routes are demonstrations. Directory snapshots cannot guarantee current approval.
This is a hackathon demo. Use fictional data only. AI text, translations and uploaded scans may go to Groq. Maps can disclose coordinates. Browser storage retains profile data. Clear site data after demos. The server applies per-process request limits and origin checks. These do not authenticate users or cap spending. Set provider usage limits and add access control before wide distribution. Do not use for clinical decisions.
