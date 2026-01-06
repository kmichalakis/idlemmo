/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ["./App.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
    presets: [require("nativewind/preset")],
    theme: {
        extend: {
            colors: {
                medieval: {
                    paper: '#f5e4c3',
                    wood: '#8b5a2b',
                    stone: '#888888',
                    gold: '#ffd700',
                    dark: '#2c2c2c',
                }
            }
        },
    },
    plugins: [],
}
