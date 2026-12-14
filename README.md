Project: Dog Studio — Grooming & Daycare Management Web Application

Purpose & Overview

Dog Studio is a full-stack web application designed for a local dog grooming and daycare studio, built as a focused practice project to model multi-entity relational data, rule-driven workflows, and interactive staff operations.

The application enables pet owners to manage profiles for multiple dogs with distinct care requirements and receive automated prompts for recurring grooming or daycare bookings, while providing staff with a drag-and-drop daily operational board to manage check-ins, kennel assignments, and grooming station workflows in real time.

Technology Stack

• Frontend: React, CSS, Bootstrap
• Design & Visual Assets: Affinity Designer
• Backend: PHP
• Database: MySQL

System Architecture & Roles

• Public & Owner Portal: Allows prospective clients to view studio services and allows registered owners to manage multi-pet profiles, respond to recurring booking prompts, and request appointments.
• Staff Operations Dashboard: Provides staff with a live daily kennel and grooming board, rule-based safety and care alerts, and schedule management tools.
Core Features

1. Multi-Pet Profiles & Care Rules Engine

   • Household accounts supporting multiple dogs per owner, each with distinct breed, size, coat type, vaccination records, and temperament attributes.
   • Automated rule checks that surface warnings or handling requirements during booking and check-in—such as expired vaccinations, solo-kennel requirements for reactive dogs, or coat-specific grooming add-ons and durations.

2. Automated Recurring-Booking Prompts

   • Tracks each dog's grooming and daycare cadence based on completed visits and service intervals.
   • Generates timely recurring-booking prompts for owners when their dog's next session is approaching or overdue, enabling one-click rebooking with pre-filled pet and service preferences, alongside a staff follow-up view.

3. Drag-and-Drop Daily Kennel & Grooming Board

   • Visual daily operational board organized into workflow zones (Unassigned/Arrived, Kennel/Daycare Bays, Bath & Drying Stations, Styling Tables, and Ready for Pickup).
   • Interactive dog cards displaying service details, temperament badges, and active rule alerts.
   • Drag-and-drop movement across zones with instant state updates and rule validation (such as alerting staff if a solo-only dog is moved into a shared group bay).

4. Supporting Booking & Service Scaffolding

   • Lightweight service and add-on catalogue, basic appointment creation/check-in workflow, and seeded studio data to support end-to-end testing of the core features.
