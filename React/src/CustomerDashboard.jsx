import React from "react";
import "./CustomerDashboard.css";

function CustomerDashboard() {
  return (
    <main className="customer-dashboard">
      <section
        className="customer-dashboard__card"
        aria-labelledby="customer-dashboard-title"
      >
        <p className="customer-dashboard__eyebrow">Dog Studio</p>
        <h1 id="customer-dashboard-title" className="customer-dashboard__title">
          Customer Dashboard
        </h1>
        <p className="customer-dashboard__placeholder">
          Your dashboard is ready. Customer features will appear here soon.
        </p>
      </section>
    </main>
  );
}

export default CustomerDashboard;
