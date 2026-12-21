import type { Request, Response } from "express";
import { supabaseAdmin } from "../../config/dbConn.js";
import { signInForm } from "../../schemas/auth/login.schema.js";
import bcrypt from 'bcrypt'
import jsonwebtoken from 'jsonwebtoken'

export const loginController = async (req: Request, res: Response) => {

    const { body } = req;
    const valididatedBody = signInForm.safeParse(body);

    if (!valididatedBody.success) {
        return res.status(400).json({ "message": "Invalid sign in data" });
    }

    const { email, password } = valididatedBody.data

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

    return {
        accessToken
    }

}