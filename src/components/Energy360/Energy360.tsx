import React from 'react';
import './Energy360.css';

interface Energy360Props {
  energy360: number[];  // 72 bins, 0-1 normalized
  bearing: number | null;  // current strongest bearing in degrees
}

export const Energy360: React.FC<Energy360Props> = ({ energy360, bearing }) => {
  const center = 120;
  const innerRadius = 35;
  const maxRadiusExtension = 60;

  return (
    <div className="energy360-container">
      <svg className="energy360-svg" viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg">
        {/* Guides */}
        <circle cx={center} cy={center} r={100} className="e360-guide-outer" />
        <circle cx={center} cy={center} r={75} className="e360-guide-inner" />
        <circle cx={center} cy={center} r={55} className="e360-guide-inner" />
        <circle cx={center} cy={center} r={innerRadius} className="e360-guide-inner" />
        
        {/* Cardinal labels */}
        <text x={center} y={15} className="e360-label" textAnchor="middle" dominantBaseline="middle">N</text>
        <text x={225} y={center} className="e360-label" textAnchor="middle" dominantBaseline="middle">E</text>
        <text x={center} y={225} className="e360-label" textAnchor="middle" dominantBaseline="middle">S</text>
        <text x={15} y={center} className="e360-label" textAnchor="middle" dominantBaseline="middle">W</text>
        
        {/* Tick marks */}
        <line x1={center} y1={20} x2={center} y2={25} className="e360-tick" />
        <line x1={220} y1={center} x2={215} y2={center} className="e360-tick" />
        <line x1={center} y1={220} x2={center} y2={215} className="e360-tick" />
        <line x1={20} y1={center} x2={25} y2={center} className="e360-tick" />

        {/* Energy bars */}
        {energy360.map((val, index) => {
          const angle = index * 5;
          const length = val * maxRadiusExtension;
          const isActive = val > 0.5;
          const y1 = center - innerRadius;
          const y2 = center - innerRadius - length;

          return (
            <line
              key={index}
              x1={center}
              y1={y1}
              x2={center}
              y2={y2}
              className={`e360-bar ${isActive ? 'active' : 'idle'}`}
              transform={`rotate(${angle} ${center} ${center})`}
            />
          );
        })}

        {/* Directional Needle */}
        {bearing !== null && (
          <g transform={`rotate(${bearing} ${center} ${center})`}>
            <line 
              x1={center} 
              y1={center} 
              x2={center} 
              y2={25} 
              className="e360-needle-line" 
            />
            <polygon 
              points={`${center},20 ${center - 4},28 ${center + 4},28`} 
              className="e360-needle-head" 
            />
          </g>
        )}

        {/* Center dot */}
        <circle cx={center} cy={center} r={3} className="e360-center-dot" />
      </svg>
    </div>
  );
};
