import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./App.css";

function Home() {
  const [search, setSearch] = useState("");
  const [clickCount, setClickCount] = useState(0);
  const [adminMode, setAdminMode] = useState(false);

  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user"));
  const isAdminLoggedIn = localStorage.getItem("adminLoggedIn") === "true";

  const handleSearch = (e) => {
    if (e) e.preventDefault();
    if (search.trim()) {
      navigate(`/jobs?search=${encodeURIComponent(search)}`);
    }
  };

  const handleCategoryClick = (category) => {
    const query = new URLSearchParams({ category }).toString();
    navigate(`/jobs?${query}`);
  };

  const handleAdminLogout = () => {
    localStorage.removeItem("adminLoggedIn");
    navigate("/");
  };

  const handleBrandClick = () => {
    const newCount = clickCount + 1;
    setClickCount(newCount);

    if (newCount === 5) {
      setAdminMode(true);

      setTimeout(() => {
        navigate("/admin/login");
        setAdminMode(false);
        setClickCount(0);
      }, 1000);
    }

    setTimeout(() => {
      setClickCount(0);
    }, 2000);
  };

  return (
    <>
      <div className="overlay"></div>

      <div className="content">
        <div className="top-bar">
          <div
            className="brand"
            style={{ cursor: "pointer" }}
            onClick={handleBrandClick}
          >
            The Career Canvas
          </div>

          <div className="nav-links">
            <Link to="/about">About Us</Link>
            <Link to="/contact">Contact Us</Link>

            {!user && !isAdminLoggedIn && (
              <>
                <Link to="/login">Login</Link>
              </>
            )}

            {user && (
              <Link
                to={
                  user.role === "employer"
                    ? "/employer-dashboard"
                    : "/user-dashboard"
                }
              >
                Dashboard
              </Link>
            )}

            {isAdminLoggedIn && <Link to="/admin">Admin Portal</Link>}

            {isAdminLoggedIn && (
              <button onClick={handleAdminLogout}>
                Logout
              </button>
            )}
          </div>
        </div>

        {adminMode && (
          <div className="admin-toast">
            Admin access mode
          </div>
        )}

        <h1>Find Your Dream Job</h1>

        <form className="search-container" onSubmit={handleSearch}>
          <input
            type="text"
            placeholder="Search jobs, skills, or companies..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit">Search</button>
        </form>

        <div className="categories">
          <h2>Job Categories</h2>
          <div className="category-list">
            {["IT", "Marketing", "Finance", "Healthcare", "Education"].map(
              (cat) => (
                <div
                  key={cat}
                  className="category"
                  onClick={() => handleCategoryClick(cat)}
                >
                  {cat} {cat === "IT" ? "& Software" : ""}
                </div>
              )
            )}
          </div>
        </div>
      </div>

      <footer>
        <p>© 2025 The Career Canvas. All rights reserved.</p>
      </footer>
    </>
  );
}

export default Home;