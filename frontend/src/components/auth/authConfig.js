import { LogLevel, PublicClientApplication } from "@azure/msal-browser";

export const msalConfig = {
    auth: {
        clientId: import.meta.env.VITE_AZURE_CLIENT_ID,
        authority: `https://login.microsoftonline.com/${import.meta.env.VITE_AZURE_TENANT_ID}`,
        redirectionUri: import.meta.env.VITE_HGVCOT_FRONTEND_URI,
    },
    cache: {
        cacheLocation: "sessionStorage",
        storeAuthStateInCookie: false,
    },
    system: {
        loggerOptions: {
            loggerCallback: (level, message, containsPii) => {
                if(containsPii) return;
            },
            logLevel: LogLevel.Info,
        },
    },
};

export const loginRequest = {
    scopes: ["openid", "Profile", "User.Read"], //MS graph
}

export const apiRequest = {
    scopes: [`api://${import.meta.env.VITE_AZURE_API_ID}/Files.Read`]
};

export const msalInstance = new PublicClientApplication(msalConfig);