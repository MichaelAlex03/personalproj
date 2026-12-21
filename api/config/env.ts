// config/env.ts
const required = (name: string): string => {
    const value = process.env[name]?.trim();
    if (!value) throw new Error(`Missing required env var: ${name}`);
    return value;
};

export const env = {
    ACCESS_TOKEN_SECRET: required('ACCESS_TOKEN_SECRET'),
    REFRESH_TOKEN_SECRET: required('REFRESH_TOKEN_SECRET'),
    // add the Supabase keys, etc.
};
