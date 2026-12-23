import type { Request, Response } from "express";
import { supabaseAdmin } from "../../config/dbConn.js";
import { signInWithEmailForm, signInForm, verifySignInWithEmailForm, resetEmailSchema, resetPasswordForm } from "../../schemas/auth/login.schema.js";
import bcrypt from 'bcrypt'
import jsonwebtoken from 'jsonwebtoken';
import { sendVerifyEmail } from "../../config/resend.js";
import { randomInt } from "node:crypto";

const RATE_LIMIT_WINDOW = 300000; // 5min in ms

export const loginController = async (req: Request, res: Response) => {

    const { body, ip } = req;

    const { data: ipRateLimits, error: ipRateLimitError } = await supabaseAdmin.rpc('check_rate_limit', {
        p_event_type: 'verify.resend',
        p_window_size_ms: RATE_LIMIT_WINDOW,
        p_identifier: ip ?? 'unknown',
        p_threshold: 10
    });

    if (!ipRateLimits || ipRateLimitError || !ipRateLimits[0]) {
        return res.status(500).json({ "message": "Unable to fetch rate limits" })
    }

    const remainingMinutes = Math.ceil((new Date(ipRateLimits[0].windowend).getTime() - Date.now()) / (1000 * 60))
    if (!ipRateLimits[0].allowed) {
        return res.status(409).json({ "message": `Too many attempts try again in ${remainingMinutes}` })
    }

    const validatedData = signInForm.safeParse(body);
    if (!validatedData.success) {
        return res.status(400).json({ "message": "Invalid data" });
    }
    const { email, password } = validatedData.data;

    const { data: emailRateLimits, error: emailRateLimitsError } = await supabaseAdmin.rpc('check_rate_limit', {
        p_event_type: 'verify.resend',
        p_window_size_ms: RATE_LIMIT_WINDOW,
        p_identifier: email,
        p_threshold: 10
    })

    if (!emailRateLimits || emailRateLimitsError || !emailRateLimits[0]) {
        return res.status(500).json({ "message": "Unable to fetch rate limits" })
    }

    const emailRemainingMinutes = Math.ceil((new Date(emailRateLimits[0].windowend).getTime() - Date.now()) / (1000 * 60))
    if (!emailRateLimits[0].allowed) {
        return res.status(409).json({ "message": `Too many attempts try again in ${emailRemainingMinutes}` })
    }

    const { data: userPass, error: userLookupError } = await supabaseAdmin
        .from('users')
        .select('id, user_password')
        .eq('user_email', email)
        .single();

    if (userLookupError) {
        return res.status(500).json({ "message": "Database error! Unable to fetch user details" });
    }

    if (!userPass) {
        return res.status(401).json({ "message": "Unable to fetch user details" });
    }

    const isPassCorrect: boolean = await bcrypt.compare(password, userPass.user_password);

    if (!isPassCorrect) {
        return res.status(401).json({ "message": "Unable to fetch user details" });
    }


    // We can asssume token is not empty because in server.ts we import { env } which checks if the token is present
    const accessToken = jsonwebtoken.sign(
        { 'id': userPass.id },
        process.env.ACCESS_TOKEN_SECRET!,
        { expiresIn: '5m' }
    )

    const refreshToken = jsonwebtoken.sign(
        { 'id': userPass.id },
        process.env.REFRESH_TOKEN_SECRET!,
        { expiresIn: '6m' }
    )

    res.cookie('jwt', refreshToken, { httpOnly: true, sameSite: 'lax', secure: false, maxAge: 24 * 60 * 60 * 1000 });

    return res.status(200).json({ "message": "Succesful sign in with email", "accessToken": accessToken });

}


export const loginWithEmailController = async (req: Request, res: Response) => {

    const { body, ip } = req;

    const { data: ipRateLimits, error: ipRateLimitError } = await supabaseAdmin.rpc('check_rate_limit', {
        p_event_type: 'verify.resend',
        p_window_size_ms: RATE_LIMIT_WINDOW,
        p_identifier: ip ?? 'unknown',
        p_threshold: 10
    })

    if (!ipRateLimits || ipRateLimitError || !ipRateLimits[0]) {
        return res.status(500).json({ "message": "Unable to fetch rate limits" })
    }

    const remainingMinutes = Math.ceil((new Date(ipRateLimits[0].windowend).getTime() - Date.now()) / (1000 * 60))
    if (!ipRateLimits[0].allowed) {
        return res.status(409).json({ "message": `Too many attempts try again in ${remainingMinutes}` })
    }

    const validatedData = signInWithEmailForm.safeParse(body);
    if (!validatedData.success) {
        return res.status(400).json({ "message": "Invalid data" });
    }
    const { email } = validatedData.data;

    const { data: emailRateLimits, error: emailRateLimitsError } = await supabaseAdmin.rpc('check_rate_limit', {
        p_event_type: 'verify.resend',
        p_window_size_ms: RATE_LIMIT_WINDOW,
        p_identifier: email,
        p_threshold: 10
    })

    if (!emailRateLimits || emailRateLimitsError || !emailRateLimits[0]) {
        return res.status(500).json({ "message": "Unable to fetch rate limits" })
    }

    const emailRemainingMinutes = Math.ceil((new Date(emailRateLimits[0].windowend).getTime() - Date.now()) / (1000 * 60))
    if (!emailRateLimits[0].allowed) {
        return res.status(409).json({ "message": `Too many attempts try again in ${emailRemainingMinutes}` })
    }

    const signInCode: number = randomInt(100000, 1000000);
    const { error: setUserSignInCodeError } = await supabaseAdmin
        .from('users')
        .update({
            sign_in_code: signInCode,
            sign_in_code_expiration: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        })
        .eq('user_email', email)

    if (setUserSignInCodeError) {
        return res.status(500).json({ "message": "Unable to set sign in code" })
    }

    try {
        await sendVerifyEmail(email, signInCode);
    } catch (error) {
        return res.status(500).json({ "message": "Email unable to be sent. Click resend email in code entry screen" });
    }

    return res.status(200).json({ "message": "Sign in code set" })

}


