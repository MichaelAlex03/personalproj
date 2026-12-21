import { createContext, type ReactNode, useState } from "react";

export interface AuthContext {
    accessToken: string
    setAccessToken: React.Dispatch<React.SetStateAction<string>>
}

const AuthContext = createContext<AuthContext | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode}) => {
    const [accessToken, setAccessToken] = useState<string>('')

    return (
        <AuthContext.Provider value={{ accessToken, setAccessToken}}>
            {children}
        </AuthContext.Provider>
    )
}

export default AuthContext