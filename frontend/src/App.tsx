// frontend/src/App.tsx (updated with real API calls)
import { useState, useEffect } from "react";
import { Navbar } from "./components/Navbar";
import { AuthModal } from "./components/AuthModal";

interface User {
  id: number;
  email: string;
  createdAt: string;
}
interface ShortenedUrl {
  id: number;
  originalUrl: string;
  shortCode: string;
  shortUrl: string;
  createdAt: string;
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [showAuth, setShowAuth] = useState<"login" | "signup" | null>(null);
  const [url, setUrl] = useState("");
  const [shortenedUrl, setShortenedUrl] = useState<ShortenedUrl | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Check if user is logged in on mount
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      checkAuth(token);
    }
  }, []);

  const checkAuth = async (token: string) => {
    try {
      console.log("Checking auth with token:", token.substring(0, 20) + "...");

      const response = await fetch("http://localhost:8000/api/auth/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      console.log("Auth response:", data);

      if (response.ok && data.data.user) {
        setUser(data.data.user);
      } else {
        console.log("Auth failed, removing token");
        localStorage.removeItem("token");
      }
    } catch (error) {
      console.log("Auth error:", error);
      localStorage.removeItem("token");
    }
  };

  const handleAuth = async (
    email: string,
    password: string,
    isSignup: boolean
  ) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `http://localhost:8000/api/auth/${isSignup ? "signup" : "login"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem("token", data.data.token);
        setUser(data.data.user);
        setShowAuth(null);
      } else {
        setError(data.error);
      }
    } catch (error) {
      setError("Connection failed");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setUser(null);
    setShortenedUrl(null);
  };

  const handleShorten = async () => {
    if (!url.trim()) {
      setError("Please enter a URL");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("token");
      const headers: any = { "Content-Type": "application/json" };

      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch("http://localhost:8000/api/shorten", {
        method: "POST",
        headers,
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await response.json();

      if (response.ok) {
        setShortenedUrl(data.data);
        setUrl("");
      } else {
        setError(data.error || "Failed to shorten URL");
      }
    } catch (err) {
      setError("Failed to connect to server");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      alert("Copied to clipboard!");
    } catch (err) {
      console.error("Failed to copy:", err);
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
              {user ? (
                <div className="flex items-center space-x-4">
                  <span className="text-gray-700">Hello, {user.email}!</span>
                  <button
                    onClick={handleLogout}
                    className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition-colors"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <>
                  <button
                    onClick={() => setShowAuth("login")}
                    className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                  >
                    Login
                  </button>
                  <button
                    onClick={() => setShowAuth("signup")}
                    className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition-colors"
                  >
                    Sign Up
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Auth Modal */}
      {showAuth && (
        <AuthModal
          isSignup={showAuth === "signup"}
          onAuth={handleAuth}
          onClose={() => setShowAuth(null)}
          loading={loading}
          error={error}
        />
      )}

      {/* Main Content */}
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
                onKeyPress={(e) =>
                  e.key === "Enter" && !loading && handleShorten()
                }
                className="w-full px-4 py-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                disabled={loading}
              />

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
                {user && (
                  <div className="mt-2 text-xs text-green-700">
                    ✅ Saved to your account
                  </div>
                )}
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
