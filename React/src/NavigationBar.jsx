import React from "react";
import { Link, useLocation } from "react-router-dom";
import "./NavigationBar.css";

function NavigationBar({ isAuthenticated, userRole }) {
  const location = useLocation();

  const dashboardPath =
    userRole === "admin"
      ? "/AdminDashboard"
      : userRole === "customer"
        ? "/CustomerDashboard"
        : "/UserLogin";

  const isDashboardActive =
    location.pathname === "/AdminDashboard" ||
    location.pathname === "/CustomerDashboard";

  return (
    <nav className="navigation-bar">
      <Link
        to="/"
        className={`nav-bar-link ${location.pathname === "/" ? "active" : ""}`}
      >
        Home
      </Link>

      {isAuthenticated && (
        <Link
          to={dashboardPath}
          className={`nav-bar-link ${isDashboardActive ? "active" : ""}`}
        >
          Dashboard
        </Link>
      )}
    </nav>
  );
}

export default NavigationBar;
