import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./Jobs.css";

function Jobs() {
  const location = useLocation();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  const searchParams = new URLSearchParams(location.search);
  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "";

  useEffect(() => {
    const fetchJobs = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();

        if (search) params.append("search", search);
        if (category) params.append("category", category);

        const url =
          params.toString().length > 0
            ? `http://localhost:5000/jobs?${params.toString()}`
            : `http://localhost:5000/jobs`;

        const res = await fetch(url);
        const data = await res.json();

        console.log("Jobs API response:", data); 

        setJobs(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Error fetching jobs:", err);
      }
      setLoading(false);
    };


    fetchJobs();
  }, [search, category]);

  if (loading) return <p className="page-message">Loading jobs...</p>;

  return (
    <div className="jobs-page-container">
      <h2>{category || "All"} Jobs ({jobs.length})</h2>

      <div className="job-grid">
        {jobs.length === 0 && <p>No jobs found</p>}

        {jobs.map((job) => (
          <div className="job-card" key={job.id}>
            <h3>{job.job_title}</h3>
            <p className="company-name">{job.company}</p>

            <div className="job-details">
              <span>📍 {job.location}</span>
              <span>📁 {job.category}</span>
            </div>

            <button
              className="details-btn"
              onClick={() => navigate(`/jobs/${job.id}`, { state: job })}
            >
              View Details
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Jobs;
