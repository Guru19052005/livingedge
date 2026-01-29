import React, { useState, useEffect } from 'react';
import { Home, User, Package, Bookmark, ArrowRight, XOctagon } from 'lucide-react';

const fetchWithCredentials = (url, options = {}) => {
  options.credentials = 'include';
  return fetch(url, options);
};

export default function UserDashboard({ onNavigate }) { 
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancellingOrderId, setCancellingOrderId] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      setError(null);
      try {
        // This endpoint is now public and returns data for DUMMY_USER_ID
        const response = await fetchWithCredentials(`http://127.0.0.1:5000/api/user/dashboard`);
        
        const data = await response.json();
        if (response.ok) {
          setDashboardData(data);
        } else {
          throw new Error(data.error || 'Failed to fetch dashboard data');
        }
      } catch (err) {
        setError(err.message);
        console.error("Fetch dashboard error:", err); 
      } finally {
        setLoading(false);
      }
    };
    
    fetchDashboardData();
    
  }, []); // Runs once on mount

  const handleCancelOrder = async (orderId) => {
    if (cancellingOrderId === orderId) return; 

    if (!window.confirm(`Are you sure you want to cancel Order #${orderId}? This cannot be undone.`)) {
      return;
    }

    setCancellingOrderId(orderId); 
    try {
      // This endpoint is public but checks against DUMMY_USER_ID on the backend
      const response = await fetchWithCredentials(`http://127.0.0.1:5000/api/orders/${orderId}/cancel`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
      });

      const result = await response.json();

      if (response.ok) {
        alert(result.message || 'Order cancelled successfully!');
        setDashboardData(prevData => {
          if (!prevData) return null;
          return {
            ...prevData,
            recent_orders: prevData.recent_orders.map(order =>
              order.id === orderId ? { ...order, status: 'cancelled' } : order
            ),
          };
        });
      } else {
        throw new Error(result.error || 'Failed to cancel order');
      }
    } catch (err) {
      console.error('Cancellation error:', err);
      alert(`Error: ${err.message}`);
    } finally {
      setCancellingOrderId(null); 
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
     return (
        <div className="min-h-screen flex items-center justify-center bg-red-50 p-4">
             <div className="bg-white p-6 rounded-lg shadow-md text-center">
                 <h2 className="text-xl font-semibold text-red-700 mb-2">Error Loading Dashboard</h2>
                 <p className="text-gray-600">{error}</p>
                 <button
                    onClick={() => window.location.reload()} 
                    className="mt-4 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
                 >
                     Try Again
                 </button>
             </div>
        </div>
     );
  }

  if (!dashboardData) {
    return null; // Should be covered by loading/error
  }

  const { user, recent_orders = [], saved_designs = [] } = dashboardData;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Home className="w-8 h-8 text-indigo-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">LivingEdge</h1>
                <p className="text-sm text-gray-600">Public Dashboard</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => onNavigate('landing')}
                className="text-gray-600 hover:text-indigo-600"
              >
                ← Back to Home
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section Modified */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center">
              <User className="w-8 h-8 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-3xl font-bold text-gray-900">Welcome, {user.name}!</h2>
              <p className="text-gray-600">{user.email}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Recent Orders Section */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900 flex items-center space-x-2">
                <Package className="w-6 h-6 text-indigo-600" />
                <span>Recent Orders</span>
              </h3>
            </div>
            {recent_orders.length > 0 ? (
              <ul className="divide-y divide-gray-200">
                {recent_orders.map(order => (
                  <li key={order.id} className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-3 sm:space-y-0 sm:space-x-4">
                    <div className="flex-grow">
                      <p className="font-semibold text-gray-800">{order.room_type || 'N/A'} - {order.style || 'N/A'}</p>
                      <p className="text-sm text-gray-500">
                        ID: #{order.id} | Date: {new Date(order.created_at).toLocaleDateString()}
                      </p>
                      <p className="text-sm font-medium text-gray-700">Amount: ₹{order.total_amount?.toLocaleString() || 'N/A'}</p>
                    </div>
                    <div className="flex-shrink-0 w-full sm:w-auto flex flex-col items-start sm:items-end space-y-2">
                      <span className={`text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                        order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        order.status === 'shipped' ? 'bg-blue-100 text-blue-800' :
                        order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                        order.status === 'cancelled' ? 'bg-red-100 text-red-800' : 
                        'bg-gray-100 text-gray-800' 
                      }`}>
                        {order.status}
                      </span>
                      {order.status === 'pending' && (
                        <button
                          onClick={() => handleCancelOrder(order.id)}
                          disabled={cancellingOrderId === order.id}
                          className="flex items-center space-x-1 px-3 py-1 bg-red-100 text-red-700 rounded-md text-xs font-medium hover:bg-red-200 disabled:opacity-50 disabled:cursor-wait transition"
                        >
                          {cancellingOrderId === order.id ? (
                             <div className="w-3 h-3 border-2 border-red-400 border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                             <XOctagon className="w-3 h-3" />
                          )}
                          <span>{cancellingOrderId === order.id ? 'Cancelling...' : 'Cancel Order'}</span>
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-500 text-center py-4">No orders have been placed yet.</p>
            )}
          </div>

          {/* Saved Designs Section */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900 flex items-center space-x-2">
                <Bookmark className="w-6 h-6 text-indigo-600" />
                <span>Saved Designs</span>
              </h3>
            </div>
            {saved_designs.length > 0 ? (
              <ul className="space-y-3">
                {saved_designs.map(design => (
                  <li key={design.id} className="bg-gray-50 p-3 rounded-lg flex items-center justify-between hover:bg-gray-100 transition">
                    <div>
                      <p className="font-semibold text-gray-800">{design.name || 'Untitled Design'}</p>
                      <p className="text-sm text-gray-500">{design.style || 'N/A'} | Cost: {design.cost || 'N/A'}</p>
                    </div>
                    <button
                      onClick={() => onNavigate('visualization', { designId: design.id })}
                      className="text-indigo-600 p-1.5 hover:bg-indigo-100 rounded-full transition duration-150 ease-in-out"
                      title="View Design"
                    >
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-500 text-center py-4">No designs have been saved yet.</p>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}