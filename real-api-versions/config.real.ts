export const Config = {
    BASE_URL: process.env.API_BASE_URL || "https://api.leadset.ai", // REAL URL - Update in interview
    CONFIDENCE_THRESHOLD: 0.7,
    DB_CONNECTION: process.env.DB_URL || "postgres://prod-db:5432/ai_db"
};

export const Logger = {
    info: (msg: string) => console.log(`[INFO] ${msg}`),
    error: (msg: string, err?: any) => console.error(`[ERROR] ${msg}`, err),
    warn: (msg: string) => console.warn(`[WARN] ${msg}`)
};

