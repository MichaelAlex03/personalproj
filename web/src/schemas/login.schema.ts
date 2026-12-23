import z from 'zod'

export const loginForm = z.object({
    email: z.email(),
    password: z.string()
})

export type LoginForm = z.infer<typeof loginForm>

export const resetEmailSchema = z.email();

export const resetPasswordForm = z.object({
    code: z.string().regex(/^\d{6}$/, "Code must be 6 digits"),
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

export type ResetPasswordForm = z.infer<typeof resetPasswordForm>