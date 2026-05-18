import React, { useEffect, useState } from "react";
import { getProfileCompletion } from "../utils/ProfileCompletion";
import { toast } from "react-toastify";
import "./Dashboard.css";

function Profile() {
  const user = JSON.parse(localStorage.getItem("user"));
  const email = user?.email;

  const [profile, setProfile] = useState({
    full_name: "",
    phone: "",
    location: "",
    skills: "",
    experience: "",
    education: "",
    resume: ""
  });

  const completion = getProfileCompletion(profile);

  useEffect(() => {
    if (!email) return;

    fetch(`http://localhost:5000/profile?email=${email}`)
      .then(res => res.json())
      .then(data => {
        if (data) {
          setProfile(prev => ({ ...prev, ...data }));
        }
      })
      .catch(err => console.error("Failed to fetch profile:", err));
  }, [email]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "phone" && !/^\d*$/.test(value)) return;

    setProfile({ ...profile, [name]: value });
  };

  const validateProfile = () => {
    if (!profile.full_name.trim()) {
      toast.error("Full Name is required");
      return false;
    }

    if (!profile.phone.trim()) {
      toast.error("Phone number is required");
      return false;
    }

    if (!/^\d{10}$/.test(profile.phone)) {
      toast.error("Phone number must be 10 digits");
      return false;
    }

    if (!profile.location.trim()) {
      toast.error("Location is required");
      return false;
    }

    if (!profile.skills.trim()) {
      toast.error("Skills are required");
      return false;
    }

    if (!profile.education.trim()) {
      toast.error("Education is required");
      return false;
    }

    return true;
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      toast.error("Only PDF files are allowed");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Resume must be under 2MB");
      return;
    }

    const formData = new FormData();
    formData.append("resume", file);
    formData.append("user_id", user.id);

    try {
      const res = await fetch("http://localhost:5000/upload-resume", {
        method: "POST",
        body: formData
      });

      const data = await res.json();

      if (res.ok) {
        setProfile(prev => ({ ...prev, resume: "uploaded" }));
        toast.success("✅ Resume uploaded successfully");
      } else {
        toast.error("❌ Failed to upload resume");
      }
    } catch (err) {
      console.error(err);
      toast.error("❌ Resume upload failed");
    }
  };

  const handleDeleteResume = async () => {
    try {
      const res = await fetch("http://localhost:5000/delete-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: user.id })
      });

      const data = await res.json();

      if (res.ok) {
        setProfile(prev => ({ ...prev, resume: "" }));
        toast.success("✅ Resume deleted successfully");
      } else {
        toast.error("❌ Failed to delete resume");
      }
    } catch (err) {
      console.error(err);
      toast.error("❌ Failed to delete resume");
    }
  };

  const saveProfile = async () => {
    if (!validateProfile()) return;

    try {
      const res = await fetch("http://localhost:5000/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...profile, email })
      });

      const data = await res.json();
      if (res.ok || data.message) toast.success(data.message);
    } catch (err) {
      console.error(err);
      toast.error("Failed to save profile");
    }
  };

  return (
    <div className="profile-page">
      <div className="profile-container">
        <h2 className="profile-title">My Profile</h2>

        <p className="profile-completion">
          Profile Completion: {completion}%
        </p>

        <div className="profile-card">
          <div className="profile-form">
            <input
              name="full_name"
              placeholder="Full Name"
              value={profile.full_name}
              onChange={handleChange}
            />
            <input
              name="phone"
              placeholder="Phone"
              maxLength="10"
              value={profile.phone}
              onChange={handleChange}
            />
            <input
              name="location"
              placeholder="Location"
              value={profile.location}
              onChange={handleChange}
            />
            <textarea
              name="skills"
              placeholder="Skills"
              value={profile.skills}
              onChange={handleChange}
            />
            <textarea
              name="experience"
              placeholder="Experience"
              value={profile.experience}
              onChange={handleChange}
            />
            <textarea
              name="education"
              placeholder="Education"
              value={profile.education}
              onChange={handleChange}
            />

            <div className="resume-upload-container">
              {profile.resume ? (
                <div className="resume-status">
                  <span className="resume-uploaded-message">
                    ✅ Resume Uploaded
                  </span>
                  <button
                    className="delete-resume-btn"
                    onClick={handleDeleteResume}
                  >
                    Delete
                  </button>
                </div>
              ) : (
                <>
                  <label
                    htmlFor="resume-upload"
                    className="resume-upload-label"
                  >
                    Upload Resume (PDF)
                  </label>
                  <input
                    id="resume-upload"
                    type="file"
                    accept=".pdf"
                    onChange={handleResumeUpload}
                    style={{ display: "none" }}
                  />
                </>
              )}
            </div>
          </div>

          <button className="profile-save-btn" onClick={saveProfile}>
            Save Profile
          </button>
        </div>
      </div>
    </div>
  );
}

export default Profile;
