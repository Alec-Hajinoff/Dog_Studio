import React, { useEffect, useState } from "react";
import { adminAddProducts } from "./ApiService";
import "./AdminAddProducts.css";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

function AdminAddProducts({ onProductAdded }) {
  const [form, setForm] = useState({
    name: "",
    price: "",
    image: null,
  });
  const [imagePreview, setImagePreview] = useState("");
  const [status, setStatus] = useState({ type: "", message: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!form.image) {
      setImagePreview("");
      return undefined;
    }

    const previewUrl = URL.createObjectURL(form.image);
    setImagePreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [form.image]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const updateImage = (event) => {
    const image = event.target.files?.[0] ?? null;
    setStatus({ type: "", message: "" });

    if (!image) {
      setForm((current) => ({ ...current, image: null }));
      return;
    }

    if (!ACCEPTED_IMAGE_TYPES.includes(image.type)) {
      setStatus({
        type: "error",
        message: "Choose a PNG, JPG, or WebP image.",
      });
      event.target.value = "";
      return;
    }

    if (image.size > MAX_IMAGE_BYTES) {
      setStatus({
        type: "error",
        message: "The image must be smaller than 2 MB.",
      });
      event.target.value = "";
      return;
    }

    setForm((current) => ({ ...current, image }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus({ type: "", message: "" });

    if (form.image && form.image.size > MAX_IMAGE_BYTES) {
      setStatus({
        type: "error",
        message: "The image must be smaller than 2 MB.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await adminAddProducts(form);

      if (!result.success) {
        throw new Error(result.message || "Product could not be added.");
      }

      await onProductAdded?.();

      setForm({
        name: "",
        price: "",
        image: null,
      });
      event.target.reset();
      setStatus({ type: "success", message: "Product added successfully." });
    } catch (error) {
      setStatus({
        type: "error",
        message: error.message || "Unable to add product.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      className="admin-add-products"
      aria-labelledby="add-product-heading"
    >
      <h2 id="add-product-heading">Add a product to your shop</h2>

      <form onSubmit={handleSubmit} encType="multipart/form-data">
        <div className="admin-add-products__field">
          <label htmlFor="product-name">Product name</label>
          <input
            id="product-name"
            name="name"
            type="text"
            maxLength="255"
            value={form.name}
            onChange={updateField}
            required
          />
        </div>

        <div className="admin-add-products__field">
          <label htmlFor="product-price">Price (£)</label>
          <input
            id="product-price"
            name="price"
            type="number"
            min="0.01"
            max="99999999.99"
            step="0.01"
            value={form.price}
            onChange={updateField}
            required
          />
        </div>

        <div className="admin-add-products__field">
          <label htmlFor="product-image">Product image</label>
          <input
            id="product-image"
            name="image"
            type="file"
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            onChange={updateImage}
          />
          <p className="product-image-guidelines">
            <strong>Product image guidelines:</strong> Supported formats: JPG,
            PNG or WebP *** Maximum file size: 2 MB
          </p>
          {imagePreview && (
            <img
              className="admin-add-products__preview"
              src={imagePreview}
              alt="Preview of the selected product"
            />
          )}
        </div>

        {status.message && (
          <p
            className={`admin-add-products__message admin-add-products__message--${status.type}`}
            role={status.type === "error" ? "alert" : "status"}
          >
            {status.message}
          </p>
        )}

        <button
          className="admin-add-products__submit"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Adding product…" : "Add product"}
        </button>
      </form>
    </section>
  );
}

export default AdminAddProducts;
