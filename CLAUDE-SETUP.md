# Claude studio setup

The design studio uses the Anthropic Messages API on the server, including reference image input and structured brief updates.

1. Open C:\UIT\.env locally and set ANTHROPIC_API_KEY to your own Claude API key. Never paste it into chat, HTML or browser JavaScript.
2. ANTHROPIC_MODEL defaults to claude-sonnet-5-5. Set a model available to your account if needed.
3. Restart node C:\UIT\server.cjs. The server loads .env automatically.
4. Open http://localhost:3001/customise.html and send a furniture request with optional JPG/PNG/WebP images.

Without a key, guided brief collection remains available and the page reports that live conversation is being set up. No paid API calls have been made during implementation. Requests include the recent design conversation, current requirements and attached reference images. Contact form fields are excluded from model requests.

The server keeps credentials private, limits input size and request frequency, and returns only model replies and requirement fields. Real quotes, stock, manufacturing feasibility and delivery timelines require store confirmation. The store submission workflow remains local private storage as documented in CUSTOM-STUDIO.md.

Official docs
https://platform.claude.com/docs/en/api/messages
https://platform.claude.com/docs/en/build-with-claude/vision
