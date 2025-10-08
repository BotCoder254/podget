import React from 'react';
import HeroSection from '../components/ui/HeroSection';
import FeatureTiles from '../components/ui/FeatureTiles';
import FeaturedCarousel from '../components/ui/FeaturedCarousel';
import Footer from '../components/ui/Footer';

const LandingPage = () => {
  return (
    <div className="min-h-screen">
      <HeroSection />
      <FeatureTiles />
      <FeaturedCarousel />
      <Footer />
    </div>
  );
};

export default LandingPage;