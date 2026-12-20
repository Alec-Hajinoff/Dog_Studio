import React, { useState, useEffect, useCallback } from "react";
import { BrowserRouter as Router, useLocation } from "react-router-dom";

import { checkSession } from "./ApiService";
import ScrollToTop from "./ScrollToTop";
import Header from "./Header";
import Footer from "./Footer";
import AppRoutes from "./AppRoutes";
import "./App.css";

function AppContent() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [userRole, setUserRole] = useState(null);
  const location = useLocation();

  const verifySession = useCallback(async () => {
    setIsLoading(true);

    try {
      const result = await checkSession();

      setIsAuthenticated(result.authenticated);
      setUserRole(result.role || null);
    } catch (error) {
      console.error("Session check failed:", error);

      setIsAuthenticated(false);
      setUserRole(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    verifySession();
  }, [location.pathname, verifySession]);

  return (
    <div className="app-layout">
      <Header
        isAuthenticated={isAuthenticated}
        isLoading={isLoading}
        userRole={userRole}
        onLogoutComplete={verifySession}
      />

      <main className="app-main-content">
        <AppRoutes />
      </main>

      <Footer />
    </div>
  );
}

function App() {
  return (
    <Router>
      <ScrollToTop />
      <AppContent />
    </Router>
  );
}

export default App;
