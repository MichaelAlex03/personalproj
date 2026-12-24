import type { Request, Response } from "express";
import { registerForm, resendEmailForm, verifyEmailForm } from "../../schemas/auth/register.schema.js";
import { supabaseAdmin } from "../../config/dbConn.js";
import { randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { sendVerifyEmail } from "../../config/resend.js";
import { isRequestAllowed } from "../../lib/rateLimits.js";
import type { RateLimitConfig } from "../../schemas/rateLimits.schema.js";

const RATE_LIMIT_WINDOW = 300000

export const registerUser = async (req: Request, res: Response) => {

    const { body, ip } = req;

    const ipConfig: RateLimitConfig = {
        event: 'verify.login',
        identifier: ip ?? 'unknown',
        window_size: RATE_LIMIT_WINDOW,
        threshold: 10

    }
    const ipRateLimit = await isRequestAllowed(ipConfig)
    if (!ipRateLimit.allowed) {
        return res.status(409).json({ "message": `Too many attempts try again in ${ipRateLimit.remainingMinutes}` })
    }


    const validatedBody = registerForm.safeParse(body);
    if (!validatedBody.success) {
        return res.status(400).json({ "message": "Invalid register data" });
    }

    const { email, password, firstName, lastName } = validatedBody.data;


    const { data, error } = await supabaseAdmin
        .from('users')
        .select('user_email')
        .eq('user_email', email)
        .maybeSingle()

    if (error) {
        return res.status(500).json({ "message": "Database error: Unable to register user" })
    }

    // Duplicate but dont want to let potential attacker know that the email is registered
    if (data?.user_email) {
        return res.status(400).json({ "message": "Unable to register user" })
    }

    const emailCode: number = randomInt(100000, 1000000);
    const hashedPass: string = await bcrypt.hash(password, 10);

    const newUser = {
        first_name: firstName,
        last_name: lastName,
        user_email: email,
        user_password: hashedPass,
        email_code: emailCode,
        email_expiration: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        authenticated: false
    }

    const { error: insertUserError } = await supabaseAdmin
        .from('users')
        .insert(newUser)


    if (insertUserError) {
        return res.status(500).json({ "message": "Database error! Unable to insert new user" });
    }

    try {
        await sendVerifyEmail(email, emailCode);
    } catch (error) {
        return res.status(201).json({ "message": "Email unable to be sent. Click resend email in code entry screen" });
    }

    return res.status(201).json({ "message": "Registration successful" });
}

// Resend email 

export const resendEmail = async (req: Request, res: Response) => {
    const { body, ip } = req;

    const validatedData = resendEmailForm.safeParse(body);
    if (!validatedData.success) {
        return res.status(400).json({ "message": "Invalid data" });
    }
    const { email } = validatedData.data;

    const ipConfig: RateLimitConfig = {
        event: 'verify.login',
        identifier: ip ?? 'unknown',
        window_size: RATE_LIMIT_WINDOW,
        threshold: 10

    }
    const ipRateLimit = await isRequestAllowed(ipConfig)
    if (!ipRateLimit.allowed) {
        return res.status(409).json({ "message": `Too many attempts try again in ${ipRateLimit.remainingMinutes}` })
    }

    const emailConfig: RateLimitConfig = {
        event: 'verify.login',
        identifier: ip ?? 'unknown',
        window_size: RATE_LIMIT_WINDOW,
        threshold: 10

    }
    const emailRateLimit = await isRequestAllowed(emailConfig)
    if (!emailRateLimit.allowed) {
        return res.status(409).json({ "message": `Too many attempts try again in ${emailRateLimit.remainingMinutes}` })
    }

    const { data: userAuthentication, error: userAuthenticationFetchError } = await supabaseAdmin
        .from('users')
        .select('authenticated')
        .eq('user_email', email)
        .single()

    if (userAuthenticationFetchError || !userAuthentication) {
        return res.status(500).json({ "message": "Database error. Unable to fetch authentication status" });
    }

    if (userAuthentication.authenticated) {
        return res.status(200).json({ "message": "User already authenticated" })
    }


    const emailCode: number = randomInt(100000, 1000000);
    const { error: updateError } = await supabaseAdmin
        .from('users')
        .update({
            email_code: emailCode,
            email_expiration: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        })
        .eq('user_email', email)

    if (updateError) {
        return res.status(500).json({ "message": "Database error. Unable to update code" });
    }

    try {
        await sendVerifyEmail(email, emailCode);
    } catch (error) {
        return res.status(500).json({ "message": "Email unable to be sent. Click resend email in code entry screen" });
    }

    return res.status(200).json({ "message": "Email sent" })
}


export const verifyEmail = async (req: Request, res: Response) => {
    const { body, ip } = req;

    const validatedData = verifyEmailForm.safeParse(body);
    if (!validatedData.success) {
        return res.status(400).json({ "message": "Invalid data" });
    }
    const { email, code } = validatedData.data;


    const ipConfig: RateLimitConfig = {
        event: 'verify.login',
        identifier: ip ?? 'unknown',
        window_size: RATE_LIMIT_WINDOW,
        threshold: 10

    }
    const ipRateLimit = await isRequestAllowed(ipConfig)
    if (!ipRateLimit.allowed) {
        return res.status(409).json({ "message": `Too many attempts try again in ${ipRateLimit.remainingMinutes}` })
    }

    const emailConfig: RateLimitConfig = {
        event: 'verify.login',
        identifier: ip ?? 'unknown',
        window_size: RATE_LIMIT_WINDOW,
        threshold: 10

    }
    const emailRateLimit = await isRequestAllowed(emailConfig)
    if (!emailRateLimit.allowed) {
        return res.status(409).json({ "message": `Too many attempts try again in ${emailRateLimit.remainingMinutes}` })
    }

    const { data: emailCode, error: codeLookUpError } = await supabaseAdmin
        .from('users')
        .select('email_code, email_expiration')
        .eq('user_email', email)
        .single()

    if (!emailCode || codeLookUpError || !emailCode.email_code) {
        return res.status(500).json({ "message": "Unable to lookup code given email" });
    }

    if (emailCode.email_code !== code) {
        return res.status(400).json({ "message": "Incorrect code" });
    }

    if (emailCode.email_expiration !== null) {
        const d = new Date(emailCode.email_expiration)
        if (d.getTime() < Date.now()) {
            return res.status(401).json({ "message": "Email in expired request new code" })
        }
    }


    const { error: validateUserError } = await supabaseAdmin
        .from('users')
        .update({
            authenticated: true,
            email_code: null,
            email_expiration: null
        })
        .eq('user_email', email)

    if (validateUserError) {
        return res.status(500).json({ "message": "Unable to authenticate user" });
    }

    return res.status(200).json({ "message": "Email verified" });
}
