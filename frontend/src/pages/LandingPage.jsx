import React, { useState, useEffect } from 'react';
import { Home, Palette, Layout, Star, ArrowRight, Menu, X, Bookmark, Trash2, User } from 'lucide-react'; 

const fetchWithCredentials = (url, options = {}) => {
  options.credentials = 'include';
  return fetch(url, options);
};

// --- MODIFIED: SavedDesignCard Component ---
function SavedDesignCard({ design, onNavigate, onDelete }) {
  return (
    <div className="bg-white p-6 rounded-xl shadow hover:shadow-lg transition border border-gray-100 relative group">
      <button
        onClick={(e) => {
          e.stopPropagation(); // Prevent card click
          onDelete(design.id);
        }}
        className="absolute top-2 right-2 p-1.5 bg-red-100 text-red-600 rounded-full opacity-0 group-hover:opacity-100 hover:bg-red-200 transition-opacity duration-200 z-10"
        title="Delete Design"
      >
        <Trash2 className="w-4 h-4" />
      </button>

      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-bold text-gray-900 truncate pr-8">{design.name || 'Untitled Design'}</h3>
        <Bookmark className="w-5 h-5 text-indigo-500 flex-shrink-0"/>
      </div>
      <p className="text-sm text-gray-600 mb-1">Style: {design.style || 'N/A'}</p>
      <p className="text-sm text-gray-600 mb-4">Cost: {design.cost || 'N/A'}</p>
      
      <button
        onClick={() => onNavigate && onNavigate('visualization', { designId: design.id })}
        className="w-full text-center bg-indigo-100 text-indigo-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-200 transition"
      >
        View Details
      </button>
    </div>
  );
}

