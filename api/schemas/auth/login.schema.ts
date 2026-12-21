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
