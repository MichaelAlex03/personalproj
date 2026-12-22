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