"use client";

import { useState } from "react";

export default function SettingsPage() {
  const [institutionName, setInstitutionName] = useState("");
  const [saved, setSaved] = useState(false);

  return (
    <main style={{ padding: 24, maxWidth: 480 }}>
      <h1>Settings</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSaved(true);
        }}
      >
        <label htmlFor="institutionName">Institution name</label>
        <div>
          <input
            id="institutionName"
            value={institutionName}
            onChange={(event) => setInstitutionName(event.target.value)}
          />
        </div>
        <button type="submit">Save</button>
      </form>
      {saved ? <p>Saved</p> : null}
    </main>
  );
}
