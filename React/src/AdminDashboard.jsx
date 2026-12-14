import React from "react";
import AdminAddProducts from "./AdminAddProducts";

function AdminDashboard() {
  return (
    <div className="container mt-4">
      <div className="row">
        <div className="col-12 col-md-11 col-lg-8 mx-auto d-flex flex-column">
          <AdminAddProducts />
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;