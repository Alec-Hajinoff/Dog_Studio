import React, { useState } from "react";
import "./OpeningHoursManager.css";

const DAYS_OF_WEEK = [
  { key: "monday", label: "Monday" },
  { key: "tuesday", label: "Tuesday" },
  { key: "wednesday", label: "Wednesday" },
  { key: "thursday", label: "Thursday" },
  { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
];

function createInitialHours() {
  return DAYS_OF_WEEK.map((day) => ({
    day: day.key,
    label: day.label,
    isOpen: day.key !== "sunday",
    openTime: "08:00",
    closeTime: "18:00",
    maxDogsPerDay: day.key === "sunday" ? 0 : 15,
  }));
}

function OpeningHoursManager() {
  const [hoursByDay, setHoursByDay] = useState(createInitialHours);
  const [errorMessage, setErrorMessage] = useState("");
  const [draftState, setDraftState] = useState(null);

  const handleToggleOpen = (dayKey, isOpen) => {
    setErrorMessage("");
    setDraftState(null);

    setHoursByDay((prev) =>
      prev.map((item) =>
        item.day === dayKey
          ? {
              ...item,
              isOpen,
              maxDogsPerDay:
                isOpen && item.maxDogsPerDay === 0 ? 15 : item.maxDogsPerDay,
            }
          : item,
      ),
    );
  };

  const handleFieldChange = (dayKey, field, value) => {
    setErrorMessage("");
    setDraftState(null);

    setHoursByDay((prev) =>
      prev.map((item) => {
        if (item.day !== dayKey) return item;
        if (field === "maxDogsPerDay") {
          const parsed =
            value === "" ? 0 : Math.max(0, Number.parseInt(value, 10) || 0);
          return { ...item, maxDogsPerDay: parsed };
        }
        return { ...item, [field]: value };
      }),
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    for (const item of hoursByDay) {
      if (item.isOpen && item.closeTime <= item.openTime) {
        setErrorMessage(
          `${item.label}: Closing time must be after opening time.`,
        );
        return;
      }
    }

    setErrorMessage("");
    setDraftState(
      hoursByDay.map((item) => ({
        day: item.day,
        isOpen: item.isOpen,
        openTime: item.isOpen ? item.openTime : null,
        closeTime: item.isOpen ? item.closeTime : null,
        maxDogsPerDay: item.isOpen ? item.maxDogsPerDay : 0,
      })),
    );
  };

  return (
    <section className="ohm-card" aria-labelledby="ohmHeading">
      <div className="ohm-header">
        <span className="ohm-eyebrow">Studio Schedule</span>
        <h2 id="ohmHeading" className="ohm-title">
          Opening Hours &amp; Daily Capacity
        </h2>
        <p className="ohm-description">
          Set opening and closing hours and the maximum number of dogs allowed
          per day[cite: 6].
        </p>
      </div>

      {errorMessage && (
        <div className="ohm-error" role="alert">
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="ohm-table-wrapper">
          <table className="ohm-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Open</th>
                <th>Opening Time</th>
                <th>Closing Time</th>
                <th>Max Dogs / Day</th>
              </tr>
            </thead>
            <tbody>
              {hoursByDay.map((item) => (
                <tr
                  key={item.day}
                  className={!item.isOpen ? "ohm-row-closed" : undefined}
                >
                  <td className="ohm-day-label">{item.label}</td>
                  <td>
                    <input
                      type="checkbox"
                      className="ohm-checkbox"
                      checked={item.isOpen}
                      aria-label={`${item.label} open`}
                      onChange={(e) =>
                        handleToggleOpen(item.day, e.target.checked)
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="time"
                      className="ohm-input ohm-input-time"
                      value={item.openTime}
                      disabled={!item.isOpen}
                      aria-label={`${item.label} opening time`}
                      onChange={(e) =>
                        handleFieldChange(item.day, "openTime", e.target.value)
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="time"
                      className="ohm-input ohm-input-time"
                      value={item.closeTime}
                      disabled={!item.isOpen}
                      aria-label={`${item.label} closing time`}
                      onChange={(e) =>
                        handleFieldChange(item.day, "closeTime", e.target.value)
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      className="ohm-input ohm-input-number"
                      value={item.maxDogsPerDay}
                      disabled={!item.isOpen}
                      aria-label={`${item.label} max dogs per day`}
                      onChange={(e) =>
                        handleFieldChange(
                          item.day,
                          "maxDogsPerDay",
                          e.target.value,
                        )
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="ohm-footer">
          <button type="submit" className="ohm-submit-btn">
            Save Hours &amp; Capacity
          </button>
        </div>
      </form>

      {draftState && (
        <pre className="ohm-draft-output">
          {JSON.stringify(draftState, null, 2)}
        </pre>
      )}
    </section>
  );
}

export default OpeningHoursManager;
