import { BrowserRouter, Routes, Route } from "react-router-dom";
import ProtectedRoute from "../auth/ProtectedRoute";
import ChatLandingPage from "../../pages/ChatLandingPage";
export default function AppRoutes() {
    return (
        <BrowserRouter>
            <Routes>
                {/* Public route */}
                {/* <Route path="/public" element={<PublicPage />} /> */}
                {/* Protected routes */}
                <Route
                    path="/"
                    element={
                        <ProtectedRoute>
                            <ChatLandingPage></ChatLandingPage>
                        </ProtectedRoute>
                    }
                />
            </Routes>
        </BrowserRouter>
    );
}