const CODES = { red: 31, green: 32, yellow: 33 }

export const paint = (color, text) => (process.stdout.isTTY && !process.env.NO_COLOR ? `\x1b[${CODES[color]}m${text}\x1b[0m` : text)
