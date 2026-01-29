import React, { useState } from 'react';
import { Home, Ruler, Palette, Sofa, DollarSign, Send, Plus, Trash2 } from 'lucide-react';

// IMPORTANT: Set credentials to 'include' for all fetch requests
const fetchWithCredentials = (url, options = {}) => {
  options.credentials = 'include';
  return fetch(url, options);
};

export default function DesignInputForm({ onNavigate }) {
  const [formData, setFormData] = useState({
    roomType: '',
    length: '',
    width: '',
    height: '', // Room height
    style: '',
    colorPreference: [],
    budget: '',
    furnitureNeeds: [], // Array of { id, type, length, width, height, color, material }
    additionalNotes: ''
  });

  const [loading, setLoading] = useState(false);

  // Define options arrays
  const styles = ['Modern', 'Minimalist', 'Traditional', 'Contemporary', 'Industrial', 'Scandinavian', 'Bohemian', 'Rustic'];
  const colors = ['White', 'Beige', 'Gray', 'Blue', 'Green', 'Brown', 'Black', 'Warm Tones', 'Cool Tones', 'Oak', 'Walnut', 'Cherry'];
  const furniture = ['Sofa', 'Bed', 'Dining Table', 'Desk', 'Bookshelf', 'Wardrobe', 'TV Unit', 'Coffee Table', 'Armchair', 'Side Table'];
  const roomTypes = ['Living Room', 'Bedroom', 'Kitchen', 'Dining Room', 'Office', 'Kids Room', 'Bathroom'];
  const materials = ['Oak', 'Walnut', 'Cherry Wood', 'White Paint', 'Black Paint', 'Grey Fabric', 'Blue Fabric', 'Beige Fabric'];


  // Show loading screen while generating
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center p-4">
         <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md text-center">
          <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
            <Home className="w-10 h-10 text-indigo-600" />
          </div>
          <div className="flex justify-center mb-6">
            <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Generating Your Design</h2>
          <p className="text-gray-600 mb-4">
            Our AI is creating personalized interior designs based on your preferences...
          </p>
          <div className="space-y-2 text-sm text-gray-500">
            <p>✓ Analyzing room dimensions</p>
            <p>✓ Placing your custom furniture</p>
            <p>✓ Matching color palette</p>
            <p className="animate-pulse">⏳ Creating 2D floor plan...</p>
          </div>
        </div>
      </div>
    );
  }

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleMultiSelect = (field, value) => {
    setFormData(prev => {
      const current = prev[field];
      if (current.includes(value)) {
        return { ...prev, [field]: current.filter(item => item !== value) };
      } else {
        return { ...prev, [field]: [...current, value] };
      }
    });
  };

  // --- Handlers for Dynamic Furniture List ---
  const handleAddFurniture = () => {
    setFormData(prev => ({
      ...prev,
      furnitureNeeds: [
        ...prev.furnitureNeeds,
        // REMOVED cost: ''
        { id: Date.now(), type: '', length: '', width: '', height: '', color: '', material: '' }
      ]
    }));
  };

  const handleRemoveFurniture = (id) => {
    setFormData(prev => ({
      ...prev,
      furnitureNeeds: prev.furnitureNeeds.filter(item => item.id !== id)
    }));
  };

  const handleFurnitureChange = (id, field, value) => {
    setFormData(prev => ({
      ...prev,
      furnitureNeeds: prev.furnitureNeeds.map(item =>
        item.id === id ? { ...item, [field]: value } : item
      )
    }));
  };
  // --- End Furniture Handlers ---

  const handleSubmit = () => {
    if (!formData.roomType || !formData.length || !formData.width || !formData.height || !formData.style || !formData.budget) {
      alert('Please fill all required fields');
      return;
    }

    setLoading(true);

    // Ping backend to log the request (optional)
    fetchWithCredentials('http://127.0.0.1:5000/api/submit-design', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
    }).catch(error => {
        console.error('Error logging design request:', error);
    });

    // Navigate after a delay
    setTimeout(() => {
      setLoading(false);
      if (onNavigate) {
        onNavigate('visualization', formData);
      }
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
         <div className="text-center mb-12">
          <button
            onClick={() => onNavigate && onNavigate('landing')}
            className="text-gray-600 hover:text-indigo-600 transition mb-4 inline-block"
          >
            ← Back to Home
          </button>
          <div className="flex items-center justify-center space-x-2 mb-4">
            <Home className="w-10 h-10 text-indigo-600" />
            <h1 className="text-4xl font-bold text-gray-900">LivingEdge</h1>
          </div>
          <p className="text-xl text-gray-600">Tell us about your dream space</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 space-y-8">

          {/* Room Type */}
          <div>
             <label className="flex items-center space-x-2 text-lg font-semibold text-gray-900 mb-3">
              <Home className="w-5 h-5 text-indigo-600" />
              <span>Room Type *</span>
            </label>
            <select value={formData.roomType} onChange={(e) => handleChange('roomType', e.target.value)} required className="w-full border-2 border-gray-200 rounded-lg px-4 py-3 focus:border-indigo-600 focus:outline-none transition">
              <option value="">Select room type</option>
              {roomTypes.map(type => (<option key={type} value={type}>{type}</option>))}
            </select>
          </div>

          {/* Room Dimensions */}
          <div>
            <label className="flex items-center space-x-2 text-lg font-semibold text-gray-900 mb-3">
              <Ruler className="w-5 h-5 text-indigo-600" />
              <span>Room Dimensions in feet *</span>
            </label>
            <div className="grid grid-cols-3 gap-4">
              <input type="number" placeholder="Length" value={formData.length} onChange={(e) => handleChange('length', e.target.value)} required min="1" className="border-2 border-gray-200 rounded-lg px-4 py-3 focus:border-indigo-600 focus:outline-none transition"/>
              <input type="number" placeholder="Width" value={formData.width} onChange={(e) => handleChange('width', e.target.value)} required min="1" className="border-2 border-gray-200 rounded-lg px-4 py-3 focus:border-indigo-600 focus:outline-none transition"/>
              <input type="number" placeholder="Height" value={formData.height} onChange={(e) => handleChange('height', e.target.value)} required min="1" className="border-2 border-gray-200 rounded-lg px-4 py-3 focus:border-indigo-600 focus:outline-none transition"/>
            </div>
          </div>

          {/* Preferred Style */}
          <div>
            <label className="flex items-center space-x-2 text-lg font-semibold text-gray-900 mb-3">
              <Palette className="w-5 h-5 text-indigo-600" />
              <span>Preferred Style *</span>
            </label>
            <select value={formData.style} onChange={(e) => handleChange('style', e.target.value)} required className="w-full border-2 border-gray-200 rounded-lg px-4 py-3 focus:border-indigo-600 focus:outline-none transition">
              <option value="">Select your style</option>
              {styles.map(style => (<option key={style} value={style}>{style}</option>))}
            </select>
          </div>

          {/* General Color Preferences */}
          <div>
             <label className="flex items-center space-x-2 text-lg font-semibold text-gray-900 mb-3">
              <Palette className="w-5 h-5 text-indigo-600" />
              <span>General Room Color Preferences</span>
            </label>
            <p className="text-sm text-gray-500 mb-3">Select colors for the overall theme (walls, curtains, etc.)</p>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {colors.map(color => (<button key={color} type="button" onClick={() => handleMultiSelect('colorPreference', color)} className={`px-4 py-2 rounded-lg border-2 transition ${ formData.colorPreference.includes(color) ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-700 border-gray-200 hover:border-indigo-300' }`}>{color}</button>))}
            </div>
          </div>

          {/* Budget */}
          <div>
             <label className="flex items-center space-x-2 text-lg font-semibold text-gray-900 mb-3">
              <DollarSign className="w-5 h-5 text-indigo-600" />
              <span>Budget Range *</span>
            </label>
            <select value={formData.budget} onChange={(e) => handleChange('budget', e.target.value)} required className="w-full border-2 border-gray-200 rounded-lg px-4 py-3 focus:border-indigo-600 focus:outline-none transition">
              <option value="">Select budget range</option>
              <option value="under50k">Under ₹50,000</option>
              <option value="50k-1L">₹50,000 to ₹1,00,000</option>
              <option value="1L-2L">₹1,00,000 to ₹2,00,000</option>
              <option value="2L-5L">₹2,00,000 to ₹5,00,000</option>
              <option value="above5L">Above ₹5,00,000</option>
            </select>
          </div>

          {/* --- UPDATED FURNITURE SECTION (NO COST) --- */}
          <div>
            <fieldset className="border border-gray-300 rounded-lg p-4">
              <legend className="flex items-center space-x-2 text-lg font-semibold text-gray-900 px-2">
                <Sofa className="w-5 h-5 text-indigo-600" />
                <span>Your Furniture</span>
              </legend>
              <p className="text-sm text-gray-500 mb-4">Add furniture you plan to keep or want to include. Specify dimensions in feet.</p>

              <div className="space-y-4">
                 {/* --- Column Headers (Adjusted) --- */}
                 <div className="hidden md:grid grid-cols-12 gap-3 px-3 mb-2">
                    <div className="md:col-span-2"><label className="block text-xs font-medium text-gray-500">Type</label></div>
                    <div className="md:col-span-2"><label className="block text-xs font-medium text-gray-500">L (ft)</label></div>
                    <div className="md:col-span-2"><label className="block text-xs font-medium text-gray-500">W (ft)</label></div>
                    <div className="md:col-span-1"><label className="block text-xs font-medium text-gray-500">H (ft)</label></div>
                    <div className="md:col-span-2"><label className="block text-xs font-medium text-gray-500">Color</label></div>
                    <div className="md:col-span-2"><label className="block text-xs font-medium text-gray-500">Material</label></div>
                    <div className="md:col-span-1"></div> {/* Spacer for remove */}
                 </div>

                {formData.furnitureNeeds.map((item, index) => (
                  <div key={item.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 bg-gray-50 rounded-lg items-end">

                    {/* Type Select */}
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-gray-600 mb-1 md:hidden">Type</label>
                      <select value={item.type} onChange={(e) => handleFurnitureChange(item.id, 'type', e.target.value)} className="w-full border-2 border-gray-200 rounded-lg px-3 py-2 focus:border-indigo-600 focus:outline-none transition">
                        <option value="">Select type</option>
                        {furniture.map(type => (<option key={type} value={type}>{type}</option>))}
                      </select>
                    </div>

                    {/* Length Input */}
                    <div className="md:col-span-2"> {/* Span 2 */}
                      <label className="block text-xs font-medium text-gray-600 mb-1 md:hidden">Length (ft)</label>
                      <input type="number" placeholder="L" value={item.length} min="0.1" step="0.1" onChange={(e) => handleFurnitureChange(item.id, 'length', e.target.value)} className="w-full border-2 border-gray-200 rounded-lg px-3 py-2 focus:border-indigo-600 focus:outline-none transition"/>
                    </div>

                    {/* Width Input */}
                    <div className="md:col-span-2"> {/* Span 2 */}
                      <label className="block text-xs font-medium text-gray-600 mb-1 md:hidden">Width (ft)</label>
                      <input type="number" placeholder="W" value={item.width} min="0.1" step="0.1" onChange={(e) => handleFurnitureChange(item.id, 'width', e.target.value)} className="w-full border-2 border-gray-200 rounded-lg px-3 py-2 focus:border-indigo-600 focus:outline-none transition"/>
                    </div>

                    {/* Height Input */}
                    <div className="md:col-span-1"> {/* Span 1 */}
                      <label className="block text-xs font-medium text-gray-600 mb-1 md:hidden">Height (ft)</label>
                      <input type="number" placeholder="H" value={item.height} min="0.1" step="0.1" onChange={(e) => handleFurnitureChange(item.id, 'height', e.target.value)} className="w-full border-2 border-gray-200 rounded-lg px-3 py-2 focus:border-indigo-600 focus:outline-none transition"/>
                    </div>

                    {/* Color Select */}
                     <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-gray-600 mb-1 md:hidden">Color</label>
                      <select value={item.color} onChange={(e) => handleFurnitureChange(item.id, 'color', e.target.value)} className="w-full border-2 border-gray-200 rounded-lg px-3 py-2 focus:border-indigo-600 focus:outline-none transition">
                        <option value="">Select color</option>
                        {colors.map(color => (<option key={color} value={color}>{color}</option>))}
                      </select>
                    </div>

                    {/* Material Select */}
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-gray-600 mb-1 md:hidden">Material</label>
                      <select value={item.material} onChange={(e) => handleFurnitureChange(item.id, 'material', e.target.value)} className="w-full border-2 border-gray-200 rounded-lg px-3 py-2 focus:border-indigo-600 focus:outline-none transition">
                        <option value="">Select material</option>
                        {materials.map(mat => (<option key={mat} value={mat}>{mat}</option>))}
                      </select>
                    </div>

                    {/* REMOVED Cost Input Div */}

                    {/* Remove Button */}
                    <div className="md:col-span-1"> {/* Span 1 */}
                      <label className="block text-xs font-medium text-transparent mb-1 md:hidden">Remove</label> {/* Spacing label */}
                      <button type="button" onClick={() => handleRemoveFurniture(item.id)} className="w-full bg-red-100 text-red-600 px-3 py-2 rounded-lg hover:bg-red-200 transition flex items-center justify-center space-x-1" title="Remove Item">
                        <Trash2 className="w-4 h-4" />
                        <span className="hidden lg:inline">Remove</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Button */}
              <button type="button" onClick={handleAddFurniture} className="mt-4 w-full bg-indigo-100 text-indigo-700 px-4 py-2 rounded-lg font-medium hover:bg-indigo-200 transition flex items-center justify-center space-x-2">
                <Plus className="w-5 h-5" />
                <span>Add Furniture Item</span>
              </button>
            </fieldset>
          </div>
          {/* --- END UPDATED FURNITURE SECTION --- */}

          {/* Additional Notes */}
          <div>
            <label className="text-lg font-semibold text-gray-900 mb-3 block"> Additional Notes </label>
            <textarea value={formData.additionalNotes} onChange={(e) => handleChange('additionalNotes', e.target.value)} rows={4} placeholder="Any specific requirements or preferences..." className="w-full border-2 border-gray-200 rounded-lg px-4 py-3 focus:border-indigo-600 focus:outline-none transition resize-none"/>
          </div>

          {/* Submit Button */}
          <button type="button" onClick={handleSubmit} disabled={loading} className="w-full bg-indigo-600 text-white py-4 rounded-lg font-bold text-lg hover:bg-indigo-700 transition shadow-lg hover:shadow-xl flex items-center justify-center space-x-2 disabled:bg-indigo-400 disabled:cursor-not-allowed">
            {loading ? ( <> <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> <span>Generating Designs...</span> </> )
                     : ( <> <span>Generate My Design</span> <Send className="w-5 h-5" /> </> )}
          </button>
        </div>
      </div>
    </div>
  );
}