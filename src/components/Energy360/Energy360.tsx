import React from 'react';
import './Energy360.css';

interface Energy360Props {
  energy360: number[];  // 72 bins, 0-1 normalized
  bearing: number | null;  // current strongest bearing in degrees
}

export const Energy360: React.FC<Energy360Props> = ({ energy360, bearing }) => {
  const center = 48;
  const outerR = 40;
  const innerR = 18;

  return (
    <div className="energy360-wrapper">
      <svg className="energy360-dial-svg" viewBox="0 0 96 96">
        {/* Outer Ring */}
        <circle cx={center} cy={center} r={outerR} className="dial-outer-circle" />
        <circle cx={center} cy={center} r={innerR} className="dial-inner-circle" />

        {/* Cardinal Directions */}
        <text x={center} y={8} className="dial-cardinal mono" textAnchor="middle">N</text>
        <text x={90} y={center + 3} className="dial-cardinal mono" textAnchor="middle">E</text>
        <text x={center} y={92} className="dial-cardinal mono" textAnchor="middle">S</text>
        <text x={6} y={center + 3} className="dial-cardinal mono" textAnchor="middle">W</text>

        {/* Energy Radial Bars */}
        {energy360.map((val, index) => {
          const angle = index * 5;
          const length = val * (outerR - innerR - 2);
          const y1 = center - innerR;
          const y2 = center - innerR - length;

          return (
            <line
              key={index}
              x1={center}
              y1={y1}
              x2={center}
              y2={y2}
              className={`dial-energy-bar ${val > 0.45 ? 'high' : 'normal'}`}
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
              y2={12} 
              className="dial-needle-shaft" 
            />
            <polygon 
              points={`${center},8 ${center - 3},15 ${center + 3},15`} 
              className="dial-needle-arrow" 
            />
          </g>
        )}

        {/* Center Pivot Dot */}
        <circle cx={center} cy={center} r={2.5} className="dial-center-dot" />
      </svg>
    </div>
  );
};
