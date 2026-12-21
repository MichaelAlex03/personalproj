import { allowedOrigins } from "../config/allowedOrigins.js";
import type { CorsOptions } from "cors";

export const corsOptions: CorsOptions = {
    origin: (origin: string | undefined, callback) => {
        if (!origin || allowedOrigins.indexOf(origin) !== -1){
            callback(null, true); //sets Access-Control-Allow-Origin CORS header to true
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    optionsSuccessStatus: 200,
    credentials: true
}