export const verifyEmailSignIn = async (req: Request, res: Response) => {

    const { body, ip } = req;

    const { data: ipRateLimits, error: ipRateLimitError } = await supabaseAdmin.rpc('check_rate_limit', {
        p_event_type: 'verify.resend',
        p_window_size_ms: RATE_LIMIT_WINDOW,
        p_identifier: ip ?? 'unknown',
        p_threshold: 10
    })

    if (!ipRateLimits || ipRateLimitError || !ipRateLimits[0]) {
        return res.status(500).json({ "message": "Unable to fetch rate limits" })
    }

    const remainingMinutes = Math.ceil((new Date(ipRateLimits[0].windowend).getTime() - Date.now()) / (1000 * 60))
    if (!ipRateLimits[0].allowed) {
        return res.status(409).json({ "message": `Too many attempts try again in ${remainingMinutes}` })
    }

    const validatedData = verifySignInWithEmailForm.safeParse(body);
    if (!validatedData.success) {
        return res.status(400).json({ "message": "Invalid data" });
    }
    const { email, code } = validatedData.data;

    const { data: emailRateLimits, error: emailRateLimitsError } = await supabaseAdmin.rpc('check_rate_limit', {
        p_event_type: 'verify.resend',
        p_window_size_ms: RATE_LIMIT_WINDOW,
        p_identifier: email,
        p_threshold: 10
    })

    if (!emailRateLimits || emailRateLimitsError || !emailRateLimits[0]) {
        return res.status(500).json({ "message": "Unable to fetch rate limits" })
    }

    const emailRemainingMinutes = Math.ceil((new Date(emailRateLimits[0].windowend).getTime() - Date.now()) / (1000 * 60))
    if (!emailRateLimits[0].allowed) {
        return res.status(409).json({ "message": `Too many attempts try again in ${emailRemainingMinutes}` })
    }

    const { data: user, error: userSignInCodeError } = await supabaseAdmin
        .from('users')
        .select('sign_in_code, id, sign_in_code_expiration')
        .eq('user_email', email)
        .single()

    if (userSignInCodeError) {
        return res.status(500).json({ "message": "Database error: Unable to fetch user sign in code" });
    }

    if (new Date(user.sign_in_code_expiration).getTime() >= Date.now()) {
        return res.status(401).json({ "message": "Sign in code expired" })
    }

    if (user.sign_in_code !== code) {
        return res.status(401).json({ "message": "Sign in code incorrect" })
    }

    const { error: invalidateSignInCodeErr } = await supabaseAdmin
        .from('users')
        .update({
            sign_in_code: null
        })

    if (invalidateSignInCodeErr) {
        return res.status(500).json({ "message": "Database error! URGENTTT!!! Unable to set sign in code to null" })
    }

    // We can asssume token is not empty because in server.ts we import { env } which checks if the token is present
    const accessToken = jsonwebtoken.sign(
        { 'id': user.id },
        process.env.ACCESS_TOKEN_SECRET!,
        { expiresIn: '5m' }
    )

    const refreshToken = jsonwebtoken.sign(
        { 'id': user.id },
        process.env.REFRESH_TOKEN_SECRET!,
        { expiresIn: '6m' }
    )

    res.cookie('jwt', refreshToken, { httpOnly: true, sameSite: 'lax', secure: false, maxAge: 24 * 60 * 60 * 1000 });

    return res.status(200).json({ "message": "Succesful sign in with email", "accessToken": accessToken });
}


