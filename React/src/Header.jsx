import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";

import blue from "./Images/Dog_Studio_Logo.svg";
import LogoutComponent from "./LogoutComponent";
import NavigationBar from "./NavigationBar";
import "./Header.css";

function Header({ isAuthenticated, isLoading, userRole, onLogoutComplete }) {
  const location = useLocation();

  const [isAuthMenuOpen, setIsAuthMenuOpen] = useState(false);

  const bothAuthButtons = !isAuthenticated;

  return (
    <header className="header-wrapper">
      <div className="container">
        <div className="row align-items-center">
          <div className="col-8 col-md-3 mb-3 mb-md-0 order-1">
            <Link to="/">
              <img
                id="logo"
                src={blue}
                alt="Dog Studio Logo"
                title="Dog Studio Logo"
              />
            </Link>
          </div>

          <div className="col-12 col-md-6 mb-3 mb-md-0 order-3 order-md-2">
            <NavigationBar
              isAuthenticated={isAuthenticated}
              userRole={userRole}
            />
          </div>

          <div className="col-4 col-md-3 order-2 order-md-3">
            <div className="header-account-actions">
              {!isLoading &&
                (isAuthenticated ? (
                  <LogoutComponent onLogoutComplete={onLogoutComplete} />
                ) : (
                  <div
                    className={`header-auth-links-wrapper ${
                      bothAuthButtons ? "has-both-auth" : ""
                    }`}
                  >
                    {bothAuthButtons && (
                      <button
                        type="button"
                        className={`header-auth-toggle-btn ${
                          isAuthMenuOpen ? "active" : ""
                        }`}
                        onClick={() => setIsAuthMenuOpen(!isAuthMenuOpen)}
                        aria-label="Toggle authentication menu"
                      >
                        <span className="icon-bar"></span>
                        <span className="icon-bar"></span>
                        <span className="icon-bar"></span>
                      </button>
                    )}

                    <div
                      className={`header-auth-links ${
                        bothAuthButtons && !isAuthMenuOpen
                          ? "mobile-hidden"
                          : ""
                      }`}
                    >
                      <Link
                        to="/UserLogin"
                        className={`header-btn-ghost ${
                          location.pathname === "/UserLogin" ? "active" : ""
                        }`}
                        onClick={() => setIsAuthMenuOpen(false)}
                      >
                        Log in
                      </Link>

                      <Link
                        to="/UserRegistration"
                        className={`header-btn-signup ${
                          location.pathname === "/UserRegistration"
                            ? "active"
                            : ""
                        }`}
                        onClick={() => setIsAuthMenuOpen(false)}
                      >
                        Sign up
                      </Link>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
