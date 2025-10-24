export default function RegisterIcon({ className = "w-6 h-6" }: { className?: string }) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24px"
        height="24px"
        viewBox="0 -0.41 66.61 66.61"
        fill="none"
        className={className}
      >
        {/* Mor zemin */}
        <path
          d="M17.15,52.65V16.93A1.93,1.93,0,0,1,19.07,15H44.93a4.05,4.05,0,0,1,1.31.23A4.35,4.35,0,0,0,42.06,12H18.63a4.37,4.37,0,0,0-4.35,4.35V49.65a4.35,4.35,0,0,0,3,4.12A4.16,4.16,0,0,1,17.15,52.65Z"
          fill="#c14dff"
        />
  
        {/* Dış gövde */}
        <path
          d="M46.41,41.49v8a4.37,4.37,0,0,1-4.35,4.35H18.63a4.37,4.37,0,0,1-4.35-4.35V16.25a4.37,4.37,0,0,1,4.35-4.35H42.06a4.37,4.37,0,0,1,4.35,4.35V27.37"
          stroke="#000"
          strokeMiterlimit={10}
          fill="none"
        />
  
        {/* Ok ve detaylar */}
        <path
          d="M46.63,36.7l8.08-8.08a3.39,3.39,0,0,0-4.79-4.79L37,36.7l3,3,1.75,1.75"
          stroke="#000"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <polyline
          points="41.84 41.49 33.22 45.26 37.04 36.7"
          stroke="#000"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <line
          x1="22.2"
          y1="19.96"
          x2="37.1"
          y2="19.96"
          stroke="#000"
        />
        <line
          x1="22.2"
          y1="24.77"
          x2="34.13"
          y2="24.77"
          stroke="#000"
        />
        <line
          x1="22.2"
          y1="29.57"
          x2="30.35"
          y2="29.57"
          stroke="#000"
        />
      </svg>
    );
  }