import React, { useEffect, useState } from "react";
import axios from "axios";
import "./register.css";

function About() {
  const [countJobs, setCountJobs] = useState(0);
  const [countEmployers, setCountEmployers] = useState(0);
  const [countUsers, setCountUsers] = useState(0);

  const animateCounter = (target, setter) => {
    let start = 0;
    const increment = Math.ceil(target / 50); 
    const interval = setInterval(() => {
      start += increment;
      if (start >= target) {
        setter(target);
        clearInterval(interval);
      } else {
        setter(start);
      }
    }, 20);
  };

  useEffect(() => {
    const fetchStats = () => {
      axios
        .get("http://localhost:5000/stats")
        .then((res) => {
          const { total_jobs, total_employers, total_users } = res.data;

          animateCounter(total_jobs, setCountJobs);
          animateCounter(total_employers, setCountEmployers);
          animateCounter(total_users, setCountUsers);
        })
        .catch((err) => {
          console.error("Error fetching stats:", err);
        });
    };

    fetchStats();

    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="about-page">

      <div className="about-section fade-in">
        <h1>About The Career Canvas</h1>

        <p className="intro">
          The Career Canvas is a modern job portal designed to bridge the gap
          between talented job seekers and leading employers.
        </p>

        📊 Live Statistics Section
        <div className="stats">
          <div className="stat-box">
            <h2>{countJobs}+</h2>
            <p>Approved Jobs</p>
          </div>

          <div className="stat-box">
            <h2>{countEmployers}+</h2>
            <p>Employers</p>
          </div>

          <div className="stat-box">
            <h2>{countUsers}+</h2>
            <p>Registered Users</p>
          </div>
        </div>

        <div className="about-grid">

          <div className="about-card fade-in">
            <h2>🎯 Our Mission</h2>
            <p>
              Simplify recruitment with a secure and verified job approval system.
            </p>
          </div>

          <div className="about-card fade-in">
            <h2>🚀 What We Offer</h2>
            <ul>
              <li>Verified Job Listings</li>
              <li>Admin Approval Workflow</li>
              <li>Secure Authentication</li>
              <li>Interactive UI</li>
            </ul>
          </div>

          <div className="about-card fade-in">
            <h2>💼 For Job Seekers</h2>
            <p>
              Explore opportunities across industries with a clean and responsive design.
            </p>
          </div>

          <div className="about-card fade-in">
            <h2>🏢 For Employers</h2>
            <p>
              Post openings securely with structured admin moderation.
            </p>
          </div>

        </div>
      </div>

      <footer className="footer">
        © 2025 The Career Canvas. All rights reserved.
      </footer>

    </div>
  );
}

export default About;