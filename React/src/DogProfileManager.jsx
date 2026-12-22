import React, { useEffect, useState } from "react";
import { dogProfileManagerPost, getTemperamentTags } from "./ApiService";
import "./DogProfileManager.css";

const emptyVaccination = () => ({
  vaccine_name: "",
  expiry_date: "",
  file: null,
});

function DogProfileManager() {
  const [temperamentTags, setTemperamentTags] = useState([]);
  const [isLoadingTags, setIsLoadingTags] = useState(true);
  const [tagError, setTagError] = useState("");
  const [showTagDefinitions, setShowTagDefinitions] = useState(false);
  const [selectedTagIds, setSelectedTagIds] = useState([]);
  const [vaccinations, setVaccinations] = useState([emptyVaccination()]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    let isCurrent = true;

    async function loadTemperamentTags() {
      try {
        const data = await getTemperamentTags();

        if (isCurrent) {
          setTemperamentTags(data.tags || []);
          setTagError("");
        }
      } catch (error) {
        if (isCurrent) {
          setTagError(error.message || "Unable to load temperament tags.");
        }
      } finally {
        if (isCurrent) {
          setIsLoadingTags(false);
        }
      }
    }

    loadTemperamentTags();

    return () => {
      isCurrent = false;
    };
  }, []);

  function updateVaccination(index, field, value) {
    setVaccinations((previous) =>
      previous.map((record, recordIndex) =>
        recordIndex === index ? { ...record, [field]: value } : record,
      ),
    );
  }

  function toggleTag(tagId) {
    const normalizedId = String(tagId);

    setSelectedTagIds((previous) =>
      previous.includes(normalizedId)
        ? previous.filter((id) => id !== normalizedId)
        : [...previous, normalizedId],
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitMessage("");
    setSubmitError("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.set("temperament_tag_ids", JSON.stringify(selectedTagIds));

    const completedVaccinations = vaccinations
      .map((record) => ({
        vaccine_name: record.vaccine_name.trim(),
        expiry_date: record.expiry_date,
        file: record.file,
      }))
      .filter((record) => record.vaccine_name);

    if (completedVaccinations.length > 2) {
      setSubmitError("You can add up to two vaccination records.");
      return;
    }

    formData.set(
      "vaccinations",
      JSON.stringify(
        completedVaccinations.map(({ vaccine_name, expiry_date }) => ({
          vaccine_name,
          expiry_date,
        })),
      ),
    );

    completedVaccinations.forEach((record, index) => {
      if (record.file) {
        formData.append(`vaccination_file_${index}`, record.file);
      }
    });

    const dogImage = formData.get("image");
    if (dogImage instanceof File && dogImage.size === 0) {
      formData.delete("image");
    }

    try {
      setIsSubmitting(true);

      const result = await dogProfileManagerPost(formData);
      setSubmitMessage(result.message || "Dog profile created successfully.");

      form.reset();
      setSelectedTagIds([]);
      setVaccinations([emptyVaccination()]);
      setShowTagDefinitions(false);
    } catch (error) {
      setSubmitError(error.message || "Unable to create the dog profile.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="customer-panel-card dog-profile-manager">
      <header className="customer-panel-header">
        <span className="customer-panel-eyebrow">Customer Workspace</span>
        <h1 className="customer-panel-title">Create a Dog Profile</h1>
        <p className="customer-panel-subtitle">
          Enter your dog’s details, care information, and optional vaccination
          records.
        </p>
      </header>

      <form className="dog-profile-form" onSubmit={handleSubmit}>
        <div className="dog-profile-form-grid">
          <label className="dog-profile-field">
            <span>Dog name</span>
            <input name="name" type="text" maxLength="100" required />
          </label>

          <label className="dog-profile-field">
            <span>Breed</span>
            <input name="breed" type="text" maxLength="120" required />
          </label>

          <label className="dog-profile-field">
            <span>Date of birth</span>
            <input name="date_of_birth" type="date" />
          </label>

          <label className="dog-profile-field">
            <span>Weight (kg)</span>
            <input
              name="weight_kg"
              type="number"
              min="0"
              max="999.99"
              step="0.01"
            />
          </label>

          <label className="dog-profile-field dog-profile-field-wide">
            <span>Dog photo (JPG, PNG, or WebP; max 2 MB)</span>
            <input
              name="image"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            />
          </label>
        </div>

        <fieldset className="dog-profile-options">
          <legend>Size</legend>
          <div className="dog-profile-choice-list">
            {["XS", "Small", "Medium", "Large", "Giant"].map((size) => (
              <label className="dog-profile-choice" key={size}>
                <input name="size" type="radio" value={size} required />
                <span>{size}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="dog-profile-options">
          <legend>Sex</legend>
          <div className="dog-profile-choice-list">
            {["Male", "Female"].map((sex) => (
              <label className="dog-profile-choice" key={sex}>
                <input name="sex" type="radio" value={sex} required />
                <span>{sex}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="dog-profile-options">
          <legend>Coat type</legend>
          <div className="dog-profile-choice-list">
            {[
              "Short",
              "Double Coat",
              "Curly",
              "Long",
              "Wire",
              "Hairless",
              "Mixed",
              "Other",
            ].map((coat) => (
              <label className="dog-profile-choice" key={coat}>
                <input name="coat_type" type="radio" value={coat} required />
                <span>{coat}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="dog-profile-notes-grid">
          <label className="dog-profile-field">
            <span>Temperament notes</span>
            <textarea name="temperament_note" maxLength="255" rows="4" />
          </label>

          <label className="dog-profile-field">
            <span>Care notes</span>
            <textarea name="care_notes" rows="4" />
          </label>
        </div>

        <fieldset className="dog-profile-temperament">
          <legend>Temperament tags</legend>
          <p className="dog-profile-help">
            Select any tags that describe your dog.
          </p>

          {isLoadingTags && (
            <p className="dog-profile-status" role="status">
              Loading temperament tags…
            </p>
          )}

          {!isLoadingTags && tagError && (
            <p className="dog-profile-error" role="alert">
              {tagError}
            </p>
          )}

          {!isLoadingTags && !tagError && temperamentTags.length === 0 && (
            <p className="dog-profile-status">
              No temperament tags are available.
            </p>
          )}

          {!isLoadingTags && !tagError && temperamentTags.length > 0 && (
            <>
              <div
                className="dog-profile-tag-list"
                aria-label="Select temperament tags"
              >
                {temperamentTags.map((tag) => {
                  const isSelected = selectedTagIds.includes(String(tag.id));

                  return (
                    <label
                      className={`dog-profile-tag-choice${
                        isSelected ? " is-selected" : ""
                      }`}
                      key={tag.id}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleTag(tag.id)}
                      />
                      <span className="dog-profile-tag">{tag.label}</span>
                    </label>
                  );
                })}
              </div>

              <button
                type="button"
                className="dog-profile-definitions-toggle"
                aria-expanded={showTagDefinitions}
                aria-controls="dog-profile-tag-definitions"
                onClick={() => setShowTagDefinitions((previous) => !previous)}
              >
                {showTagDefinitions
                  ? "Hide all tag definitions"
                  : "Show all tag definitions"}
              </button>

              {showTagDefinitions && (
                <dl
                  id="dog-profile-tag-definitions"
                  className="dog-profile-tag-definitions"
                >
                  {temperamentTags.map((tag) => (
                    <div className="dog-profile-tag-definition" key={tag.id}>
                      <dt>{tag.label}</dt>
                      <dd>
                        {tag.description || "No description is available."}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </>
          )}
        </fieldset>

        <fieldset className="dog-profile-temperament">
          <legend>Vaccination records (optional, up to two)</legend>
          <p className="dog-profile-help">
            Add a vaccine name and, optionally, its expiry date and a supporting
            file.
          </p>

          {vaccinations.map((record, index) => (
            <div className="dog-profile-vaccination" key={index}>
              <label className="dog-profile-field">
                <span>Vaccine name {index + 1}</span>
                <input
                  type="text"
                  maxLength="100"
                  value={record.vaccine_name}
                  onChange={(event) =>
                    updateVaccination(index, "vaccine_name", event.target.value)
                  }
                  placeholder="Leave blank to skip this record"
                />
              </label>

              <label className="dog-profile-field">
                <span>Expiry date</span>
                <input
                  type="date"
                  value={record.expiry_date}
                  onChange={(event) =>
                    updateVaccination(index, "expiry_date", event.target.value)
                  }
                />
              </label>

              <label className="dog-profile-field">
                <span>Vaccination file (optional)</span>
                <input
                  type="file"
                  onChange={(event) =>
                    updateVaccination(
                      index,
                      "file",
                      event.target.files?.[0] || null,
                    )
                  }
                />
              </label>
            </div>
          ))}

          {vaccinations.length < 2 && (
            <button
              type="button"
              className="dog-profile-definitions-toggle"
              onClick={() =>
                setVaccinations((previous) => [...previous, emptyVaccination()])
              }
            >
              Add another vaccination record
            </button>
          )}
        </fieldset>

        {submitError && (
          <p className="dog-profile-error" role="alert">
            {submitError}
          </p>
        )}

        {submitMessage && (
          <p className="dog-profile-success" role="status">
            {submitMessage}
          </p>
        )}

        <button
          className="dog-profile-submit"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Saving profile…" : "Create dog profile"}
        </button>
      </form>
    </section>
  );
}

export default DogProfileManager;
