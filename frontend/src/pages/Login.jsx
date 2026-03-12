import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { loginRequest } from "../authConfig";
import { useIsAuthenticated, useMsal } from "@azure/msal-react";
import Header from "../components/Header";
import "../pages/Login.css";
export default function Login() {
    const isAuthenticated = useIsAuthenticated();
    const navigate = useNavigate();
    const { accounts } = useMsal();
    useEffect(() => {
        if(isAuthenticated && accounts.length > 0){
            navigate("/home", {replace: true });
        }
    }, [isAuthenticated, accounts, navigate]);
    
    const { instance } = useMsal();
    const handleLogin = () => {
        instance.loginRedirect(loginRequest).catch(err => console.log(err));
    }
    return (
        <div className="login-page">
            <Header />
            <div className="login-container">
                <h2 className="login-welcome-note"> Welcome to Pricing Insight Agent </h2>
                <div className="form-container">
                    <button onClick={handleLogin} className="form-button">Login with Azure SSO</button>
                </div>
            </div>
        </div>
    )
}