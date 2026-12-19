import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import "./AdminDashboard.css";
import OpeningHours from "./OpeningHours";
import ServicesManager from "./ServicesManager";

const ADMIN_NAV_GROUPS = [
  {
    groupLabel: "Daily Operations",
    items: [
      {
        id: "board",
        label: "Daily Kennel & Grooming Board",
        shortLabel: "Daily Board",
        description:
          "Drag-and-drop workflow zones with live state updates and care-rule alerts.",
      },
      {
        id: "appointments",
        label: "Appointments & Check-In/Out",
        shortLabel: "Check-In / Out",
        description:
          "Manage scheduled bookings, check dogs into care, and complete visits.",
      },
      {
        id: "follow-ups",
        label: "Recurring-Booking Follow-Ups",
        shortLabel: "Follow-Ups",
        description:
          "Track approaching or overdue visits and run cadence checks.",
      },
    ],
  },
  {
    groupLabel: "Records",
    items: [
      {
        id: "directory",
        label: "All Dogs & Owners Directory",
        shortLabel: "Dogs & Owners",
        description:
          "View all registered dogs, care status, temperaments, vaccinations, and owner contacts.",
      },
    ],
  },
  {
    groupLabel: "Studio Setup",
    items: [
      {
        id: "services",
        label: "Services & Pricing",
        shortLabel: "Services & Pricing",
        description:
          "Configure grooming and daycare services, base prices, and default intervals.",
      },
      {
        id: "hours",
        label: "Opening Hours & Slots",
        shortLabel: "Hours & Slots",
        description:
          "Set studio open/close hours, 30-minute booking slots, and capacity rules.",
      },
      {
        id: "facilities",
        label: "Facilities & Board Zones",
        shortLabel: "Facilities & Zones",
        description:
          "Manage kennels, bays, grooming stations, and solo vs. shared space rules.",
      },
      {
        id: "temperaments",
        label: "Temperament Options",
        shortLabel: "Temperaments",
        description:
          "Define selectable dog temperament tags used by care and placement rules.",
      },
    ],
  },
];

const ALL_TABS = ADMIN_NAV_GROUPS.flatMap((group) => group.items);
const DEFAULT_TAB_ID = "board";

function FeaturePlaceholder({ tab }) {
  return (
    <section className="admin-panel-card">
      <div className="admin-panel-header">
        <span className="admin-panel-eyebrow">Admin Workspace</span>
        <h1 className="admin-panel-title">{tab.label}</h1>
        <p className="admin-panel-subtitle">{tab.description}</p>
      </div>

      <div className="admin-panel-empty">
        <p className="mb-0">
          This module is ready to be wired up. Replace this placeholder in{" "}
          <code>AdminDashboard.jsx</code> with the{" "}
          <strong>{tab.shortLabel}</strong> feature component.
        </p>
      </div>
    </section>
  );
}

function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const requestedTabId = searchParams.get("tab");
  const activeTab =
    ALL_TABS.find((tab) => tab.id === requestedTabId) ||
    ALL_TABS.find((tab) => tab.id === DEFAULT_TAB_ID);

  const handleSelectTab = (tabId) => {
    setSearchParams({ tab: tabId });
    setMobileMenuOpen(false);
  };

  const renderActiveFeature = () => {
    switch (activeTab.id) {
      case "hours":
        return <OpeningHours />;
      case "services":
        return <ServicesManager />;
      case "board":
      case "appointments":
      case "follow-ups":
      case "directory":

      case "facilities":
      case "temperaments":
      default:
        return <FeaturePlaceholder tab={activeTab} />;
    }
  };

  return (
    <div className="admin-dashboard">
      <div className="admin-mobile-bar d-lg-none">
        <button
          type="button"
          className="btn btn-outline-dark btn-sm admin-burger-btn"
          aria-expanded={mobileMenuOpen}
          aria-controls="adminSidebarNav"
          aria-label="Toggle admin navigation"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
        >
          <span className="admin-burger-icon" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span>Menu</span>
        </button>

        <span className="admin-mobile-current">{activeTab.shortLabel}</span>
      </div>

      {mobileMenuOpen && (
        <div
          className="admin-sidebar-backdrop d-lg-none"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="admin-dashboard-shell">
        <aside
          id="adminSidebarNav"
          className={`admin-sidebar ${mobileMenuOpen ? "is-open" : ""}`}
          aria-label="Admin dashboard sections"
        >
          <div className="admin-sidebar-header">
            <div>
              <span className="admin-sidebar-kicker">Dog Studio</span>
              <h2 className="admin-sidebar-title">Staff Console</h2>
            </div>

            <button
              type="button"
              className="btn-close d-lg-none"
              aria-label="Close navigation"
              onClick={() => setMobileMenuOpen(false)}
            />
          </div>

          <nav className="admin-nav">
            {ADMIN_NAV_GROUPS.map((group) => (
              <div key={group.groupLabel} className="admin-nav-group">
                <div className="admin-nav-group-label">{group.groupLabel}</div>
                <ul className="admin-nav-list">
                  {group.items.map((item) => {
                    const isActive = item.id === activeTab.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          className={`admin-nav-btn ${isActive ? "is-active" : ""}`}
                          aria-current={isActive ? "page" : undefined}
                          onClick={() => handleSelectTab(item.id)}
                        >
                          {item.label}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        <section className="admin-workspace" aria-live="polite">
          {renderActiveFeature()}
        </section>
      </div>
    </div>
  );
}

export default AdminDashboard;
