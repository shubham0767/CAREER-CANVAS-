import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { getProfileCompletion } from "../utils/ProfileCompletion";
import "./Dashboard.css";

const container = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const UserDashboard = () => {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));
  const email = user?.email;

  const [profile, setProfile] = useState({});
  const [completion, setCompletion] = useState(0);

  useEffect(() => {
    if (!user) {
      navigate("/login");
    }
  }, [user, navigate]);

  useEffect(() => {
    if (!email) return;

    fetch(`http://localhost:5000/profile/completion?email=${email}`)
      .then(res => res.json())
      .then(data => setCompletion(data.completion || 0))
      .catch(err => console.error("Profile completion error:", err));
  }, [email]);

  useEffect(() => {
    if (!email) return;

    fetch(`http://localhost:5000/profile?email=${email}`)
      .then(res => res.json())
      .then(data => data && setProfile(data))
      .catch(err => console.error("Profile fetch error:", err));
  }, [email]);

  const utilCompletion = getProfileCompletion(profile);

  const handleNavigate = (path) => navigate(path);

  const handleLogout = () => {
    localStorage.clear();
    navigate("/");
  };

  if (!user) return null;

  return (
    <motion.div
      className="dashboards"
      variants={container}
      initial="hidden"
      animate="visible"
    >
      <h1>Welcome, {user.name}</h1>

      <div className="dashboard-cards">
        <div className="dashboard-card" onClick={() => handleNavigate("/jobs")}>
          <h3>Search Jobs</h3>
          <p>Find jobs based on skills & interests</p>
        </div>

        <div
          className="dashboard-card"
          onClick={() => handleNavigate("/applied-jobs")}
        >
          <h3>Applied Jobs</h3>
          <p>Track your job applications</p>
        </div>

        <div
          className="dashboard-card"
          onClick={() => handleNavigate("/profile")}
        >
          <h3>Profile</h3>
          <p>Update your resume & personal info</p>
        </div>
      </div>

      <button className="logout-btn" onClick={handleLogout}>
        Logout
      </button>
    </motion.div>
  );
};

export default UserDashboard;
