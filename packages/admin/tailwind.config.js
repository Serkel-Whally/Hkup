/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx}"],
  theme: { extend: {
    colors: { brand: { 50: "#effaff", 100: "#dff5ff", 500: "#0ea5e9", 600: "#0284c7", 700: "#0369a1" } },
    boxShadow: { soft: "0 12px 40px rgba(15, 23, 42, .06)" }
  }},
  plugins: [],
};