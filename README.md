# RSU Library Assistant

An English and Thai guide to Rangsit University Library. Students can browse resources, switch languages or ask a follow-up question without leaving the library site.

[Open the demo](https://chatbot-omega-ecru-39.vercel.app/) · [Ask the assistant](https://chatbot-omega-ecru-39.vercel.app/chatbot.html) · [About the developer](https://heinhtetsoe.cc/)

[![RSU Library homepage with English and Thai controls, a search field, library hours and a chat shortcut](docs/library.webp)](https://chatbot-omega-ecru-39.vercel.app/)

## Try a conversation

Open **Ask AI** and type “How can I access databases from home?” Follow up with “Who can I contact for help?” Switch to Thai and try “ห้องสมุดเปิดกี่โมง” to start a new conversation.

The assistant answers from a library guide written into the [system instructions](api/_lib/systemInstruction.js). Hours, links and room counts are examples. Verify current details with the library. The demo cannot reserve a room or look up a live borrowing record.

## How it works

| Decision | Implementation |
| --- | --- |
| Keep the site usable without a model call | Plain HTML, CSS and JavaScript serve resources, services and news. [Language preferences](js/i18n.js) persist across pages. |
| Keep questions in context | The [chat client](js/chatbot.js) keeps recent messages in memory. Clearing the chat or changing language starts over. |
| Bound each request | The [chat endpoint](api/chat.js) validates the message, limits it to 2,000 characters and sends up to 20 previous messages to Gemini. |
| Keep model access on the server | The browser posts to `/api/chat`. [Express](backend/server.js) handles it locally and Vercel functions handle the deployed version. Both read `GEMINI_API_KEY` on the server. |

## Run locally

Use Node.js 24 and npm. The root package contains the Vercel handlers. The development server has its own dependencies in `backend/`.

```sh
git clone https://github.com/callmeHeinHtet/rsu-library-assistant.git
cd rsu-library-assistant
npm ci
npm run install:all
```

Copy [backend/.env.example](backend/.env.example) to `backend/.env`, set `GEMINI_API_KEY` to your own key and run `npm start`. Open [localhost:8765](http://localhost:8765). The local server checks for a key at startup. Keep it out of browser code and version control.

## Test without a key

After `npm ci`, run `npm test`. The [API tests](test/chat.test.js) use Node’s built-in test runner and a local stand-in for the model response. They check rejected requests, the history window and reply extraction. They make no calls to Gemini.

To check the UI manually, switch between English and Thai, reload to verify the language preference, and use **Clear** to start a new conversation.
