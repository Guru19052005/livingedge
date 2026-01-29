import React, { useState, useEffect } from 'react';
import LandingPage from './pages/LandingPage';
import DesignForm from './pages/DesignForm';
import AdminDashboard from './pages/AdminDashboard';
import DesignVisualization from './pages/DesignVisualization'; 
import UserDashboard from './pages/UserDashboard'; // 1. Import the new file

const API_BASE_URL = 'http://127.0.0.1:5000';

const fetchWithCredentials = (url, options = {}) => {
  options.credentials = 'include';
  options.headers = {
    ...options.headers,
    'Content-Type': 'application/json',
  };
  return fetch(url, options);
};

function App() {
  const [page, setPage] = useState('landing');
  const [designFormData, setDesignFormData] = useState(null);
  const [designIdToLoad, setDesignIdToLoad] = useState(null);
  
  useEffect(() => {
    const savedPage = localStorage.getItem('currentPage');
    const savedData = localStorage.getItem('designFormData');
    const savedDesignId = localStorage.getItem('designIdToLoad');

    // 2. Add 'user-dashboard' to the list of public pages
    const publicPages = ['landing', 'form', 'visualization', 'admin', 'user-dashboard'];
    if (savedPage && publicPages.includes(savedPage)) {
        setPage(savedPage);
    } else {
        setPage('landing');
        localStorage.removeItem('currentPage');
    }

    if (savedData) {
      try {
        setDesignFormData(JSON.parse(savedData));
      } catch (e) {
        console.error('Error loading saved data:', e);
        localStorage.removeItem('designFormData');
      }
    }

    if (savedDesignId) {
      setDesignIdToLoad(parseInt(savedDesignId));
    }
  }, []); 

  const handleNavigate = (newPage, data) => {
    console.log('Navigating to:', newPage, 'with data:', data);

    let nextFormData = null;
    let nextDesignIdToLoad = null;

    if (data) {
      if (data.roomType) {
        nextFormData = data;
        localStorage.setItem('designFormData', JSON.stringify(data));
        localStorage.removeItem('designIdToLoad');
      } else if (data.designId) {
        nextDesignIdToLoad = parseInt(data.designId);
        localStorage.setItem('designIdToLoad', data.designId.toString());
        localStorage.removeItem('designFormData');
      }
    }

    setDesignFormData(nextFormData);
    setDesignIdToLoad(nextDesignIdToLoad);
    setPage(newPage);
    localStorage.setItem('currentPage', newPage);
    window.scrollTo(0, 0);
  };

  const handleNavigateToLanding = () => {
    localStorage.removeItem('currentPage');
    localStorage.removeItem('designFormData');
    localStorage.removeItem('designIdToLoad');
    setPage('landing');
    setDesignFormData(null);
    setDesignIdToLoad(null);
  };

  const renderPage = () => {
    switch (page) {
      case 'form':
        return <DesignForm onNavigate={handleNavigate} />;

      case 'visualization':
        if (!designFormData && !designIdToLoad) {
          console.warn('No data for visualization');
          setTimeout(() => handleNavigateToLanding(), 0);
          return (
            <div className="min-h-screen flex items-center justify-center">
              <div className="text-center">
                <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-600">Redirecting...</p>
              </div>
            </div>
          );
        }
        
        return (
          <DesignVisualization
            onNavigate={handleNavigate}
            onNavigateHome={handleNavigateToLanding}
            formData={designFormData}
            designId={designIdToLoad}
          />
        );

      case 'admin':
        return <AdminDashboard onNavigate={handleNavigate} />;
        
      // 3. Add the new case for the dashboard
      case 'user-dashboard':
        return (
          <UserDashboard
            onNavigate={handleNavigate}
          />
        );
        
      case 'landing':
        return (
          <LandingPage
            onNavigate={handleNavigate}
          />
        );
        
      default:
        return (
          <LandingPage
            onNavigate={handleNavigate}
          />
        );
    }
  };

  return <div className="App">{renderPage()}</div>;
}

export default App;