interface ErrorProps {
    setError: React.Dispatch<React.SetStateAction<string | null>>;
    err: unknown;
}

export const handleAuthTryCatchErrors = ({ err, setError }: ErrorProps) => {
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