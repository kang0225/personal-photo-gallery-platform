import { useState, useRef } from "react";
import { api } from "../api.js";

// Upload a photo with a description and keywords (requirement 4).
export default function UploadForm({ onUploaded }) {
  const [description, setDescription] = useState("");
  const [keywords, setKeywords] = useState("");
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const fileRef = useRef(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError("Please choose an image to upload.");
      return;
    }
    const formData = new FormData();
    formData.append("image", file);
    formData.append("description", description);
    formData.append("keywords", keywords);

    try {
      await api.uploadPhoto(formData);
      setDescription("");
      setKeywords("");
      if (fileRef.current) fileRef.current.value = "";
      setOpen(false);
      onUploaded();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!open) {
    return (
      <div className="card upload-cta">
        <button className="btn primary" onClick={() => setOpen(true)}>
          + Upload a photo
        </button>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>Upload a photo</h2>
      <form className="form" onSubmit={handleSubmit}>
        <label>
          Image
          <input type="file" accept="image/*" ref={fileRef} required />
        </label>
        <label>
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="Describe your photo…"
          />
        </label>
        <label>
          Keywords (comma separated)
          <input
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="e.g. sunset, beach, travel"
          />
        </label>

        {error && <p className="error">{error}</p>}

        <div className="form-actions">
          <button className="btn primary" type="submit">
            Upload
          </button>
          <button className="btn ghost" type="button" onClick={() => setOpen(false)}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
