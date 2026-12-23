import z from 'zod'

export const signInForm = z.object({
    email: z.string(),
    password: z.string()
})

export type SignIn = z.infer<typeof signInForm>

export type JWT = {
    sub: string;
    role: 'authenticated'
}

export const signInWithEmailForm = z.object({
    email: z.email()
})

export const verifySignInWithEmailForm = z.object({
    email: z.string(),
    code: z.string().regex(/^\d{6}$/, "Code must be 6 digits").transform(Number)
})

export const resetEmailSchema = z.object({
    email: z.email()
})


export const resetPasswordForm = z.object({
    code: z.string().regex(/^\d{6}$/, "Code must be 6 digits").transform(Number),
    email: z.email(),
    password: z.string()
        .min(8, "At least 8 characters")
        .regex(/[A-Z]/, "Needs an uppercase letter")
        .regex(/\d/, "Needs a number")
        .regex(/[^A-Za-z0-9]/, "Needs a special character"),
    confirmPassword: z.string()
}).refine(
    (data) => data.confirmPassword === data.password,
    { message: "Passwords don't match", path: ["confirmPassword"] }
)