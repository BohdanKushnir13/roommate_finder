import React from 'react';

interface LandingProps {
  onStart: () => void;
}

const Landing: React.FC<LandingProps> = ({ onStart }) => {
  return (
    <div className="landing-hero">
      <h1>Find the Perfect Roommate in 1 Minute</h1>
      <p>Smart housing search based on your habits, budget, and lifestyle</p>
      <button className="cta-button" onClick={onStart}>
        Get Started for Free
      </button>
    </div>
  );
};

export default Landing;