import { MsalAuthenticationTemplate } from "@azure/msal-react";
import { InteractionType } from "@azure/msal-browser";
import { loginRequest } from "./authConfig";

function loading () {
    return <div> Checking authentication...</div>
}
function AuthError({error}) {
    return <div>Authentication error: {error?.message}</div>
}
export default function ProtectedRoute({ children }) {
 return (
<MsalAuthenticationTemplate
     interactionType={InteractionType.Redirect}
     authenticationRequest={loginRequest}
     loadingComponent={loading}
     errorComponent={AuthError}
     >
     {children}
</MsalAuthenticationTemplate>
 );
}