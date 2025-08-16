// frontend/src/App.tsx (updated with real API calls)
import { useState } from "react";

interface ShortenedUrl {
  id: number;
  originalUrl: string;
  shortCode: string;
  shortUrl: string;
  createdAt: string;
}

function App() {
  const [url, setUrl] = useState("");
  const [shortenedUrl, setShortenedUrl] = useState<ShortenedUrl | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleShorten = async () => {
    if (!url.trim()) {
      setError("Please enter a URL");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("http://localhost:8000/api/shorten", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await response.json();

      if (response.ok) {
        setShortenedUrl(data.data);
        setUrl(""); // Clear input
      } else {
        setError(data.error || "Failed to shorten URL");
      }
    } catch (err) {
      setError("Failed to connect to server");
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      // You could add a toast notification here
      alert("Copied to clipboard!");
    } catch (err) {
      console.error("Failed to copy:", err);
      // Fallback for older browsers
      const textArea = document.createElement("textarea");
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand("copy");
        alert("Copied to clipboard!");
      } catch (err) {
        console.error("Fallback copy failed:", err);
      }
      document.body.removeChild(textArea);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !loading) {
      handleShorten();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-blue-600">Snip 🔗</h1>
            </div>
            <div className="space-x-4">
              <button className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">
                Login
              </button>
              <button className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition-colors">
                Sign Up
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex items-center justify-center px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Shorten URLs. Track Everything.
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Turn long URLs into short, trackable links with detailed analytics
          </p>

          {/* URL Input */}
          <div className="bg-white p-8 rounded-lg shadow-lg">
            <div className="space-y-4">
              <input
                type="url"
                placeholder="Paste your long URL here..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyPress={handleKeyPress}
                className="w-full px-4 py-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                disabled={loading}
              />

              {/* Error Message */}
              {error && (
                <div className="text-red-600 text-sm text-left">{error}</div>
              )}

              <button
                onClick={handleShorten}
                disabled={loading || !url.trim()}
                className="w-full bg-blue-600 text-white py-3 px-6 rounded-md hover:bg-blue-700 font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? "Shortening..." : "Shorten URL"}
              </button>
            </div>

            {/* Result */}
            {shortenedUrl && (
              <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-md">
                <p className="text-sm text-green-800 mb-2 font-medium">
                  Your short URL is ready!
                </p>
                <div className="flex items-center space-x-2">
                  <code className="flex-1 bg-white px-3 py-2 border border-green-300 rounded text-sm break-all">
                    {shortenedUrl.shortUrl}
                  </code>
                  <button
                    onClick={() => copyToClipboard(shortenedUrl.shortUrl)}
                    className="bg-green-600 text-white px-4 py-2 rounded text-sm hover:bg-green-700 transition-colors whitespace-nowrap"
                  >
                    Copy
                  </button>
                </div>
                <div className="mt-2 text-xs text-green-700">
                  Original:{" "}
                  {shortenedUrl.originalUrl.length > 50
                    ? shortenedUrl.originalUrl.substring(0, 50) + "..."
                    : shortenedUrl.originalUrl}
                </div>
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">150,000+</div>
              <div className="text-gray-600">URLs Shortened</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">2.5M+</div>
              <div className="text-gray-600">Clicks Tracked</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">25,000+</div>
              <div className="text-gray-600">Happy Users</div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
