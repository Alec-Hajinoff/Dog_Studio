Bridal Boutique — Executive Summary

Overview & Core Feature

Bridal Boutique is a full-stack e-commerce and virtual fitting room web application built as a practice project for a wedding dress shop. Its primary feature allows prospective customers to browse a curated catalog of wedding gowns, upload a personal photo, and generate a realistic AI-powered virtual try-on preview showing how a selected dress looks on them before booking an appointment or making a purchase.

Tech Stack & External AI Service

• Frontend: React, CSS, Bootstrap (responsive storefront, catalog browsing, image upload UI, and try-on preview gallery).
• Backend: PHP (REST endpoints, session/rate-limit handling, image validation, and secure server-side API proxying).
• Database: MySQL (stores dress catalog metadata, user/session records, uploaded image paths, try-on job statuses, and generated output URLs).
• External AI API: FASHN AI (fashn.ai), selected over general-purpose multimodal models for specialist garment-transfer accuracy on complex bridal fabrics, silhouettes, and lace details.

General Data Flow

1. Selection & Upload: The user selects a wedding dress from the React catalog (which references a stored garment image) and uploads their own photo through the UI.
2. Backend Processing: React sends the user's photo and selected dress_id to a PHP endpoint, which validates/resizes the image, logs a pending try-on record in MySQL, and securely dispatches both the user photo and catalog garment image to the FASHN AI Virtual Try-On API using server-side credentials.
3. Async Resolution & Delivery: PHP handles the asynchronous generation lifecycle (polling FASHN's status endpoint or receiving a webhook), saves the resulting try-on image path and completed status to MySQL, and returns the final image to React for display in the user's fitting room view.
