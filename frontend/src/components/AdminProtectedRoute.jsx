// src/components/AdminProtectedRoute.jsx
import React from "react";
import { Navigate } from "react-router-dom";

const AdminProtectedRoute = ({ children }) => {
  // ✅ Check if admin info exists in localStorage
  const admin = localStorage.getItem("admin");

  if (!admin) {
    // redirect to admin login if not logged in
    return <Navigate to="/admin/login" replace />;
  }

  // render children if admin is logged in
  return children;
};

export default AdminProtectedRoute;
