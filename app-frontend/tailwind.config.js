/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: '#007E2F',
        secondary: '#F9A825',
        background: '#E8F5E9',
        text_primary: '#212121',
        text_secondary: '#424242',
        card_bg: '#B3D9B0',
        card_border: '#9CCB96',
        primary_button : '#007E2F',
        primary_button_text : '#FFFFFF',
        secondary_button : '#F9A825',
        secondary_button_text :'#212121',
        active_tab : '#007E2F',
        active_icon :'#FFFFFF',
        inactive_text :'#424242',
        inactive_hint :'#A5D6A7',
        success : '#388E3C',
        warning :'#FFA000',
        error :'#D32F2F',
      }
    },
  },
  plugins: [],
}

