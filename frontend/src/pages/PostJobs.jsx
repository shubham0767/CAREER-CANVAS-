import React, { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";

function PostJobs() {
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem("user"));

    const [formData, setFormData] = useState({
        job_title: "",
        company: "",
        category: "",
        location: "",
        description: "",
        salary: "",
        skills_required: "",
    });

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!user?.id) {
            toast.error("Please login as employer");
            return;
        }

        if (formData.job_title.trim().length < 3) {
            toast.error("Job title must be at least 3 characters");
            return;
        }

        if (formData.company.trim().length < 2) {
            toast.error("Company name is required");
            return;
        }

        if (!formData.category) {
            toast.error("Please select a category");
            return;
        }

        if (formData.description.trim().length < 20) {
            toast.error("Job description must be at least 20 characters");
            return;
        }

        if (formData.salary && isNaN(formData.salary)) {
            toast.error("Salary must be a number");
            return;
        }

        if (
            formData.skills_required &&
            formData.skills_required.trim().length < 3
        ) {
            toast.error("Skills must be at least 3 characters");
            return;
        }

        try {
            await axios.post("http://localhost:5000/job", {
                ...formData,
                user_id: user.id,
            });

            toast.success("Job posted successfully ✅");

            setFormData({
                job_title: "",
                company: "",
                category: "",
                location: "",
                description: "",
                salary: "",
                skills_required: "",
            });

            navigate("/jobs");
        } catch (error) {
            toast.error(
                error.response?.data?.message || "Failed to post job"
            );
        }
    };

    return (
        <div className="post-job-page">
            <div className="post-job-card">
                <h2>Post New Job</h2>

                <form onSubmit={handleSubmit} autoComplete="off">
                    <input
                        type="text"
                        name="job_title"
                        placeholder="Job Title"
                        value={formData.job_title}
                        onChange={handleChange}
                        required
                    />

                    <input
                        type="text"
                        name="company"
                        placeholder="Company Name"
                        value={formData.company}
                        onChange={handleChange}
                        required
                    />

                    <select
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        required
                    >
                        <option value="">Select Category</option>
                        <option value="IT">IT & Software</option>
                        <option value="Marketing">Marketing</option>
                        <option value="Finance">Finance</option>
                        <option value="Healthcare">Healthcare</option>
                        <option value="Education">Education</option>
                        <option value="Other">Other</option>
                    </select>

                    <input
                        type="text"
                        name="location"
                        placeholder="Location"
                        value={formData.location}
                        onChange={handleChange}
                    />

                    <textarea
                        className="full-width"
                        name="description"
                        placeholder="Job Description"
                        value={formData.description}
                        onChange={handleChange}
                        required
                        rows={5}
                    />

                    <input
                        type="text"
                        name="salary"
                        placeholder="Salary"
                        value={formData.salary}
                        onChange={handleChange}
                    />

                    <input
                        type="text"
                        name="skills_required"
                        placeholder="Skills Required"
                        value={formData.skills_required}
                        onChange={handleChange}
                    />

                    <button type="submit">Post Job</button>
                </form>
            </div>
        </div>
    );
}

export default PostJobs;
