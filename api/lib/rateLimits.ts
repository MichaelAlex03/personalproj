import { supabaseAdmin } from "../config/dbConn.js";
import { type RateLimitConfig } from "../schemas/rateLimits.schema.js";

interface RateLimitResult {
    allowed: boolean;
    remainingMinutes: number
}

export const isRequestAllowed = async (config: RateLimitConfig): Promise<RateLimitResult> => {
    const { data: rateLimits, error: rateLimitsError } = await supabaseAdmin.rpc('check_rate_limit', {
        p_event_type: config.event,
        p_window_size_ms: config.window_size,
        p_identifier: config.identifier,
        p_threshold: 10
    })

    if (!rateLimits || rateLimitsError || !rateLimits[0]) {
        return {
            allowed: false,
            remainingMinutes: 0
        }
    }

    const remainingMinutes = Math.ceil((new Date(rateLimits[0].windowend).getTime() - Date.now()) / (1000 * 60))
    if (!rateLimits[0].allowed) {
        return {
            allowed: false,
            remainingMinutes: remainingMinutes
        }
    }

    return {
        allowed: true,
        remainingMinutes: 0
    }
}