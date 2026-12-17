import React, { useState } from "react";
import { openingHours } from "./ApiService";
import "./OpeningHours.css";

const DAYS_OF_WEEK = [
  { key: "monday", label: "Monday" },
  { key: "tuesday", label: "Tuesday" },
  { key: "wednesday", label: "Wednesday" },
  { key: "thursday", label: "Thursday" },
  { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
];

const createInitialDays = () =>
  DAYS_OF_WEEK.map(({ key, label }) => ({
    day_of_week: key,
    label,
    open_time: "",
    close_time: "",
  }));

function OpeningHours() {
  const [days, setDays] = useState(createInitialDays);
  const [dropOffCap, setDropOffCap] = useState("");
  const [collectionCap, setCollectionCap] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const handleTimeChange = (dayKey, field, value) => {
    setDays((prev) =>
      prev.map((day) =>
        day.day_of_week === dayKey ? { ...day, [field]: value } : day,
      ),
    );
  };

  const handleClearDay = (dayKey) => {
    setDays((prev) =>
      prev.map((day) =>
        day.day_of_week === dayKey
          ? { ...day, open_time: "", close_time: "" }
          : day,
      ),
    );
  };

  const handleReset = () => {
    setDays(createInitialDays());
    setDropOffCap("");
    setCollectionCap("");
    setFeedback(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback(null);

    const parsedDropOffCap = Number(dropOffCap);
    const parsedCollectionCap = Number(collectionCap);

    if (
      !Number.isInteger(parsedDropOffCap) ||
      parsedDropOffCap < 1 ||
      !Number.isInteger(parsedCollectionCap) ||
      parsedCollectionCap < 1
    ) {
      setFeedback({
        type: "danger",
        message:
          "Please enter a whole number of at least 1 for both drop-off and collection slot capacities.",
      });
      return;
    }

    for (const day of days) {
      const hasOpen = Boolean(day.open_time);
      const hasClose = Boolean(day.close_time);

      if (hasOpen !== hasClose) {
        setFeedback({
          type: "danger",
          message: `${day.label} has only one time set. Enter both opening and closing times, or leave both blank to mark the studio closed.`,
        });
        return;
      }

      if (hasOpen && hasClose && day.close_time <= day.open_time) {
        setFeedback({
          type: "danger",
          message: `${day.label} closing time must be later than opening time.`,
        });
        return;
      }
    }

    const payload = {
      drop_off_cap: parsedDropOffCap,
      collection_cap: parsedCollectionCap,
      days: days.map(({ day_of_week, open_time, close_time }) => {
        const isOpen = Boolean(open_time && close_time);
        return {
          day_of_week,
          open_time: isOpen ? open_time : null,
          close_time: isOpen ? close_time : null,
        };
      }),
    };

    setSubmitting(true);
    try {
      const result = await openingHours(payload);
      if (result && result.success === false) {
        setFeedback({
          type: "danger",
          message: result.message || "Could not save opening hours.",
        });
      } else {
        setFeedback({
          type: "success",
          message:
            result?.message ||
            "Opening hours and 30-minute slot capacities saved.",
        });
      }
    } catch (err) {
      setFeedback({
        type: "danger",
        message: err.message || "Failed to save opening hours.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="admin-panel-card">
      <div className="admin-panel-header">
        <span className="admin-panel-eyebrow">Studio Setup</span>
        <h1 className="admin-panel-title">Opening Hours &amp; Slot Capacity</h1>
        <p className="admin-panel-subtitle">
          Set opening and closing times to generate 30-minute handover slots.
          Any day missing an open or close time is treated as closed.
        </p>
      </div>

      {feedback && (
        <div className={`alert alert-${feedback.type}`} role="alert">
          {feedback.message}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="row g-3 mb-4">
          <div className="col-md-6">
            <label htmlFor="dropOffCapInput" className="form-label fw-semibold">
              Max drop-offs accepted per 30-minute slot
            </label>
            <input
              id="dropOffCapInput"
              name="drop_off_cap"
              type="number"
              min="1"
              step="1"
              className="form-control"
              placeholder="e.g. 5"
              value={dropOffCap}
              onChange={(e) => setDropOffCap(e.target.value)}
              required
            />
            <div className="form-text">
              Maximum dogs checked in at the studio within a single 30-minute
              window.
            </div>
          </div>

          <div className="col-md-6">
            <label
              htmlFor="collectionCapInput"
              className="form-label fw-semibold"
            >
              Max collections per 30-minute slot
            </label>
            <input
              id="collectionCapInput"
              name="collection_cap"
              type="number"
              min="1"
              step="1"
              className="form-control"
              placeholder="e.g. 2"
              value={collectionCap}
              onChange={(e) => setCollectionCap(e.target.value)}
              required
            />
            <div className="form-text">
              Maximum dog pickups or collection runs handled within a single
              30-minute window.
            </div>
          </div>
        </div>

        <div className="table-responsive mb-4">
          <table className="table table-bordered align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th style={{ width: "22%" }}>Day</th>
                <th style={{ width: "26%" }}>Opening time</th>
                <th style={{ width: "26%" }}>Closing time</th>
                <th style={{ width: "26%" }}>Status / Action</th>
              </tr>
            </thead>
            <tbody>
              {days.map((day) => {
                const isOpen = Boolean(day.open_time && day.close_time);
                const isPartial =
                  Boolean(day.open_time) !== Boolean(day.close_time);

                return (
                  <tr key={day.day_of_week}>
                    <td className="fw-semibold">{day.label}</td>
                    <td>
                      <input
                        type="time"
                        aria-label={`${day.label} opening time`}
                        className="form-control"
                        value={day.open_time}
                        onChange={(e) =>
                          handleTimeChange(
                            day.day_of_week,
                            "open_time",
                            e.target.value,
                          )
                        }
                      />
                    </td>
                    <td>
                      <input
                        type="time"
                        aria-label={`${day.label} closing time`}
                        className="form-control"
                        value={day.close_time}
                        onChange={(e) =>
                          handleTimeChange(
                            day.day_of_week,
                            "close_time",
                            e.target.value,
                          )
                        }
                      />
                    </td>
                    <td>
                      <div className="d-flex align-items-center justify-content-between gap-2">
                        {isOpen ? (
                          <span className="badge text-bg-success">Open</span>
                        ) : isPartial ? (
                          <span className="badge text-bg-warning">
                            Incomplete (Closed)
                          </span>
                        ) : (
                          <span className="badge text-bg-secondary">
                            Closed
                          </span>
                        )}

                        {(day.open_time || day.close_time) && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => handleClearDay(day.day_of_week)}
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button type="submit" className="btn btn-dark" disabled={submitting}>
            {submitting ? "Saving & Generating Slots..." : "Save Opening Hours"}
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={handleReset}
            disabled={submitting}
          >
            Reset Form
          </button>
        </div>
      </form>
    </section>
  );
}

export default OpeningHours;
