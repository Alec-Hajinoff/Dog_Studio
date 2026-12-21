import React, { useEffect, useState } from "react";
import { getTemperamentTags } from "./ApiService";
import "./DogProfileManager.css";

function DogProfileManager() {
  const [temperamentTags, setTemperamentTags] = useState([]);
  const [isLoadingTags, setIsLoadingTags] = useState(true);
  const [tagError, setTagError] = useState("");

  const [showTagDefinitions, setShowTagDefinitions] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    async function loadTemperamentTags() {
      try {
        const data = await getTemperamentTags();

        if (isCurrent) {
          setTemperamentTags(data.tags);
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

  return (
    <section className="customer-panel-card dog-profile-manager">
      <header className="customer-panel-header">
        <span className="customer-panel-eyebrow">Customer Workspace</span>
        <h1 className="customer-panel-title">Create a Dog Profile</h1>
        <p className="customer-panel-subtitle">
          Enter your dog’s details and care information.
        </p>
      </header>

      <form className="dog-profile-form">
        <div className="dog-profile-form-grid">
          <label className="dog-profile-field">
            <span>Dog name</span>
            <input name="name" type="text" autoComplete="off" />
          </label>

          <label className="dog-profile-field">
            <span>Breed</span>
            <input name="breed" type="text" autoComplete="off" />
          </label>

          <label className="dog-profile-field">
            <span>Date of birth</span>
            <input name="date_of_birth" type="date" />
          </label>

          <label className="dog-profile-field">
            <span>Weight</span>
            <input name="weight" type="number" min="0" step="0.1" />
          </label>
        </div>

        <fieldset className="dog-profile-temperament">
          <legend>Temperament</legend>
          <p className="dog-profile-help">
            Available temperament tags are shown below.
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
                aria-label="Temperament tags"
              >
                {temperamentTags.map((tag) => (
                  <span className="dog-profile-tag" key={tag.id}>
                    {tag.label}
                  </span>
                ))}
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
      </form>
    </section>
  );
}

export default DogProfileManager;
