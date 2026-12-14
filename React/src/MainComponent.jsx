import React, { useState } from "react";
import "./MainComponent.css";

const PLACEHOLDER_SERVICES = [
  {
    id: "full-groom",
    name: "Full Groom & Tidy",
    category: "Grooming",
    duration: "90–120 mins",
    price: 58,
    cadence: "Every 6–8 weeks",
    description:
      "Warm hydro-bath, fluff dry, breed-standard or custom trim, nail clip, and ear care.",
  },
  {
    id: "bath-brush",
    name: "Bath, Brush & De-Shed",
    category: "Grooming",
    duration: "60 mins",
    price: 38,
    cadence: "Every 4 weeks",
    description:
      "Deep-cleansing wash, high-velocity blow-out, and undercoat brushing for double or shedding coats.",
  },
  {
    id: "full-daycare",
    name: "Full-Day Play & Rest",
    category: "Daycare",
    duration: "Up to 8 hours",
    price: 34,
    cadence: "Weekly / Flexible",
    description:
      "Supervised play sessions matched by size and temperament, plus quiet rest breaks in dedicated bays.",
  },
  {
    id: "half-daycare",
    name: "Half-Day Social Session",
    category: "Daycare",
    duration: "4 hours",
    price: 22,
    cadence: "Weekly / Flexible",
    description:
      "Shorter morning or afternoon daycare session ideal for puppies, seniors, or solo-bay resters.",
  },
];

function MainComponent() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedServiceId, setSelectedServiceId] = useState(null);

  const categories = ["All", "Grooming", "Daycare"];

  const visibleServices =
    selectedCategory === "All"
      ? PLACEHOLDER_SERVICES
      : PLACEHOLDER_SERVICES.filter(
          (service) => service.category === selectedCategory,
        );

  return (
    <main className="container studio-main">
      <header className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-4">
        <div>
          <p className="text-uppercase small fw-semibold text-muted mb-1">
            Dog Studio Services
          </p>
          <h1 className="h3 mb-1">Grooming &amp; Daycare</h1>
          <p className="text-muted mb-0">
            Placeholder service catalogue while wiring up the MySQL and PHP
            backend.
          </p>
        </div>

        <div
          className="btn-group align-self-start align-self-md-end"
          role="group"
          aria-label="Filter services by category"
        >
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              className={`btn btn-sm ${
                selectedCategory === category
                  ? "btn-dark"
                  : "btn-outline-secondary"
              }`}
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>
      </header>

      <section className="studio-grid" aria-label="Studio services">
        {visibleServices.map((service) => {
          const isSelected = selectedServiceId === service.id;

          return (
            <article
              key={service.id}
              className={`card studio-card ${
                isSelected ? "studio-card--selected" : ""
              }`}
            >
              <div className="card-body d-flex flex-column justify-content-between gap-3">
                <div>
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <span className="badge text-bg-light border">
                      {service.category}
                    </span>
                    <span className="fw-semibold">
                      £{service.price.toFixed(2)}
                    </span>
                  </div>

                  <h2 className="h5 card-title mb-1">{service.name}</h2>
                  <p className="small text-muted mb-2">
                    {service.duration} · {service.cadence}
                  </p>
                  <p className="card-text small mb-0">{service.description}</p>
                </div>

                <button
                  type="button"
                  className={`btn btn-sm ${
                    isSelected ? "btn-dark" : "btn-outline-dark"
                  }`}
                  onClick={() =>
                    setSelectedServiceId(isSelected ? null : service.id)
                  }
                >
                  {isSelected ? "Selected for Booking" : "Select Service"}
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}

export default MainComponent;
