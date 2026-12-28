/** " fresh 20 " -> "FRESH20": small letters and spaces are fine. */
export const cleanCode = (typed: string) => typed.replace(/\s+/g, '').toUpperCase();

/** What a code of ours can look like. Anything else is unknown without asking the backend. */
export const isCode = (code: string) => /^[A-Z0-9]{4,15}$/.test(code);
