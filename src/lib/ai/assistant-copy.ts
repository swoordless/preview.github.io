/**
 * Client-safe copy for Foldren Assist.
 *
 * Kept separate from the prompt builder so the browser bundle never pulls in
 * server-side catalog or policy modules.
 */

export const ASSISTANT_NAME = "Foldren Assist";

export const ASSISTANT_GREETING =
  "Hi — I'm Foldren Assist. Ask me about a design, device fit, shipping or returns.";

export const ASSISTANT_SUGGESTIONS = [
  "Which case fits an iPhone 16 Pro?",
  "How long does delivery take?",
  "What is your return policy?",
  "Something minimal under $40",
] as const;
