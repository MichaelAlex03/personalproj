import { useEffect, useState } from 'react'
import { redirect, useNavigate, useSearchParams } from 'react-router-dom';
import { verifyEmail } from '../../schemas/register.schema';



const VerifyEmail = () => {

    const [searchParams, setSearchParams] = useSearchParams();
    const email = searchParams.get('email');
    const navigate = useNavigate()

    const [code, setCode] = useState<string>('');
    const [error, setError] = useState<string>('');

    const handleResendEmail = async () => {
        try {
            const resendResult = await fetch('http://localhost:3000/auth/verify', {
                method: 'PATCH',
                body: JSON.stringify(email),
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            console.log(resendResult)

            const resendMessage = await resendResult.json();
            console.log(resendMessage)
            if (resendResult.status !== 200) {
                setError(resendMessage.message)
            }

            navigate('/login')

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

    const handleVerifyEmail = async () => {

        try {
            const verifyResult = await fetch('http://localhost:3000/auth/verify', {
                method: 'PATCH',
                body: JSON.stringify({ email, code }),
                headers: {
                    'Content-Type': 'application/json'
                }
            })

            const verifyResultMessage = await verifyResult.json();
            if (verifyResult.status !== 200) {
                setError(verifyResultMessage.message);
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

    // useEffect(() => {
    //     const validEmail = verifyEmail.safeParse(email);
    //     if (!validEmail.success) {
    //         navigate('/login')
    //     }
    // }, [])

    return (
        <div className='flex flex-col items-center justify-center h-screen gap-6'>
            <p>{error}</p>
            <form className='w-3/5 flex flex-col gap-6'>
                <div className='flex flex-col justify-start'>
                    <label htmlFor='emailCode' className='text-sm'>Enter in Code</label>
                    <input
                        id='emailCode'
                        type='text'
                        className='border border-black text-sm p-2 rounded-md'
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                    />
                </div>
                <div className='flex flex-row gap-4 w-full'>
                    <button type='button' onClick={handleVerifyEmail} className='border border-black rounded-md p-2'>Verify</button>
                    <button type='button' onClick={handleResendEmail} className='border border-black rounded-md p-2'>Resend Email</button>
                </div>
            </form>

        </div>
    )
}

export default VerifyEmail