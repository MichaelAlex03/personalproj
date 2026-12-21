import bcrypt from 'bcrypt'

export const compareHashedPass = async (password: string, hashedPassed: string): Promise<boolean> => {
    return await bcrypt.compare(password, hashedPassed);
}