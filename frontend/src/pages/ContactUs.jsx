// src/pages/ContactUs.jsx
import React, { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

function ContactUs() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await axios.post("http://localhost:5000/contact", formData);
      toast.success("Message sent successfully!");
      setFormData({
        name: "",
        email: "",
        subject: "",
        message: "",
      });
    } catch (error) {
      toast.error("Failed to send message");
    }
  };

  return (
    <div className="page">
      <div className="container">
        <h2>Contact Us</h2>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            name="name"
            placeholder="Your Name"
            value={formData.name}
            onChange={handleChange}
            required
          />

          <input
            type="email"
            name="email"
            placeholder="Your Email"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <input
            type="text"
            name="subject"
            placeholder="Subject"
            value={formData.subject}
            onChange={handleChange}
            required
          />

          <textarea
            name="message"
            placeholder="Your Message"
            rows="4"
            value={formData.message}
            onChange={handleChange}
            required
            style={{
              resize: "none",
              width: "100%",
              padding: "14px",
              borderRadius: "8px",
              border: "1px solid #ccc",
              fontSize: "15px",
              margin: "10px 0",
            }}
          />

          <button type="submit">Send Message</button>
        </form>

        <p>
          We’ll get back to you as soon as possible.
        </p>
      </div>
    </div>
  );
}

export default ContactUs;
