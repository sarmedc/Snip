import { NavLink, Link } from "react-router";

export const Navbar = () => {
  return (
    <header className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-4">
          <div className="flex items-center">
            <NavLink to="/">
              <h1 className="text-2xl font-bold text-blue-600">Snip 🔗</h1>
            </NavLink>
          </div>
          <div className="space-x-4">
            <button className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">
              Login
            </button>
            <button className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition-colors">
              Sign Up
            </button>
            <NavLink to="/dashboard">
              <button className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">
                Dashboard
              </button>
            </NavLink>
          </div>
        </div>
      </div>
    </header>
  );
};
