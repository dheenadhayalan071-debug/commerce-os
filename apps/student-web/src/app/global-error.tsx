"use client";

/**
 * Last-resort boundary: replaces the root layout, so it must ship its own
 * <html>/<body> and cannot rely on global CSS classes that live in layout.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#faf7f0", color: "#13211b", fontFamily: "system-ui, sans-serif" }}>
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div style={{ maxWidth: 420, textAlign: "center" }}>
            <div
              style={{
                width: 48,
                height: 48,
                margin: "0 auto 16px",
                borderRadius: 16,
                background: "#0b5d46",
                color: "#faf7f0",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 22,
                fontWeight: 600,
              }}
            >
              A
            </div>
            <h1 style={{ fontSize: 20, fontWeight: 600, margin: "0 0 8px" }}>ArthaClass could not start</h1>
            <p style={{ fontSize: 13, lineHeight: 1.6, color: "#5f6b64", margin: "0 0 20px" }}>
              The app failed to load. Your study data is stored separately and is not affected.
            </p>
            <button
              onClick={reset}
              style={{
                background: "#0b5d46",
                color: "#fff",
                border: 0,
                borderRadius: 12,
                padding: "10px 18px",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Reload the app
            </button>
            {error.digest && <p style={{ fontSize: 10, color: "#5f6b64", marginTop: 14 }}>ref: {error.digest}</p>}
          </div>
        </div>
      </body>
    </html>
  );
}
