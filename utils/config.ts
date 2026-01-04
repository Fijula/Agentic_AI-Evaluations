export const Config = {
    BASE_URL: "https://mock-ai-server.com", // Mock URL
    CONFIDENCE_THRESHOLD: 0.7,
    DB_CONNECTION: "postgres://fake-host:5432/ai_db",
    // Toggle this to see verbose logs during the interview
    VERBOSE_LOGS: true,
}

export const Logger = {
    info: (msg: string) => console.log(`[INFO] ${msg}`),
    error: (msg: string, err?: any) => console.error(`[ERROR] ${msg}`, err),
    warn: (msg: string) => console.warn(`[WARN] ${msg}`)
};