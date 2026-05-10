import React from 'react';
import './Landing.css';

interface LandingProps {
  onStart: () => void;
}

const Landing: React.FC<LandingProps> = ({ onStart }) => {
  const handleStart = () => {
    onStart();
  };

  return (
    <section className="landing-hero">
      <h1>Find the Perfect Roommate in 1 Minute</h1>

      <p>
        Smart housing search based on your habits, budget, and lifestyle
      </p>

      <button
        type="button"
        className="cta-button"
        onClick={handleStart}
      >
        Get Started for Free
      </button>
    </section>
  );
};

export default Landing;