export const resetPassword = async (req: Request, res: Response) => {
    const { body, ip } = req;

    const { data: ipRateLimits, error: ipRateLimitError } = await supabaseAdmin.rpc('check_rate_limit', {
        p_event_type: 'verify.resend',
        p_window_size_ms: RATE_LIMIT_WINDOW,
        p_identifier: ip ?? 'unknown',
        p_threshold: 10
    })

    if (!ipRateLimits || ipRateLimitError || !ipRateLimits[0]) {
        return res.status(500).json({ "message": "Unable to fetch rate limits" })
    }

    const remainingMinutes = Math.ceil((new Date(ipRateLimits[0].windowend).getTime() - Date.now()) / (1000 * 60))
    if (!ipRateLimits[0].allowed) {
        return res.status(409).json({ "message": `Too many attempts try again in ${remainingMinutes}` })
    }

    const validatedData = resetEmailSchema.safeParse(body);
    if (!validatedData.success) {
        return res.status(400).json({ "message": "Invalid email" });
    }
    const { email } = validatedData.data;

    const { data: emailRateLimits, error: emailRateLimitsError } = await supabaseAdmin.rpc('check_rate_limit', {
        p_event_type: 'verify.resend',
        p_window_size_ms: RATE_LIMIT_WINDOW,
        p_identifier: email,
        p_threshold: 10
    })

    if (!emailRateLimits || emailRateLimitsError || !emailRateLimits[0]) {
        return res.status(500).json({ "message": "Unable to fetch rate limits" })
    }

    const emailRemainingMinutes = Math.ceil((new Date(emailRateLimits[0].windowend).getTime() - Date.now()) / (1000 * 60))
    if (!emailRateLimits[0].allowed) {
        return res.status(409).json({ "message": `Too many attempts try again in ${emailRemainingMinutes}` })
    }


    const { data: existingUser, error: existingUserError } = await supabaseAdmin
        .from('users')
        .select('id, authenticated')
        .eq('user_email', email)
        .single()

    if (existingUserError) {
        return res.status(500).json({ "message": "Database error: Please try again" });
    }

    if (!existingUser) {
        return res.status(400).json({ "message": "Invalid email" });
    }

    if (!existingUser.authenticated) {
        return res.status(400).json({ "message": "User not authenticated. Authenticate account first" });
    }

    const resetCode: number = randomInt(100000, 1000000);
    const { error: setResetCodeErr } = await supabaseAdmin
        .from('users')
        .update({
            reset_password_code: resetCode,
            reset_code_expiration: new Date(Date.now() + 15 * 60 * 1000).toISOString()
        })
        .eq('user_email', email)

    if (setResetCodeErr) {
        return res.status(500).json({ "message": "Database error: Please try again" });
    }

    try {
        await sendVerifyEmail(email, resetCode);
    } catch (error) {
        return res.status(500).json({ "message": "Email unable to be sent. Click resend email in code entry screen" });
    }

    return res.status(200).json({ "message": "Reset email sent" })
}

export const verifyReset = async (req: Request, res: Response) => {
    const { body, ip } = req;

    const { data: ipRateLimits, error: ipRateLimitError } = await supabaseAdmin.rpc('check_rate_limit', {
        p_event_type: 'verify.resend',
        p_window_size_ms: RATE_LIMIT_WINDOW,
        p_identifier: ip ?? 'unknown',
        p_threshold: 10
    })

    if (!ipRateLimits || ipRateLimitError || !ipRateLimits[0]) {
        return res.status(500).json({ "message": "Unable to fetch rate limits" })
    }

    const remainingMinutes = Math.ceil((new Date(ipRateLimits[0].windowend).getTime() - Date.now()) / (1000 * 60))
    if (!ipRateLimits[0].allowed) {
        return res.status(409).json({ "message": `Too many attempts try again in ${remainingMinutes}` })
    }

    const validatedData = resetPasswordForm.safeParse(body);
    if (!validatedData.success) {
        return res.status(400).json({ "message": "Invalid email" });
    }
    const { email, code, password } = validatedData.data;

    const { data: emailRateLimits, error: emailRateLimitsError } = await supabaseAdmin.rpc('check_rate_limit', {
        p_event_type: 'verify.resend',
        p_window_size_ms: RATE_LIMIT_WINDOW,
        p_identifier: email,
        p_threshold: 10
    })

    if (!emailRateLimits || emailRateLimitsError || !emailRateLimits[0]) {
        return res.status(500).json({ "message": "Unable to fetch rate limits" })
    }

    const emailRemainingMinutes = Math.ceil((new Date(emailRateLimits[0].windowend).getTime() - Date.now()) / (1000 * 60))
    if (!emailRateLimits[0].allowed) {
        return res.status(409).json({ "message": `Too many attempts try again in ${emailRemainingMinutes}` })
    }

    const { data: existingUser, error: existingUserError } = await supabaseAdmin
        .from('users')
        .select('id, reset_password_code, reset_code_expiration')
        .eq('user_email', email)
        .single()

    if (existingUserError) {
        return res.status(500).json({ "message": "Database error: Please try again" });
    }

    if (!existingUser) {
        return res.status(400).json({ "message": "Invalid email" });
    }

    if (existingUser.reset_password_code !== code) {
        return res.status(401).json({ "message": "Code incorrect" });
    }

    const hashedPassword = await bcrypt.hash(password, 10)
    const { error: updateUserPasswordErr } = await supabaseAdmin
        .from('users')
        .update({
            user_password: hashedPassword,
            reset_password_code: null
        })
        .eq('user_email', email)

    if (updateUserPasswordErr) {
        return res.status(500).json({ "message": "Database error: Please try again" });
    }

    return res.status(200).json({ "message": "Password updated successfully" })
}