import { useEffect, useState, useCallback } from "react";
import { api } from "../api.js";
import UploadForm from "./UploadForm.jsx";
import PhotoCard from "./PhotoCard.jsx";

// Signed-in view: keyword search (5), upload (4), and the photo grid (2).
export default function PhotoGallery({ auth }) {
  const [photos, setPhotos] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [activeKeyword, setActiveKeyword] = useState("");
  const [error, setError] = useState("");

  const loadPhotos = useCallback((kw) => {
    api
      .listPhotos(kw)
      .then(setPhotos)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    loadPhotos("");
  }, [loadPhotos]);

  function handleSearch(e) {
    e.preventDefault();
    const kw = keyword.trim();
    setActiveKeyword(kw);
    loadPhotos(kw);
  }

  function clearSearch() {
    setKeyword("");
    setActiveKeyword("");
    loadPhotos("");
  }

  return (
    <div className="gallery">
      <UploadForm onUploaded={() => loadPhotos(activeKeyword)} />

      <div className="card">
        <form className="search-bar" onSubmit={handleSearch}>
          <input
            placeholder="Search photos by keyword…"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <button className="btn primary" type="submit">
            Search
          </button>
          {activeKeyword && (
            <button className="btn ghost" type="button" onClick={clearSearch}>
              Clear
            </button>
          )}
        </form>
        {activeKeyword && (
          <p className="muted">
            Showing photos matching keyword: <strong>{activeKeyword}</strong>
          </p>
        )}
      </div>

      {error && <p className="error">{error}</p>}

      {photos.length === 0 ? (
        <p className="muted empty">No photos to show.</p>
      ) : (
        <div className="photo-grid">
          {photos.map((photo) => (
            <PhotoCard
              key={photo.id}
              photo={photo}
              auth={auth}
              onUpdated={() => loadPhotos(activeKeyword)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
