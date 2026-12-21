import { useAuth } from "../hooks/useAuth"
import { Outlet, Navigate } from "react-router-dom";
import type { AuthContext } from "../context/AuthProvider";

export const RequireAuth = () => {

    const auth: AuthContext | null = useAuth()
    const token: string | undefined = auth?.accessToken

    return token ? <Outlet /> : <Navigate to={'/login'}/>

}
