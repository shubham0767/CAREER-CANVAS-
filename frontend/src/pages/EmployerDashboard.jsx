import React from "react";
import { motion } from "framer-motion";
import "./Dashboard.css";
import { useNavigate } from "react-router-dom";

const EmployerDashboard = () => {
  const user = JSON.parse(localStorage.getItem("user"));
  const navigate = useNavigate();

  return (
    <motion.div
      className="dashboards"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.5 } }}
      key={window.location.pathname}
    >
      <h1>Welcome, {user?.name || "Employer"}</h1>

      <div className="dashboard-cards">
        <div className="dashboard-card">
          <h3>Post a Job</h3>
          <p>Create and publish job openings</p>
          <button onClick={() => navigate("/postjobs")}>
            ➕ Post New Job
          </button>
        </div>

        <div className="dashboard-card">
          <h3>Manage Jobs</h3>
          <p>View your posted jobs and applicants</p>
          <button onClick={() => navigate("/employer/jobs")}>
            📋 Manage Jobs
          </button>
        </div>

        <div>
          <button
            className="logout-btn"
            onClick={() => {
              localStorage.clear();
              window.location.href = "/";
            }}
          >
            Logout
          </button>
        </div>
      </div>
    </motion.div>
  );
};

export default EmployerDashboard;
