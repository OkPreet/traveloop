import React from "react";

interface IndianFlagProps {
  size?: number;
  className?: string;
}

export default function IndianFlag({ size = 22, className = "" }: IndianFlagProps) {
  const width = size;
  const height = Math.round((size * 2) / 3);
  return (
    <svg 
      viewBox="0 0 900 600" 
      width={width} 
      height={height} 
      className={className}
      style={{ 
        display: "inline-block", 
        verticalAlign: "middle", 
        borderRadius: "3px", 
        boxShadow: "0 1px 3px rgba(0,0,0,0.25)",
        marginRight: "10px"
      }}
    >
      <rect width="900" height="200" fill="#FF9933"/>
      <rect y="200" width="900" height="200" fill="#FFFFFF"/>
      <rect y="400" width="900" height="200" fill="#128807"/>
      <g transform="translate(450,300)">
        <circle r="92" fill="none" stroke="#000080" strokeWidth="8"/>
        <circle r="16" fill="#000080"/>
        {/* Draw exactly 24 spokes of the Ashoka Chakra mathematically */}
        {[...Array(24)].map((_, i) => {
          const angle = (i * 15 * Math.PI) / 180;
          return (
            <line 
              key={i}
              x1="0" 
              y1="0" 
              x2={92 * Math.cos(angle)} 
              y2={92 * Math.sin(angle)} 
              stroke="#000080" 
              strokeWidth="4"
            />
          );
        })}
      </g>
    </svg>
  );
}
