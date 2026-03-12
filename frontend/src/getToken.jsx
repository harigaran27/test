import { InteractionRequiredAuthError } from "@azure/msal-browser";
import { apiRequest, msalInstance } from "./components/auth/authConfig";

export async function getAccessToken(){
    // choose account
    const activeAccount = msalInstance.getActiveAccount();
    const account = activeAccount || msalInstance.getAllAccounts()[0];

    if(!account){
        // not logged in 
        await msalInstance.loginPopup({
            scopes: apiRequest.scopes
        });
        const accounts = msalInstance.getAllAccounts();
        if(accounts.length === 0) throw new Error("No account after login");
        return getAccessToken(); // retry
    }
    try {
        const response = await msalInstance.acquireTokenSilent({
            ...apiRequest, account
        });
        return response.accessToken;
    } catch (err) {
        if(err instanceof InteractionRequiredAuthError || err.errorCode === "monitor_window_timeout"){
            // silent failed need user interaction
            const response = await msalInstance.acquireTokenPopup({
                ...apiRequest, account
            });
            return response.accessToken;
            // msalInstance.loginRedirect({
            //     scopes: [`api://${import.meta.env.VITE_AZURE_API_ID}/Files.Read`]
            // })
        }
        throw err;
    }
}