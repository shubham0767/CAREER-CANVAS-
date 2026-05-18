import React, { useEffect, useState } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import "./Jobs.css";
import { toast } from "react-toastify";


function JobDetails() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [job, setJob] = useState(location.state || null);
  const [loading, setLoading] = useState(!job);
  const [alreadyApplied, setAlreadyApplied] = useState(false);

  const user = JSON.parse(localStorage.getItem("user"));
  const email = user?.email;

  // Fetch job details
  useEffect(() => {
    if (!job) {
      fetch(`http://localhost:5000/jobs/${id}`)
        .then(res => res.json())
        .then(data => setJob(data))
        .catch(err => console.error(err))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [id, job]);

  //Check if already applied (FIXED)
  useEffect(() => {
    if (!user?.id) return;

    fetch(`http://localhost:5000/applied-jobs?user_id=${user.id}`)
      .then(res => res.json())
      .then(data => {
        const applied = data.some(app => app.job_id === Number(id));
        setAlreadyApplied(applied);
      })
      .catch(err => console.error(err));
  }, [user?.id, id]);


  if (loading) return <p className="loading-text">Loading job details...</p>;
  if (!job) return <p className="loading-text">Job not found</p>;

  const postedDate = job.date_posted
    ? new Date(job.date_posted).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
    : "N/A";

  //Apply Job (CORRECT API)
  const applyJob = async () => {
    if (!email) {
      toast.warning("Please login to apply");
      navigate("/login");
      return;
    }

    if (alreadyApplied) return;

    try {
      const res = await fetch("http://localhost:5000/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ job_id: job.id, email }),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success("Job applied successfully 🎉");
        setAlreadyApplied(true); // 🔥 instant UI update
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      toast.error("Server error. Try again later");
    }
  };


  return (
    <div className="job-details-page fade-in">
      <div className="job-card">
        <h1 className="job-title">{job.job_title}</h1>

        <div className="job-meta">
          <span><strong>Company:</strong> {job.company}</span> |{" "}
          <span><strong>Posted:</strong> {postedDate}</span>
        </div>

        <div className="job-meta">
          <span><strong>Location:</strong> {job.location}</span> |{" "}
          <span><strong>Salary:</strong> {job.salary || "Not specified"}</span>
        </div>

        <h3>Description</h3>
        <p>{job.description || "No description available"}</p>

        <h3>Skills Required</h3>
        <p>{job.skills_required || "Not specified"}</p>

        <button
          className={`apply-btn ${alreadyApplied ? "applied" : ""}`}
          onClick={applyJob}
          disabled={alreadyApplied}
        >
          {alreadyApplied ? "✅ Already Applied" : "Apply Now"}
        </button>

        {alreadyApplied && (
          <p className="applied-info">
            You have already applied for this job.
          </p>
        )}
      </div>
    </div>
  );
}

export default JobDetails;
