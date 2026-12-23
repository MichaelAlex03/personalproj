import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type SubmitHandler } from "react-hook-form"
import { type LoginForm, loginForm, resetEmailSchema } from "../../schemas/login.schema";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

const Login = () => {

  const [toggleResetPassword, setToggleResetPassword] = useState<boolean>(false);
  const [resetEmail, setResetEmail] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const auth = useAuth();


  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    defaultValues: {
      email: "",
      password: "",
    },
    resolver: zodResolver(loginForm)
  })


  const handleSendResetEmail = async () => {

    try {

      const validatedEmail = resetEmailSchema.safeParse(resetEmail);
      if (!validatedEmail.success) {
        setError('Invalid email data');
        return;
      }

      const resentEmailResult = await fetch('http://localhost:3000/auth/resend', {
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

      navigate(`/reset?email=${resetEmail}`)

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


  const onSubmit: SubmitHandler<LoginForm> = async (data) => {
    try {

      const loginResult = await fetch('http://localhost:3000/auth/resend', {
        method: 'PATCH',
        body: JSON.stringify({ email: data.email }),
        headers: {
          'Content-Type': 'application/json'
        }
      })

      const loginMessage = await loginResult.json();
      if (loginResult.status !== 200){
        setError(loginMessage.message);
        return;
      }

      auth?.setAccessToken(loginMessage.accessToken)
      navigate('/home')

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
    <div>
      <form onSubmit={handleSubmit(onSubmit)}>

        {error && <p>{error}</p>}

        <div className="flex flex-col">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" {...register('email')} />
        </div>

        <div className="flex flex-col">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" {...register('password')} />
        </div>

        <button type="button" onClick={() => setToggleResetPassword(true)}>
          Reset Password
        </button>

        <button type="submit">
          Login
        </button>


        {toggleResetPassword && (
          <div>

            <div className="flex flex-col">
              <label htmlFor="resetEmail">Enter your email to your account</label>
              <input
                id="resetEmail"
                type="text"
                className="border border-black"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
              />
            </div>

            <button type="button" onClick={handleSendResetEmail}>
              Reset
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

export default Login