import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom";
import { resetEmailSchema, resetPasswordForm } from "../../schemas/login.schema";

interface InputSchema {
    email: string;
    code: string;
    password: string;
    confirmPassword: string;
}

const ResetPassword = () => {

    const [searchParams, setSearchParams] = useSearchParams();
    const email = searchParams.get('email')!;
    const navigate = useNavigate();

    const [error, setError] = useState<string>('');
    const [code, setCode] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [confirmPassword, setConfirmPassword] = useState<string>('');

    const handleResetPassword = async () => {
        try {
            const input: InputSchema = {
                email,
                code,
                password,
                confirmPassword
            }
            const validatedInput = resetPasswordForm.safeParse(input);
            if (!validatedInput.success) {
                setError(validatedInput.error.message);
                return;
            }

            const resetPasswordResult = await fetch('http://localhost:3000/auth/verifyReset', {
                method: 'PATCH',
                body: JSON.stringify(validatedInput.data),
                headers: {
                    'Content-Type': 'application/json'
                }
            })

            const resetPasswordMessage = await resetPasswordResult.json();
            if (resetPasswordResult.status !== 200) {
                setError(resetPasswordMessage.message);
                return;
            }

            navigate('/login');

        } catch (err) {
            if (err instanceof SyntaxError) {
                // the response body wasn't valid JSON
                setError('JSON parse failure')
            } else if (err instanceof TypeError) {
                // fetch itself failed (network/CORS)
                setError('Request failed')
            } else {
                setError('Unexpected Error')
            }

        }
    }

    const handleSendResetEmail = async () => {

        try {

            const validatedEmail = resetEmailSchema.safeParse(email);
            if (!validatedEmail.success) {
                setError('Invalid email data');
                return;
            }

            const resentEmailResult = await fetch('http://localhost:3000/auth/reset', {
                method: 'PATCH',
                body: JSON.stringify({ email: validatedEmail.data }),
                headers: {
                    'Content-Type': 'application/json'
                }
            })

            const resentEmailMessage = await resentEmailResult.json();
            if (resentEmailResult.status !== 200) {
                setError(resentEmailMessage.message);
                return;
            }


        } catch (err) {
            if (err instanceof SyntaxError) {
                // the response body wasn't valid JSON
                setError('JSON parse failure')
            } else if (err instanceof TypeError) {
                // fetch itself failed (network/CORS)
                setError('Request failed')
            } else {
                setError('Unexpected Error')
            }

        }
    }


    useEffect(() => {
        const validEmail = resetEmailSchema.safeParse(email);
        if (!validEmail.success) {
            navigate('/login')
        }
    }, [email])


    return (
        <div>
            {error && <p>{error}</p>}

            <div className="flex flex-col">
                <label htmlFor="code">Enter code from email</label>
                <input id="code" type="text" value={code} onChange={(e) => setCode(e.target.value)} />
            </div>

            <div className="flex flex-col">
                <label htmlFor="password">Password</label>
                <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>

            <div className="flex flex-col">
                <label htmlFor="ConfirmPassword">Confirm Password</label>
                <input id="ConfirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </div>

            <button type="button" onClick={handleResetPassword}>
                Reset Password
            </button>

            <button type="button" onClick={handleSendResetEmail}>
                Resend Email
            </button>

        </div>
    )
}

export default ResetPassword