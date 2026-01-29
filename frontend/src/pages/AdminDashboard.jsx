import React, { useState, useEffect } from 'react';
import { Home, Package, TrendingUp, Clock, CheckCircle, XCircle, Filter, Search } from 'lucide-react'; 

// Use the backend URL
const API_URL = 'http://127.0.0.1:5000';

// IMPORTANT: Set credentials to 'include' for all fetch requests
const fetchWithCredentials = (url, options = {}) => {
  options.credentials = 'include';
  return fetch(url, options);
};

export default function AdminDashboard({ onNavigate }) {
  const [stats, setStats] = useState({
    total_requests: 0,
    total_orders: 0,
    pending_orders: 0,
    average_rating: 0
  });

  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // --- MODIFIED: Function to fetch data (No longer checks auth first) ---
  const fetchAdminData = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      // Check admin access (always succeeds on backend due to simplification)
      const authRes = await fetchWithCredentials(`${API_URL}/api/admin/check-auth`);
      if (!authRes.ok) {
        const data = await authRes.json();
        // This is primarily for the case where the dummy admin setup failed.
        throw new Error(data.error || 'Admin initialization failed'); 
      }

      // Fetch stats
      const statsRes = await fetchWithCredentials(`${API_URL}/api/stats`);
      const statsData = await statsRes.json();
      if (statsRes.ok) {
        setStats(statsData);
      } else {
        throw new Error(statsData.error || 'Failed to fetch stats');
      }
  
      // Fetch orders
      const ordersRes = await fetchWithCredentials(`${API_URL}/api/orders`);
      const ordersData = await ordersRes.json();
      if (ordersRes.ok) {
        setOrders(ordersData.orders); 
      } else {
        throw new Error(ordersData.error || 'Failed to fetch orders');
      }
    } catch (error) {
      console.error("Error fetching admin data:", error);
      setAuthError(error.message); 
    } finally {
      setAuthLoading(false);
    }
  };

  // --- MODIFIED: useEffect hook (Directly fetches data) ---
  useEffect(() => {
    fetchAdminData();
  }, []); 

  // --- MODIFIED: updateOrderStatus function ---
  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      const response = await fetchWithCredentials(`${API_URL}/api/orders/${orderId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });
  
      const result = await response.json();
  
      if (response.ok) {
        setOrders(orders.map(order => 
          order.id === orderId ? { ...order, status: newStatus } : order
        ));
      } else {
        throw new Error(result.error || 'Failed to update status');
      }
    } catch (error) {
      console.error(`Error updating order ${orderId}:`, error);
      alert(`Error: ${error.message}`);
    }
  };

  // ... (Keep helper functions: filteredOrders, getStatusColor, getStatusIcon, formatDate) ...
  const filteredOrders = orders.filter(order => {
    const matchesFilter = filter === 'all' || order.status === filter;
    const roomType = order.room_type || '';
    const style = order.style || '';
    const matchesSearch = roomType.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         style.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });
  const getStatusColor = (status) => {
    switch(status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'shipped': return 'bg-blue-100 text-blue-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };
  const getStatusIcon = (status) => {
    switch(status) {
      case 'pending': return <Clock className="w-4 h-4" />;
      case 'shipped': return <Package className="w-4 h-4" />;
      case 'delivered': return <CheckCircle className="w-4 h-4" />;
      default: return <XCircle className="w-4 h-4" />;
    }
  };
  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleDateString();
    } catch (e) {
      return dateString;
    }
  };
  
  // --- NEW: Loading and Error States ---
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-lg font-semibold">Loading Admin Data...</p>
        </div>
      </div>
    );
  }

  if (authError) { 
    return (
      <div className="min-h-screen bg-red-50 flex items-center justify-center">
        <div className="text-center p-8 bg-white rounded-lg shadow-xl">
          <h1 className="text-2xl font-bold text-red-700">Error Loading Data</h1>
          <p className="text-gray-600 mt-2">{authError}</p>
          <button onClick={fetchAdminData} className="mt-4 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700">
             Retry
          </button>
          <button onClick={() => onNavigate('landing')} className="mt-4 ml-3 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700">
             Go Home
          </button>
        </div>
      </div>
    );
  }

  // --- Original component return ---
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Home className="w-8 h-8 text-indigo-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">LivingEdge Admin</h1>
                <p className="text-sm text-gray-600">Order Management Dashboard (Public Access)</p>
              </div>
            </div>
            <div className="flex space-x-3">
             <button onClick={() => onNavigate && onNavigate('landing')}
             className="bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300 transition">
             ← Back to Home
             </button>
            <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition">
              Export Report
            </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total Requests"
            value={stats.total_requests}
            icon={<TrendingUp className="w-6 h-6" />}
            color="bg-blue-500"
          />
          <StatCard
            title="Total Orders"
            value={stats.total_orders}
            icon={<Package className="w-6 h-6" />}
            color="bg-green-500"
          />
          <StatCard
            title="Pending Orders"
            value={stats.pending_orders}
            icon={<Clock className="w-6 h-6" />}
            color="bg-yellow-500"
          />
          <StatCard
            title="Average Rating"
            value={stats.average_rating.toFixed(1)}
            icon={<CheckCircle className="w-6 h-6" />}
            color="bg-purple-500"
          />
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
            <div className="flex items-center space-x-4">
              <Filter className="w-5 h-5 text-gray-400" />
              <div className="flex space-x-2">
                <FilterButton
                  active={filter === 'all'}
                  onClick={() => setFilter('all')}
                  label="All"
                />
                <FilterButton
                  active={filter === 'pending'}
                  onClick={() => setFilter('pending')}
                  label="Pending"
                />
                <FilterButton
                  active={filter === 'shipped'}
                  onClick={() => setFilter('shipped')}
                  label="Shipped"
                />
                <FilterButton
                  active={filter === 'delivered'}
                  onClick={() => setFilter('delivered')}
                  label="Delivered"
                />
              </div>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by room or style..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Orders Table */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Order ID
                  </th>
                  {/* --- NEW: User Columns --- */}
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Room Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Style
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      #{order.id}
                    </td>
                    {/* --- NEW: User Data --- */}
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="font-medium text-gray-900">{order.user_name || 'N/A'}</div>
                      <div className="text-gray-500">{order.user_email || 'N/A'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {order.room_type}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {order.style}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                      ₹{order.amount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {formatDate(order.date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                        {getStatusIcon(order.status)}
                        <span className="capitalize">{order.status}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <select
                        value={order.status}
                        onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                        className="border border-gray-300 rounded px-2 py-1 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      >
                        <option value="pending">Pending</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredOrders.length === 0 && (
            <div className="text-center py-12">
              <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No orders found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ... (Keep StatCard and FilterButton helper components) ...
function StatCard({ title, value, icon, color }) {
  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`${color} p-3 rounded-lg text-white`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
function FilterButton({ active, onClick, label }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
        active
          ? 'bg-indigo-600 text-white'
          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
      }`}
    >
      {label}
    </button>
  );
}