import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import "./CustomerDashboard.css";
import DogProfileManager from "./DogProfileManager";

const CUSTOMER_TABS = [
  {
    id: "tab-1",
    label: "Tab 1",
    description: "Placeholder content for the first customer section.",
  },
  {
    id: "tab-2",
    label: "Dog Profiles",
    description: "Create a profile for a dog in your household.",
  },
];

const DEFAULT_TAB_ID = "tab-1";

function CustomerFeaturePlaceholder({ tab }) {
  return (
    <section className="customer-panel-card">
      <header className="customer-panel-header">
        <span className="customer-panel-eyebrow">Customer Workspace</span>
        <h1 className="customer-panel-title">{tab.label}</h1>
        <p className="customer-panel-subtitle">{tab.description}</p>
      </header>

      <div className="customer-panel-empty">
        <p>
          This section is ready for a customer feature component. Its content
          will be added when the tab is named and developed.
        </p>
      </div>
    </section>
  );
}

function CustomerDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const requestedTabId = searchParams.get("tab");
  const activeTab =
    CUSTOMER_TABS.find((tab) => tab.id === requestedTabId) ||
    CUSTOMER_TABS.find((tab) => tab.id === DEFAULT_TAB_ID);

  const handleSelectTab = (tabId) => {
    setSearchParams({ tab: tabId });
    setMobileMenuOpen(false);
  };

  return (
    <div className="customer-dashboard">
      <div className="customer-mobile-bar d-lg-none">
        <button
          type="button"
          className="btn btn-outline-dark btn-sm customer-burger-btn"
          aria-expanded={mobileMenuOpen}
          aria-controls="customerSidebarNav"
          aria-label="Toggle customer navigation"
          onClick={() => setMobileMenuOpen((previous) => !previous)}
        >
          <span className="customer-burger-icon" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span>Menu</span>
        </button>

        <span className="customer-mobile-current">{activeTab.label}</span>
      </div>

      {mobileMenuOpen && (
        <div
          className="customer-sidebar-backdrop d-lg-none"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="customer-dashboard-shell">
        <aside
          id="customerSidebarNav"
          className={`customer-sidebar ${mobileMenuOpen ? "is-open" : ""}`}
          aria-label="Customer dashboard sections"
        >
          <div className="customer-sidebar-header">
            <div>
              <span className="customer-sidebar-kicker">Dog Studio</span>
              <h2 className="customer-sidebar-title">Customer Portal</h2>
            </div>

            <button
              type="button"
              className="btn-close d-lg-none"
              aria-label="Close navigation"
              onClick={() => setMobileMenuOpen(false)}
            />
          </div>

          <nav className="customer-nav" aria-label="Customer sections">
            <ul className="customer-nav-list">
              {CUSTOMER_TABS.map((tab) => {
                const isActive = tab.id === activeTab.id;

                return (
                  <li key={tab.id}>
                    <button
                      type="button"
                      className={`customer-nav-btn ${
                        isActive ? "is-active" : ""
                      }`}
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => handleSelectTab(tab.id)}
                    >
                      {tab.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        <main className="customer-workspace" aria-live="polite">
          {activeTab.id === "tab-2" ? (
            <DogProfileManager />
          ) : (
            <CustomerFeaturePlaceholder tab={activeTab} />
          )}
        </main>
      </div>
    </div>
  );
}

export default CustomerDashboard;
