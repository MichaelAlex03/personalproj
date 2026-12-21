import z from "zod";

export const registerForm = z.object({
    email: z.email(),
    password: z.string()
        .min(8, "At least 8 characters")
        .regex(/[A-Z]/, "Needs an uppercase letter")
        .regex(/\d/, "Needs a number")
        .regex(/[^A-Za-z0-9]/, "Needs a special character"),
    confirmPassword: z.string(),
    firstName: z.string(),
    lastName: z.string()
}).refine(
    (data) => data.confirmPassword === data.password,
    { message: "Passwords don't match", path: ["confirmPassword"] }
)

export type RegisterForm = z.infer<typeof registerForm>

export const resendEmailForm = z.object({
    email: z.email()
})

export const verifyEmailForm = z.object({
    email: z.email(),
    code: z.string().regex(/^\d{6}$/, "Code must be 6 digits").transform(Number)

})

export const verifyEmail = z.email()