// --- MODIFIED: LandingPage Props and Logic ---
export default function LandingPage({ onNavigate }) { 
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [savedDesigns, setSavedDesigns] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchSavedDesigns = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetchWithCredentials('http://127.0.0.1:5000/api/saved-designs'); 
      
      if (!response.ok) {
          throw new Error('Network response was not ok');
      } else {
         const data = await response.json();
         setSavedDesigns(data.saved_designs || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch saved designs');
      console.error("Fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSavedDesigns();
  }, []); 

  const handleDeleteDesign = async (designId) => {
    if (!window.confirm("Are you sure you want to delete this saved design?")) {
      return; 
    }

    try {
      const response = await fetchWithCredentials(`http://127.0.0.1:5000/api/saved-designs/${designId}`, {
        method: 'DELETE',
      });
  
      const result = await response.json();
  
      if (response.ok) {
        setSavedDesigns(prevDesigns => prevDesigns.filter(design => design.id !== designId));
      } else {
        throw new Error(result.error || 'Failed to delete design');
      }
    } catch (error) {
      console.error('Error deleting design:', error);
      alert(`Error: ${error.message}`);
    }
  };

  const navigateToDesign = () => {
    if (onNavigate) {
      onNavigate('form');
    }
  };

  // --- MODIFIED RENDER ---
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <nav className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <Home className="w-8 h-8 text-indigo-600" />
              <span className="text-2xl font-bold text-gray-900">LivingEdge</span>
            </div>
            
            <div className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-gray-700 hover:text-indigo-600 transition">Features</a>
              <a href="#how-it-works" className="text-gray-700 hover:text-indigo-600 transition">How It Works</a>
              {savedDesigns.length > 0 && (
                <a href="#saved-designs" className="text-gray-700 hover:text-indigo-600 transition">Saved Designs</a>
              )}
              
              {/* --- ADDED Dashboard Button --- */}
              <button 
                onClick={() => onNavigate('user-dashboard')}
                className="flex items-center space-x-2 text-gray-700 hover:text-indigo-600 transition"
              >
                <User className="w-5 h-5" />
                <span>Dashboard</span>
              </button>
              
              <button onClick={() => onNavigate('admin')} className="text-orange-600 hover:text-orange-700 transition font-semibold">Admin</button>
            </div>
            
            <button className="md:hidden" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t">
            <div className="px-4 py-3 space-y-3">
              <a href="#features" className="block text-gray-700 hover:text-indigo-600" onClick={() => setMobileMenuOpen(false)}>Features</a>
              <a href="#how-it-works" className="block text-gray-700 hover:text-indigo-600" onClick={() => setMobileMenuOpen(false)}>How It Works</a>
              {savedDesigns.length > 0 && (
                <a href="#saved-designs" className="block text-gray-700 hover:text-indigo-600" onClick={() => setMobileMenuOpen(false)}>Saved Designs</a>
              )}
              
              {/* --- ADDED Dashboard link to mobile menu --- */}
              <button 
                onClick={() => { onNavigate('user-dashboard'); setMobileMenuOpen(false); }}
                className="block text-gray-700 hover:text-indigo-600 w-full text-left font-semibold"
              >
                Dashboard
              </button>
              
              <button onClick={() => { onNavigate('admin'); setMobileMenuOpen(false); }} className="block text-orange-600 hover:text-orange-700 font-semibold w-full text-left">Admin</button>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section (Keep) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20"> <div className="text-center"> <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6"> AI-Powered Interior Design <span className="block text-indigo-600 mt-2">Made Simple</span> </h1> <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto"> Transform your space with intelligent design recommendations tailored to your preferences, budget, and lifestyle. </p> <button onClick={navigateToDesign} className="bg-indigo-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-indigo-700 transition shadow-lg hover:shadow-xl inline-flex items-center space-x-2"> <span>Start Designing Now</span> <ArrowRight className="w-5 h-5" /> </button> </div> </section>

      {/* Features Section (Keep) */}
      <section id="features" className="bg-white py-20"> <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"> <h2 className="text-4xl font-bold text-center text-gray-900 mb-16">Why Choose LivingEdge?</h2> <div className="grid md:grid-cols-3 gap-8"> <FeatureCard icon={<Palette className="w-12 h-12 text-indigo-600" />} title="AI-Powered Recommendations" description="Machine learning algorithms analyze your preferences and space to suggest optimal designs."/> <FeatureCard icon={<Layout className="w-12 h-12 text-indigo-600" />} title="2D & 3D Visualization" description="See your designs come to life with interactive 2D floor plans and 3D renderings."/> <FeatureCard icon={<Star className="w-12 h-12 text-indigo-600" />} title="Personalized Experience" description="Every recommendation is tailored to your style, budget, and room dimensions."/> </div> </div> </section>

      {/* How It Works Section (Keep) */}
      <section id="how-it-works" className="py-20"> <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"> <h2 className="text-4xl font-bold text-center text-gray-900 mb-16">How It Works</h2> <div className="grid md:grid-cols-4 gap-8"> <StepCard number="1" title="Share Your Preferences" description="Tell us about your style, favorite colors, and budget."/> <StepCard number="2" title="Enter Room Details" description="Provide room dimensions and furniture requirements."/> <StepCard number="3" title="Get AI Recommendations" description="Our AI generates personalized design options for you."/> <StepCard number="4" title="Visualize & Order" description="View designs in 2D/3D and place your order."/> </div> </div> </section>
      
      {/* Saved Designs Section (Public) */}
      {(isLoading || !error) && (
        <section id="saved-designs" className="bg-white py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-4xl font-bold text-center text-gray-900 mb-16">Your Saved Designs (Public)</h2>
            {isLoading && <p className="text-center text-gray-600">Loading saved designs...</p>}
            {error && <p className="text-center text-red-600">Error: {error}</p>}
            {!isLoading && !error && savedDesigns.length > 0 && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {savedDesigns.map(design => (
                  <SavedDesignCard 
                    key={design.id} 
                    design={design} 
                    onNavigate={onNavigate} 
                    onDelete={handleDeleteDesign} 
                  /> 
                ))}
              </div>
            )}
             {!isLoading && !error && savedDesigns.length === 0 && (
                <p className="text-center text-gray-600">You haven't saved any designs yet. Go create one and click the save icon!</p>
             )}
          </div>
        </section>
       )}

      {/* CTA Section (Keep) */}
      <section className="bg-indigo-600 py-20"> <div className="max-w-4xl mx-auto text-center px-4"> <h2 className="text-4xl font-bold text-white mb-6">Ready to Transform Your Space?</h2> <p className="text-xl text-indigo-100 mb-8">Start your interior design journey today with AI-powered recommendations.</p> <button onClick={navigateToDesign} className="bg-white text-indigo-600 px-8 py-4 rounded-lg text-lg font-semibold hover:bg-gray-50 transition shadow-lg inline-flex items-center space-x-2"> <span>Get Started Free</span> <ArrowRight className="w-5 h-5" /> </button> </div> </section>

      {/* Footer (Keep) */}
      <footer className="bg-gray-900 text-white py-12"> <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center"> <div className="flex items-center justify-center space-x-2 mb-4"> <Home className="w-6 h-6" /> <span className="text-xl font-bold">LivingEdge</span> </div> <p className="text-gray-400">AI-Powered Interior Design Recommendation System</p> <p className="text-gray-500 mt-4 text-sm">Contact: hr.livingedge@gmail.com | 8160469374</p> </div> </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }) { return ( <div className="bg-slate-50 p-8 rounded-xl hover:shadow-lg transition border border-gray-100"> <div className="mb-4">{icon}</div> <h3 className="text-xl font-bold text-gray-900 mb-3">{title}</h3> <p className="text-gray-600">{description}</p> </div> ); }
function StepCard({ number, title, description }) { return ( <div className="text-center"> <div className="bg-indigo-600 text-white w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4"> {number} </div> <h3 className="text-lg font-bold text-gray-900 mb-2">{title}</h3> <p className="text-gray-600 text-sm">{description}</p> </div> ); }