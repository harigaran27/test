import React from "react";
import logoHeader from '../assets/trane-logo.webp';
import '../components/Header.css';
import Button from '@mui/material/Button';
import { AuthenticatedTemplate, useMsal } from "@azure/msal-react";
export default function Header() {
    const { instance } = useMsal();
    const logoutUser = () => {
        instance.logoutRedirect({
            postLogoutRedirectUri: window.location.origin
        });
    }

    return (
        <div className="header">
            <img alt="Trane Logo" src={logoHeader} className="header-logo" />
            <div className="header-app-name">Customer Order Tracking Agent</div>
            {/* <AuthenticatedTemplate>
                <div className="setting-wrapper">
                    <Button onClick={logoutUser}>
                        Logout
                    </Button>
                </div>
            </AuthenticatedTemplate> */}
        </div>

    )
}