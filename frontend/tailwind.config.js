/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: { 50:'#F2F7F1',100:'#E1EEE0',200:'#C3DEC1',300:'#98C695',400:'#66A862',500:'#3F8B3A',600:'#2D5A27',700:'#244820',800:'#1C3819',900:'#142A12' },
        sage:   { 50:'#F4F7F3',100:'#E5ECE3',200:'#CCDAC9',300:'#A9C2A5',400:'#80A37B',500:'#5E8559',600:'#496844',700:'#3A5336',800:'#2F432B',900:'#273824' },
        bark:   { 50:'#FAF7F4',100:'#F0E9DF',200:'#DDD0BF',300:'#C4AF97',400:'#A88C6E',500:'#8E7055',600:'#725A43',700:'#5C4836',800:'#4A3B2C',900:'#3D3025' },
        moss:   { 50:'#F3F8F1',100:'#E2F0DD',200:'#C0E0B8',300:'#90C985',400:'#5AAF4D',500:'#3A9130',600:'#2C7325',700:'#245C1E',800:'#1E4919',900:'#193D14' },
        mist: '#F9FBF9', dew: '#EDF4EC', leaf: '#B7D4B4', petal: '#F0F7EF',
      },
      fontFamily: {
        sans:    ['"DM Sans"', 'system-ui', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
        mono:    ['"JetBrains Mono"', 'monospace'],
      },
      borderRadius: { '2xl':'24px', '3xl':'32px', '4xl':'40px' },
      boxShadow: {
        glass:  '0 8px 32px rgba(45,90,39,0.08), inset 0 1px 0 rgba(255,255,255,0.6)',
        card:   '0 4px 24px rgba(45,90,39,0.1), 0 1px 4px rgba(45,90,39,0.06)',
        hover:  '0 12px 40px rgba(45,90,39,0.15), 0 2px 8px rgba(45,90,39,0.08)',
        btn:    '0 4px 16px rgba(45,90,39,0.3)',
      },
      animation: {
        'scan':        'scan 2.5s ease-in-out infinite',
        'pulse-green': 'pulseGreen 2s ease-in-out infinite',
        'float':       'float 6s ease-in-out infinite',
        'shimmer':     'shimmer 1.8s linear infinite',
      },
      keyframes: {
        scan:       { '0%':{ top:'0%', opacity:'0' }, '5%':{ opacity:'1' }, '95%':{ opacity:'1' }, '100%':{ top:'100%', opacity:'0' } },
        pulseGreen: { '0%,100%':{ boxShadow:'0 0 0 0 rgba(45,90,39,0.4)' }, '50%':{ boxShadow:'0 0 0 12px rgba(45,90,39,0)' } },
        float:      { '0%,100%':{ transform:'translateY(0px)' }, '50%':{ transform:'translateY(-8px)' } },
        shimmer:    { '0%':{ backgroundPosition:'-200% 0' }, '100%':{ backgroundPosition:'200% 0' } },
      },
      backgroundImage: {
        'leaf-texture': 'repeating-linear-gradient(45deg, transparent, transparent 8px, rgba(45,90,39,0.025) 8px, rgba(45,90,39,0.025) 16px)',
      },
    },
  },
  plugins: [],
}
