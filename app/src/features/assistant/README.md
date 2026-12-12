# features/assistant/
Élias, the 3D health-companion mascot (bottom-right corner, opens a chat).
Copied as-is from the team's `elias-mascotte` package. Do not restyle `eliasScene.ts` or `assistant.css`.
Answers: local non-diagnostic answers, or `VITE_ASSISTANT_ENDPOINT` (server-side LLM). Emergency wording is caught client-side.
Preview: `design/assets/elias-preview.jpg`.
Local change: the chat closes and resets on close, Escape, or route change (`closeAndReset` in `AssistantWidget.tsx`).
