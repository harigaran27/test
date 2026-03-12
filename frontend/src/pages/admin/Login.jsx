import { useState } from "react";
import axios from "react";
import Header from "../../components/Header";
import '../admin/UserCreation.css';

export default function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const[error, setError] = useState("");
    const[message, setMessage] = useState("");

    const validateForm = () => {
        if (!email.includes("@")){
            setError("Please enter valid email.");
            return false;
        }
        setError("");
        return true;
    }

    const loginUser = async () => {
        try{
            // const res = await axios.post("/login", {
            //     email, password
            // },
            // {withCredentials: true});
            // localStorage.setItem("token", "res.data.token");
            window.location.href = "/"
        } catch (err){
            setMessage("Invalid Credentials");
        }
    };
    return (
        <div className="login-page">
            <Header />
            <div className="login-container">
                <div className="form-container">
                    <h2 className="title">Login</h2>
                    <form onSubmit={loginUser} className="admin-user-form">
                        <input type="email" placeholder="Email ID" value={email} onChange={(e) => setEmail(e.target.value)} required className="input-form" />
                        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required className="input-form" />
                        { error && <p className="form-error">{error}</p>}
                        { message && <p className="form-success">{message}</p>}
                        <button type="submit" className="form-button">Login</button>
                    </form>
                </div>
            </div>
            
        </div>
    );
}