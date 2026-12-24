export interface RateLimitConfig {
    event: string;
    identifier: string;
    window_size: number;
    threshold: number;
}