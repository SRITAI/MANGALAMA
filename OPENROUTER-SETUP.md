# OpenRouter integration

1. Open C:\UIT\.env in your editor. Set these server-only values.

```env
STUDIO_PROVIDER=openrouter
OPENROUTER_API_KEY=your_openrouter_key_here
OPENROUTER_MODEL=anthropic/claude-sonnet-4.5
```

2. Restart the Manglam Node server after saving the file. The server automatically loads .env. Do not put the key in browser code or share it in chat.
3. Open http://localhost:3001/customise.html and start a new brief. Test one text message, then add a furniture reference image.

OpenRouter routes the selected model using its chat completions API. The selected model must support images and tool calls. Claude Sonnet 4.5 is configured as a starting choice and can be changed in OPENROUTER_MODEL. Credit and model access depend on your OpenRouter account.

The server sends the conversation, reference images and brief requirements to OpenRouter and the selected model provider. The key remains on the server. Configured status only confirms a key is present, not that it is valid or funded. No live model call has been made during implementation.

Requests use https://openrouter.ai/api/v1/chat/completions and server-side Bearer authentication. The studio includes bounded input, image validation and request limits.

Official documentation
https://openrouter.ai/docs/api/api-reference/chat/create-a-chat-completion
https://openrouter.ai/anthropic/claude-sonnet-4.5
