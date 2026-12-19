import React, { useState } from "react";
import { servicesManager } from "./ApiService";
import "./ServicesManager.css";

const INITIAL_FORM_STATE = {
  service_title: "",
  description: "",
  price: "",
  duration_minutes: "",
  capacity_per_day: "",
};

function ServicesManager() {
  const [formData, setFormData] = useState(INITIAL_FORM_STATE);
  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState({ type: "", text: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }

    if (statusMessage.text) {
      setStatusMessage({ type: "", text: "" });
    }
  };

  const validateForm = () => {
    const newErrors = {};

    const trimmedTitle = formData.service_title.trim();
    const trimmedDescription = formData.description.trim();

    if (!trimmedTitle) {
      newErrors.service_title = "Service title is required.";
    } else if (trimmedTitle.length > 255) {
      newErrors.service_title =
        "Service title must be 255 characters or fewer.";
    }

    if (!trimmedDescription) {
      newErrors.description = "Description is required.";
    }

    if (formData.price === "" || formData.price === null) {
      newErrors.price = "Price is required.";
    } else {
      const parsedPrice = Number(formData.price);
      if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
        newErrors.price = "Enter a valid non-negative price.";
      }
    }

    if (
      formData.duration_minutes === "" ||
      formData.duration_minutes === null
    ) {
      newErrors.duration_minutes = "Duration (in minutes) is required.";
    } else {
      const parsedDuration = Number(formData.duration_minutes);
      if (!Number.isInteger(parsedDuration) || parsedDuration <= 0) {
        newErrors.duration_minutes =
          "Enter a whole number of minutes greater than 0.";
      }
    }

    if (
      formData.capacity_per_day === "" ||
      formData.capacity_per_day === null
    ) {
      newErrors.capacity_per_day = "Daily capacity is required.";
    } else {
      const parsedCapacity = Number(formData.capacity_per_day);
      if (!Number.isInteger(parsedCapacity) || parsedCapacity <= 0) {
        newErrors.capacity_per_day =
          "Enter a whole number of slots greater than 0.";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleReset = () => {
    setFormData(INITIAL_FORM_STATE);
    setErrors({});
    setStatusMessage({ type: "", text: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      setStatusMessage({
        type: "error",
        text: "Please complete all required fields with valid values.",
      });
      return;
    }

    const payload = {
      service_title: formData.service_title.trim(),
      description: formData.description.trim(),
      price: Number(Number(formData.price).toFixed(2)),
      duration_minutes: parseInt(formData.duration_minutes, 10),
      capacity_per_day: parseInt(formData.capacity_per_day, 10),
    };

    setIsSubmitting(true);
    setStatusMessage({ type: "", text: "" });

    try {
      const result = await servicesManager(payload);

      if (result && result.success === false) {
        setStatusMessage({
          type: "error",
          text:
            result.message || "Could not save the service. Please try again.",
        });
      } else {
        setStatusMessage({
          type: "success",
          text:
            result?.message ||
            `"${payload.service_title}" has been added to your services.`,
        });
        setFormData(INITIAL_FORM_STATE);
        setErrors({});
      }
    } catch (error) {
      setStatusMessage({
        type: "error",
        text: error.message || "An error occurred while saving the service.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="admin-panel-card services-manager">
      <div className="admin-panel-header">
        <span className="admin-panel-eyebrow">Studio Setup</span>
        <h1 className="admin-panel-title">Services &amp; Pricing</h1>
        <p className="admin-panel-subtitle">
          Add grooming and daycare services, including base pricing, session
          durations, and daily booking limits.
        </p>
      </div>

      {statusMessage.text && (
        <div
          className={`services-alert ${
            statusMessage.type === "success"
              ? "services-alert-success"
              : "services-alert-error"
          }`}
          role="alert"
        >
          {statusMessage.text}
        </div>
      )}

      <form className="services-form" onSubmit={handleSubmit} noValidate>
        <div className="services-field">
          <label htmlFor="service_title" className="services-label">
            Service Title <span className="services-required">*</span>
          </label>
          <input
            type="text"
            id="service_title"
            name="service_title"
            className={`services-input ${
              errors.service_title ? "is-invalid" : ""
            }`}
            placeholder="e.g., Full Grooming & Bath"
            maxLength={255}
            value={formData.service_title}
            onChange={handleChange}
            disabled={isSubmitting}
            required
          />
          {errors.service_title && (
            <span className="services-error-text">{errors.service_title}</span>
          )}
        </div>

        <div className="services-field">
          <label htmlFor="description" className="services-label">
            Description <span className="services-required">*</span>
          </label>
          <textarea
            id="description"
            name="description"
            rows={4}
            className={`services-textarea ${
              errors.description ? "is-invalid" : ""
            }`}
            placeholder="Describe what is included in this service, coat suitability, or care notes."
            value={formData.description}
            onChange={handleChange}
            disabled={isSubmitting}
            required
          />
          {errors.description && (
            <span className="services-error-text">{errors.description}</span>
          )}
        </div>

        <div className="services-grid-three">
          <div className="services-field">
            <label htmlFor="price" className="services-label">
              Price (£) <span className="services-required">*</span>
            </label>
            <input
              type="number"
              id="price"
              name="price"
              className={`services-input ${errors.price ? "is-invalid" : ""}`}
              placeholder="0.00"
              step="0.01"
              min="0"
              value={formData.price}
              onChange={handleChange}
              disabled={isSubmitting}
              required
            />
            {errors.price && (
              <span className="services-error-text">{errors.price}</span>
            )}
          </div>

          <div className="services-field">
            <label htmlFor="duration_minutes" className="services-label">
              Duration (minutes) <span className="services-required">*</span>
            </label>
            <input
              type="number"
              id="duration_minutes"
              name="duration_minutes"
              className={`services-input ${
                errors.duration_minutes ? "is-invalid" : ""
              }`}
              placeholder="e.g., 60"
              step="1"
              min="1"
              value={formData.duration_minutes}
              onChange={handleChange}
              disabled={isSubmitting}
              required
            />
            {errors.duration_minutes && (
              <span className="services-error-text">
                {errors.duration_minutes}
              </span>
            )}
          </div>

          <div className="services-field">
            <label htmlFor="capacity_per_day" className="services-label">
              Capacity per Day <span className="services-required">*</span>
            </label>
            <input
              type="number"
              id="capacity_per_day"
              name="capacity_per_day"
              className={`services-input ${
                errors.capacity_per_day ? "is-invalid" : ""
              }`}
              placeholder="e.g., 8"
              step="1"
              min="1"
              value={formData.capacity_per_day}
              onChange={handleChange}
              disabled={isSubmitting}
              required
            />
            {errors.capacity_per_day && (
              <span className="services-error-text">
                {errors.capacity_per_day}
              </span>
            )}
          </div>
        </div>

        <div className="services-actions">
          <button
            type="button"
            className="btn-secondary-custom services-btn"
            onClick={handleReset}
            disabled={isSubmitting}
          >
            Clear Form
          </button>
          <button
            type="submit"
            className="btn-primary-custom services-btn"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving Service..." : "Save Service"}
          </button>
        </div>
      </form>
    </section>
  );
}

export default ServicesManager;
