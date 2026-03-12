import React, { useState } from "react";
import '../admin/UserCreation.css';
import Header from "../../components/Header";

export default function UserCreation(){
    const[email, setEmail] = useState("");
    const[password, setPassword] = useState("");
    const[confirmPassword, setConfirmPassword] = useState("");
    const[error, setError] = useState("");
    const[message, setMessage] = useState("");
    const [role, setRole] = useState("");

    const validateForm = () => {
        if (!email.includes("@")){
            setError("Please enter valid email.");
            return false;
        }
        if (password.length < 6){
            setError("Password must be atleast 6 characters long.");
            return false;
        }
        if (password !== confirmPassword){
            setError("Passwords do not match.")
            return false;
        }
        setError("");
        return true;
    }

    const handleSubmit = async (e) => {
        e.preventDefault();

        if(!validateForm()) return;
        const userData = {email, password};

        try {
            const response = await fetch("/users", {
                method: "POST",
                body: JSON.stringify(userData),
            });

            const result = await response.json();
            setMessage(result.message);

            if(response.ok){
                setEmail("");
                setPassword("");
                setConfirmPassword("");
            }
        }catch (error){
            setMessage("Error creating user");
        }
    };

    return (
        <div className="admin-page">
            <Header />
            <div className="admin-user-form-container">
                <div className="form-container">
                    <h2 className="title">Create User</h2>
                    <form onSubmit={handleSubmit} className="admin-user-form">
                        <input type="email" placeholder="Email ID" value={email} onChange={(e) => setEmail(e.target.value)} required className="input-form" />
                        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required className="input-form" />
                        <input type="password" placeholder="Confirm Password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required className="input-form" />
                        <select id="role" value={role} onChange={(e) => setValue(e.target.value)} required className="input-form-select">
                            <option value="">--Select--</option>
                            <option value="admin">Admin</option>
                            <option value="user">User</option>
                        </select>
                        { error && <p className="form-error">{error}</p>}
                        { message && <p className="form-success">{message}</p>}
                        <button type="submit" className="form-button">Create User</button>
                    </form> 
                </div>
            </div>
        </div>
        
    );
}