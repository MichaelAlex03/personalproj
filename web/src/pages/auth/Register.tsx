import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type SubmitHandler } from "react-hook-form"
import { registerForm, type RegisterForm } from "../../schemas/register.schema";
import { useState } from "react";
import { baseUrl } from "../../App";
import { useNavigate } from "react-router-dom";



const Register = () => {

    const [error, setError] = useState<string>('');
    const navigate = useNavigate();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<RegisterForm>({
        defaultValues: {
            email: "",
            password: "",
            confirmPassword: "",
            firstName: "",
            lastName: ""
        },
        resolver: zodResolver(registerForm)
    })

    const onSubmit: SubmitHandler<RegisterForm> = async (data) => {
        try {
            const registerResult = await fetch(`http://localhost:3000/auth/register`, {
                method: 'POST',
                body: JSON.stringify(data),
                headers: {
                    'Content-Type': 'application/json'
                }
            })

            const registerMessage = await registerResult.json()
            if (registerResult.status !== 200) {
                setError(registerMessage.message);
                return;
            }

            navigate(`/verify?email=${data.email}`)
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

    return (
        <div className="w-full h-screen flex justify-center items-center text-black">
            <form className="flex flex-col rounded-2xl p-6 gap-6" onSubmit={handleSubmit(onSubmit)}>
                <p>{error}{baseUrl}</p>
                <div className="flex flex-col">
                    <label htmlFor="email" className="text-black">Email</label>
                    <input
                        id="email"
                        type="email"
                        className="border border-black rounded-md text-sm p-2"
                        aria-invalid={errors.email ? "true" : "false"}
                        {...register("email")}
                    />
                    {errors.email && <p>{errors.email.message}</p>}
                </div>

                <div className="flex flex-col">
                    <label htmlFor="password" className="text-black">Password</label>
                    <input
                        id="password"
                        type="password"
                        className="border border-black rounded-md text-sm p-2"
                        aria-invalid={errors.password ? "true" : "false"}
                        {...register("password")}
                    />
                    {errors.password && <p>{errors.password.message}</p>}
                </div>


                <div className="flex flex-col">
                    <label htmlFor="confirmPassword" className="text-black">Confirm password</label>
                    <input
                        id="confirmPassword"
                        type="password"
                        className="border border-black rounded-md text-sm p-2"
                        aria-invalid={errors.confirmPassword ? "true" : "false"}
                        {...register("confirmPassword")}
                    />
                    {errors.confirmPassword && <p>{errors.confirmPassword.message}</p>}
                </div>

                <div className="flex flex-col">
                    <label htmlFor="firstName" className="text-black">First Name</label>
                    <input
                        id="firstName"
                        type="text"
                        className="border border-black rounded-md text-sm p-2"
                        aria-invalid={errors.firstName ? "true" : "false"}
                        {...register("firstName")}
                    />
                    {errors.firstName && <p>{errors.firstName.message}</p>}

                    <label htmlFor="lastName" className="text-black">Last Name</label>
                    <input
                        id="lastName"
                        type="text"
                        className="border border-black rounded-md text-sm p-2"
                        aria-invalid={errors.lastName ? "true" : "false"}
                        {...register("lastName")}
                    />
                    {errors.lastName && <p>{errors.lastName.message}</p>}
                </div>

                <button type="submit">Submit</button>
            </form>
        </div>
    )
}

export default Register