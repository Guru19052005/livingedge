/* global THREE */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Home, Maximize2, Download, Share2, Heart, Star, ArrowLeft, Palette, Ruler, Sofa, RotateCcw, RotateCw, Move, Check, Grab, ThumbsUp, MessageSquare, Repeat2 } from 'lucide-react'; 
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';

const fetchWithCredentials = (url, options = {}) => {
  options.credentials = 'include';
  return fetch(url, options);
};

// --- COLOR MAPPER UTILITY (KEEP) ---
const mapColorToHex = (colorName) => {
  const lowerColor = colorName?.toLowerCase() || '';
  const colorMap = {
    'white': '#FFFFFF', 'beige': '#F5F5DC', 'gray': '#808080', 'blue': '#0000FF',
    'green': '#008000', 'brown': '#A52A2A', 'black': '#000000', 'oak': '#8B4513',
    'walnut': '#3f2204', 'cherry': '#6D071A', 'cherry wood': '#6D071A',
    'white paint': '#FEFEFE', 'black paint': '#1A1A1A', 'grey fabric': '#808080',
    'blue fabric': '#4A90E2', 'beige fabric': '#F5F5DC',
  };
  return colorMap[lowerColor] || colorMap[lowerColor.replace(' fabric', '').replace(' paint', '').replace(' wood', '')] || '#9CA3AF';
};

// --- 2D FURNITURE ICON COMPONENT (KEEP) ---
function FurnitureIcon({ type, x, y, rotation = 0, width_px, height_px, color = "#6B7280", onDragStart, itemId, isSelected, onRotate }) {
  const transform = `translate(${x}, ${y}) rotate(${rotation})`;
  let icon;

  switch (type) {
    case 'Sofa':
      const backrestHeight = height_px * 0.25;
      icon = (<g><rect x={-width_px/2} y={-height_px/2} width={width_px} height={height_px} rx="4" fill={color}/><rect x={-width_px/2} y={-height_px/2} width={width_px} height={backrestHeight} rx="2" fill={new THREE.Color(color).multiplyScalar(0.7).getStyle()}/></g>);
      break;
    case 'Bed':
      const pillowHeight = height_px * 0.2;
      icon = (<g><rect x={-width_px/2} y={-height_px/2} width={width_px} height={height_px} rx="4" fill={color}/><rect x={-width_px/2} y={-height_px/2} width={width_px} height={pillowHeight} rx="2" fill={new THREE.Color(color).multiplyScalar(0.7).getStyle()}/></g>);
      break;
    case 'TV Unit':
      icon = (<g><rect x={-width_px/2} y={-height_px/2} width={width_px} height={height_px} rx="3" fill={color}/><rect x={-width_px*0.7/2} y={-height_px*0.8/2} width={width_px*0.7} height={height_px*0.8} rx="2" fill="#1F2937"/></g>);
      break;
    case 'Chair':
    case 'Armchair':
      icon = <rect x={-width_px/2} y={-height_px/2} width={width_px} height={height_px} rx="2" fill={new THREE.Color(color).multiplyScalar(0.9).getStyle()}/>;
      break;
    default:
      icon = <rect x={-width_px/2} y={-height_px/2} width={width_px} height={height_px} rx="4" fill={color}/>;
  }
  
  const rotationHandleSize = 10;
  
  return (
    <g transform={transform} 
       onMouseDown={(e) => onDragStart(e, itemId)} 
       className="cursor-grab active:cursor-grabbing"
       style={{ transition: 'transform 0.1s ease-out' }}
    >
      {icon}
      {/* Selection Border */}
      {isSelected && (
        <rect 
          x={-width_px/2 - 2} y={-height_px/2 - 2} 
          width={width_px + 4} height={height_px + 4} 
          rx="6" fill="none" 
          stroke="#4F46E5" 
          strokeWidth="2" 
          strokeDasharray="4 2"
        />
      )}
      {/* Rotation Handle */}
      {isSelected && (
        <rect 
          x={width_px/2 - rotationHandleSize/2} 
          y={-rotationHandleSize/2} 
          width={rotationHandleSize} 
          height={rotationHandleSize} 
          rx="2"
          fill="#4F46E5"
          className="cursor-pointer"
          onMouseDown={(e) => {
            e.stopPropagation(); 
            onRotate(itemId);
          }}
        />
      )}
    </g>
  );
}

// --- MODIFIED LAYOUT GENERATION HELPER ---
function getLayoutForRoom(roomType, furnitureList, roomWidth, roomLength, designIndex = 0) {
  const find = (type) => furnitureList.find(f => f.type === type);
  let layout = [];
  const wallOffset = 0.5;
  const frontSpacing = 1.5;
  
  let sofa = find('Sofa');
  let bed = find('Bed');
  let diningTable = find('Dining Table');

  let mainItemPos = { x: 0, z: 0, rotation: 0, wall: 'none' };
  let mainItemW = 0;
  let mainItemD = 0;
  let mainItemType = '';
  
  const getFurnitureId = (item, index) => item.id || `layout-item-${index}`;

  const createLayoutItem = (item, calculatedProps) => ({
    type: item.type,
    color: item.color,
    material: item.material,
    height: item.height,
    length: item.length,
    width: item.width,
    cost: item.cost,
    id: getFurnitureId(item, layout.length),
    w: calculatedProps.w || parseFloat(item.length) || 1,
    h: calculatedProps.h || parseFloat(item.width) || 1,
    x: calculatedProps.x,
    z: calculatedProps.z,
    rotation: calculatedProps.rotation,
  });

  // --- 1. Place Main Item (Bed/Sofa) ---
  if (roomType === 'Bedroom' && bed) {
    mainItemType = 'Bed';
    const w = parseFloat(bed.length) || 6.7;
    const d = parseFloat(bed.width) || 5.2;
    mainItemW = w;
    mainItemD = d;
    mainItemPos = { x: 0, z: -roomWidth/2 + d/2 + wallOffset, rotation: 0, wall: 'back' };
    layout.push(createLayoutItem(bed, { w: mainItemW, h: mainItemD, ...mainItemPos }));
  } else if (sofa) {
    mainItemType = 'Sofa';
    const w = parseFloat(sofa.length) || 7;
    const d = parseFloat(sofa.width) || 3;
    mainItemW = w;
    mainItemD = d;
    mainItemPos = { x: 0, z: -roomWidth/2 + d/2 + wallOffset, rotation: 0, wall: 'back' };
    layout.push(createLayoutItem(sofa, { w: mainItemW, h: mainItemD, ...mainItemPos }));
  }

  // --- 2. Place Supporting Items relative to Main Item or Center ---
  let placedIds = layout.map(item => item.id);
  let nextX = -roomLength / 2 + 1.5; // Start placement near the side wall
  let placementRowZ = roomWidth / 2 - 2; // Z-coordinate for item placement

  // Add all other unplaced items
  furnitureList.forEach(item => {
    // Skip items already placed
    if (placedIds.includes(item.id)) return;

    const itemW = parseFloat(item.length) || 3;
    const itemH = parseFloat(item.width) || 2;
    
    let x, z, rotation;

    if (item.type === 'TV Unit' && mainItemPos.wall !== 'none') {
        x = mainItemPos.x;
        z = roomWidth/2 - itemH/2 - wallOffset;
        rotation = 180;
    } else if (item.type === 'Coffee Table' && mainItemType === 'Sofa') {
        x = mainItemPos.x;
        z = mainItemPos.z + mainItemD/2 + frontSpacing + itemH/2;
        rotation = 0;
    } else if (item.type === 'Dining Table') {
        // Place dining table in a clear spot
        x = roomLength / 4; // Place in a quadrant
        z = 0;
        rotation = 0;
        
        // --- ADD CHAIRS AROUND THE TABLE ---
        const tableW = itemW;
        const tableD = itemH;
        const chairW = 1.5;
        const chairD = 1.5;
        const chairOffset = tableD/2 + chairD/2 + 0.3;
        const sideOffset = tableW/4;

        const chairPositions = [
          { relX: -sideOffset, relZ: chairOffset, rot: 180 },
          { relX: sideOffset, relZ: chairOffset, rot: 180 },
          { relX: -sideOffset, relZ: -chairOffset, rot: 0 },
          { relX: sideOffset, relZ: -chairOffset, rot: 0 }
        ];

        chairPositions.forEach((pos, index) => {
          const chairX = x + pos.relX;
          const chairZ = z + pos.relZ;
          const chairRotation = pos.rot;
          const chairItem = {
            type: 'Chair',
            color: item.color || 'Oak',
            material: item.material || 'Oak',
            height: '3', // Give chairs a default height
            length: chairW.toString(),
            width: chairD.toString(),
            id: `chair-${item.id}-${index}` // Give chairs a unique ID
          };
          layout.push(createLayoutItem(chairItem, { w: chairW, h: chairD, x: chairX, z: chairZ, rotation: chairRotation }));
          placedIds.push(chairItem.id); // Mark chair as placed
        });

    } else {
        // Default sequential placement for other items
        const padding = 1.0; // Increase padding
        
        if (nextX + itemW + padding > roomLength / 2) {
            placementRowZ -= (itemH + padding + 2); // Move back based on item depth
            nextX = -roomLength / 2 + 1.5;
        }

        x = nextX + itemW / 2;
        z = placementRowZ - itemH / 2;
        rotation = 0; 
        
        nextX += itemW + padding;
    }

    const newItem = createLayoutItem(item, { w: itemW, h: itemH, x: x, z: z, rotation: rotation });
    layout.push(newItem);
    placedIds.push(item.id);
  });

  return layout;
}

// --- Main Component ---
export default function DesignVisualization({ onNavigate, onNavigateHome, formData, designId }) {
  const [viewMode, setViewMode] = useState(() => localStorage.getItem('viewMode') || '2d');
  const [selectedRoom, setSelectedRoom] = useState(0);
  
  const canvasRef = useRef(null);
  const [is3DLoading, setIs3DLoading] = useState(false);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const animationFrameId = useRef(null);
  const [autoRotate, setAutoRotate] = useState(true);
  
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(!!designId);
  
  const [designs, setDesigns] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // --- STATE FOR 2D INTERACTION ---
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [draggedItem, setDraggedItem] = useState({ id: null, offsetX: 0, offsetY: 0 }); 
  const svgRef = useRef(null);
  // --- END STATE FOR 2D INTERACTION ---
  
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comments, setComments] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [lastRecommendationId, setLastRecommendationId] = useState(null);

  // --- Data Loading Effect (KEEP) ---
  useEffect(() => {
    const generateDesigns = () => {
        let sourceData = formData;
        if (!sourceData) {
            const savedData = localStorage.getItem('designFormData');
            if (savedData) {
                try {
                    sourceData = JSON.parse(savedData);
                } catch (e) {
                    console.error('Error parsing saved data:', e);
                }
            }
        }
        
        if (sourceData) {
            const { length, width, height, style, budget, furnitureNeeds, roomType } = sourceData;
            const fLength = parseFloat(length) || 15;
            const fWidth = parseFloat(width) || 12;
            const fHeight = parseFloat(height) || 10;
            const area = fLength * fWidth;
            
            const styles = {
                'Modern': ['#F8F9FA', '#E9ECEF', '#495057'],
                'Minimalist': ['#FFFFFF', '#F5F5F5', '#9CA3AF'],
                'Traditional': ['#FFF8DC', '#DEB887', '#8B4513']
            };
            const colors = styles[style] || styles['Modern'];
            
            const budgets = { 'under50k': 40000, '50k-1L': 75000, '1L-2L': 150000, '2L-5L': 350000, 'above5L': 700000 };
            const base = budgets[budget] || 100000;
            
            const defaultFurniture = roomType === 'Bedroom' 
            ? [{ id: 1, type: 'Bed', length: '5.2', width: '6.7', height: '3.5', color: 'White', material: 'White Paint' },
                { id: 2, type: 'TV Unit', length: '5', width: '1.5', height: '2', color: 'Oak', material: 'Oak' }]
            : [{ id: 1, type: 'Sofa', length: '5', width: '2.5', height: '3', color: 'Gray', material: 'Grey Fabric' },
                { id: 2, type: 'Coffee Table', length: '3.5', width: '2', height: '1.5', color: 'Oak', material: 'Oak' },
                { id: 3, type: 'TV Unit', length: '6', width: '1.5', height: '2', color: 'Oak', material: 'Oak' }];
            
            // Use the furnitureNeeds from the form, NOT the default list
            const finalFurnitureList = (furnitureNeeds?.length > 0) ? furnitureNeeds : defaultFurniture;
            
            return [0, 1, 2].map(i => ({
                tempId: `gen-${Date.now()}-${i}`,
                name: `${style} ${roomType} - ${['Premium', 'Standard', 'Budget'][i]}`,
                style: style,
                colors: colors,
                furniture: finalFurnitureList, // Pass the correct list
                cost: `₹${Math.round(base * [1.1, 1.0, 0.85][i]).toLocaleString('en-IN')}`,
                dimensions: { length: fLength, width: fWidth, height: fHeight },
                rating: [4.8, 4.6, 4.4][i],
                area: area,
                layout: getLayoutForRoom(roomType, finalFurnitureList, fWidth, fLength, i)
            }));
        }
        
        // Fallback
        return [{
            tempId: `fallback-${Date.now()}`,
            name: 'Modern Living Room',
            style: 'Modern',
            colors: ['#F8F9FA', '#E9ECEF', '#495057'],
            furniture: [
                { id: 1, type: 'Sofa', length: '5', width: '2.5', height: '3', color: 'Gray', material: 'Grey Fabric' },
                { id: 2, type: 'Coffee Table', length: '3.5', width: '2', height: '1.5', color: 'Oak', material: 'Oak' }
            ],
            cost: '₹1,50,000',
            dimensions: { length: 15, width: 12, height: 10 },
            rating: 4.5,
            area: 180,
            layout: []
        }];
    };

    const loadDesign = async () => {
      if (designId) {
        setIsLoading(true);
        setError(null);
        try {
          const res = await fetchWithCredentials(`http://127.0.0.1:5000/api/saved-designs/${designId}`);
          if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Failed to load design');
          }
          
          const data = await res.json();
          // IMPORTANT: Re-run layout generation in case furniture list was updated
          data.layout = getLayoutForRoom(
            data.style, // Assuming style is roomType, or use a new field
            data.furniture, 
            data.dimensions.width, 
            data.dimensions.length
          );
          
          data.id = designId;
          setDesigns([data]);
          setSelectedRoom(0);
        } catch (err) {
          setError(err.message);
        } finally {
          setIsLoading(false);
        }
      } else {
        setIsLoading(true);
        try {
          const generatedDesigns = generateDesigns();
          setDesigns(generatedDesigns);
        } catch (err) {
          setError(err.message || "Failed to generate designs");
        } finally {
          setIsLoading(false);
        }
      }
    };
    
    loadDesign();
  }, [designId, formData]);

  // --- 3D Scene Effects (KEEP) ---
  useEffect(() => {
    if (viewMode !== '3d' || designs.length === 0 || !designs[selectedRoom]) {
      return;
    }

    setSelectedItemId(null); 
    setIs3DLoading(true);

    const timer = setTimeout(() => {
      if (canvasRef.current) {
        try {
          createScene(designs[selectedRoom]);
        } catch (error) {
          console.error('Error creating 3D scene:', error);
          setError('Failed to initialize 3D view. Your browser may not support WebGL.');
          setIs3DLoading(false);
        }
      }
    }, 100);

    return () => {
      clearTimeout(timer);
      cleanup3DScene();
    };
  }, [viewMode, selectedRoom, designs]); 

  const cleanup3DScene = useCallback(() => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
      animationFrameId.current = null;
    }

    if (controlsRef.current) {
      controlsRef.current.dispose();
      controlsRef.current = null;
    }

    if (rendererRef.current) {
      rendererRef.current.dispose();
      rendererRef.current = null;
    }

    if (sceneRef.current) {
      sceneRef.current.traverse((object) => {
        if (object.geometry) {
          object.geometry.dispose();
        }
        if (object.material) {
          if (Array.isArray(object.material)) {
            object.material.forEach(material => material.dispose());
          } else {
            object.material.dispose();
          }
        }
      });
      sceneRef.current = null;
    }

    cameraRef.current = null;
  }, []);

  const startAnimation = useCallback(() => {
    if (animationFrameId.current) return;
    
    const animate = () => {
      animationFrameId.current = requestAnimationFrame(animate);
      if (controlsRef.current) controlsRef.current.update();
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };
    animate();
  }, []);

  // --- IMPROVED: Create Scene (Dynamic Furniture Loading) ---
  const createScene = useCallback((design) => {
    if (!canvasRef.current || !design) {
      setIs3DLoading(false);
      return;
    }
    cleanup3DScene();

    const canvas = canvasRef.current;
    
    try {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
      if (!gl) throw new Error('WebGL not supported');
    } catch (e) {
      setError('WebGL is not supported in your browser. Please try a different browser.');
      setIs3DLoading(false);
      return;
    }

    try {
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xf0f4f8);
      scene.fog = new THREE.Fog(0xf0f4f8, 20, 100);
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(50, canvas.clientWidth / canvas.clientHeight, 0.1, 1000);
      camera.position.set(10, 12, 15);
      cameraRef.current = camera;

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setSize(canvas.clientWidth, canvas.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      rendererRef.current = renderer;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.minDistance = 5;
      controls.maxDistance = 50;
      controls.maxPolarAngle = Math.PI / 2 - 0.05;
      controls.autoRotate = autoRotate;
      controls.autoRotateSpeed = 0.5;
      controls.target.set(0, 2, 0);
      controls.update();
      controlsRef.current = controls;

      // Add lights
      scene.add(new THREE.AmbientLight(0xffffff, 0.2));
      const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
      hemiLight.position.set(0, 20, 0);
      scene.add(hemiLight);
      const dirLight = new THREE.DirectionalLight(0xffffff, 0.7);
      dirLight.position.set(15, 20, 10);
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.width = 1024;
      dirLight.shadow.mapSize.height = 1024;
      scene.add(dirLight);

      // Add floor and walls
      const { length: roomLength, width: roomWidth, height: roomHeight } = design.dimensions;
      
      const floorMat = new THREE.MeshStandardMaterial({ color: 0xdfb88a, roughness: 0.8, metalness: 0.1 });
      const floorGeom = new THREE.PlaneGeometry(roomLength, roomWidth);
      const floor = new THREE.Mesh(floorGeom, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);

      const wallColor = new THREE.Color(design.colors[0] || '#ffffff');
      const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.9, side: THREE.DoubleSide });
      const wallThickness = 0.5;
      
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(roomLength, roomHeight, wallThickness), wallMat);
      backWall.position.set(0, roomHeight / 2, -roomWidth / 2);
      backWall.receiveShadow = true;
      scene.add(backWall);

      // Helper function to create a basic box with given dimensions
      const createBoxMesh = (width, height, depth, color, xOffset = 0, yOffset = 0, zOffset = 0) => {
          const geometry = new THREE.BoxGeometry(width, height, depth);
          const material = new THREE.MeshStandardMaterial({
              color: color,
              roughness: 0.8,
              metalness: 0.1
          });
          const box = new THREE.Mesh(geometry, material);
          box.position.set(xOffset, yOffset + height / 2, zOffset);
          box.castShadow = true;
          box.receiveShadow = true;
          return box;
      };

      // --- DYNAMIC FURNITURE RENDERING (IMPROVED) ---
      design.layout.forEach(item => {
        const itemColor = mapColorToHex(item.color || 'gray');
        const furnitureGroup = new THREE.Group();
        furnitureGroup.userData.itemId = item.id;
        
        const itemW = parseFloat(item.w) || 1;
        const itemH = parseFloat(item.h) || 1; // depth
        // Use a default height from the item, or a fallback of 2
        let visualHeight = parseFloat(item.height) || 2; 

        let mesh;
        
        switch (item.type) {
            case 'Bed':
            case 'Sofa':
                {
                    const baseHeight = visualHeight * 0.4;
                    const backHeight = visualHeight * 0.6;
                    
                    const baseMesh = createBoxMesh(itemW, baseHeight, itemH, itemColor);
                    baseMesh.position.y = baseHeight / 2;
                    furnitureGroup.add(baseMesh);

                    const backMesh = createBoxMesh(itemW, backHeight, itemH * 0.2, itemColor);
                    backMesh.position.set(0, baseHeight + backHeight / 2, -itemH * 0.5 + itemH * 0.1); 
                    furnitureGroup.add(backMesh);
                }
                break;
            case 'Chair':
            case 'Armchair': 
                {
                    // Use a sensible default height for chairs
                    visualHeight = 3.0; 
                    const seatHeight = visualHeight * 0.3;
                    const backHeight = visualHeight * 0.6;
                    const seatMesh = createBoxMesh(itemW, seatHeight, itemH, itemColor);
                    seatMesh.position.y = seatHeight / 2;
                    furnitureGroup.add(seatMesh);
                    
                    const backMesh = createBoxMesh(itemW, backHeight, itemH * 0.15, itemColor);
                    backMesh.position.set(0, seatHeight + backHeight / 2, -itemH * 0.5 + itemH * 0.075);
                    furnitureGroup.add(backMesh);
                    
                    if (item.type === 'Armchair') {
                        const armHeight = visualHeight * 0.4;
                        const armWidth = itemW * 0.1;
                        const leftArm = createBoxMesh(armWidth, armHeight, itemH, itemColor);
                        leftArm.position.set(-itemW/2 + armWidth/2, armHeight / 2, 0);
                        furnitureGroup.add(leftArm);
                        const rightArm = createBoxMesh(armWidth, armHeight, itemH, itemColor);
                        rightArm.position.set(itemW/2 - armWidth/2, armHeight / 2, 0);
                        furnitureGroup.add(rightArm);
                    }
                }
                break;
            case 'Dining Table':
            case 'Desk':
                {
                    // Override height to be a standard 3ft table height
                    visualHeight = 3.0; 
                    const topHeight = visualHeight * 0.1; 
                    const tableTopY = visualHeight * 0.9; 
                    const topMesh = createBoxMesh(itemW, topHeight, itemH, itemColor);
                    topMesh.position.y = tableTopY;
                    furnitureGroup.add(topMesh);

                    const legDepth = 0.1;
                    const legHeight = tableTopY; 
                    const legOffsetW = itemW / 2 - legDepth;
                    const legOffsetH = itemH / 2 - legDepth;

                    furnitureGroup.add(createBoxMesh(legDepth, legHeight, legDepth, itemColor, legOffsetW, 0, legOffsetH));
                    furnitureGroup.add(createBoxMesh(legDepth, legHeight, legDepth, itemColor, -legOffsetW, 0, legOffsetH));
                    furnitureGroup.add(createBoxMesh(legDepth, legHeight, legDepth, itemColor, legOffsetW, 0, -legOffsetH));
                    furnitureGroup.add(createBoxMesh(legDepth, legHeight, legDepth, itemColor, -legOffsetW, 0, -legOffsetH));
                }
                break;
            case 'Side Table':
            case 'Coffee Table':
                {
                    // Override height to be a low 1.5ft
                    visualHeight = 1.5; 
                    const topHeight = visualHeight * 0.15;
                    const tableTopY = visualHeight * 0.85; 
                    const topMesh = createBoxMesh(itemW, topHeight, itemH, itemColor);
                    topMesh.position.y = tableTopY;
                    furnitureGroup.add(topMesh);

                    const legDepth = 0.08;
                    const legHeight = tableTopY;
                    const legOffsetW = itemW / 2 - legDepth;
                    const legOffsetH = itemH / 2 - legDepth;

                    furnitureGroup.add(createBoxMesh(legDepth, legHeight, legDepth, itemColor, legOffsetW, 0, legOffsetH));
                    furnitureGroup.add(createBoxMesh(legDepth, legHeight, legDepth, itemColor, -legOffsetW, 0, legOffsetH));
                    furnitureGroup.add(createBoxMesh(legDepth, legHeight, legDepth, itemColor, legOffsetW, 0, -legOffsetH));
                    furnitureGroup.add(createBoxMesh(legDepth, legHeight, legDepth, itemColor, -legOffsetW, 0, -legOffsetH));
                }
                break;
            case 'Bookshelf':
            case 'Wardrobe':
                {
                    // Override height to be a tall 6ft
                    visualHeight = 6.0; 
                    mesh = createBoxMesh(itemW, visualHeight, itemH, itemColor);
                    mesh.position.y = mesh.geometry.parameters.height / 2;
                    furnitureGroup.add(mesh);
                }
                break;
            case 'TV Unit':
                // Override height to be a low 1.8ft
                visualHeight = 1.8; 
                mesh = createBoxMesh(itemW, visualHeight, itemH, itemColor);
                mesh.position.y = mesh.geometry.parameters.height / 2;
                furnitureGroup.add(mesh);
                break;
            default:
                // Default box for any other type, using provided height
                mesh = createBoxMesh(itemW, visualHeight, itemH, itemColor);
                mesh.position.y = mesh.geometry.parameters.height / 2;
                furnitureGroup.add(mesh);
                break;
        }

        furnitureGroup.position.set(item.x, 0, item.z);
        furnitureGroup.rotation.y = THREE.MathUtils.degToRad(item.rotation || 0); 
        scene.add(furnitureGroup);
      });
      // --- END DYNAMIC FURNITURE RENDERING (IMPROVED) ---

      startAnimation();
      setIs3DLoading(false);
      
    } catch (error) {
      console.error('Error in createScene:', error);
      setError('Failed to create 3D scene: ' + error.message);
      setIs3DLoading(false);
      cleanup3DScene();
    }
  }, [autoRotate, startAnimation, cleanup3DScene]);

  // --- 2D INTERACTION LOGIC (KEEP) ---
  const getSvgCoordinates = (e) => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const svgToRoomCoordinates = (svgX, svgY) => {
    const currentDesign = designs[selectedRoom];
    if (!currentDesign) return { roomX: 0, roomZ: 0 };
    
    const { length, width } = currentDesign.dimensions;
    const sW = 600; const sH = 400; const p = 60;
    const uW = sW - p * 2; const uH = sH - p * 2;
    const s = Math.min(uW / length, uH / width);
    const rWp = length * s; const rHp = width * s;
    const rXp = (sW - rWp) / 2; const rYp = (sH - rHp) / 2;
    const rCXp = rXp + rWp / 2; const rCYp = rYp + rHp / 2;

    const roomX = (svgX - rCXp) / s;
    const roomZ = (svgY - rCYp) / s; 

    const item = currentDesign.layout.find(item => item.id === draggedItem.id);
    const halfW = (item?.w || 0.1) / 2;
    const halfH = (item?.h || 0.1) / 2;
    
    const maxRoomX = length / 2;
    const maxRoomZ = width / 2;
    
    const clampedX = Math.max(-maxRoomX + halfW, Math.min(maxRoomX - halfW, roomX));
    const clampedZ = Math.max(-maxRoomZ + halfH, Math.min(maxRoomZ - halfH, roomZ));
    
    return { roomX: clampedX, roomZ: clampedZ };
  };

  const handleDragStart = (e, itemId) => {
    e.preventDefault();
    const { x: svgX, y: svgY } = getSvgCoordinates(e);
    
    const item = designs[selectedRoom].layout.find(item => item.id === itemId);
    if (!item) return;

    const { roomX: itemCenterX, roomZ: itemCenterY } = svgToRoomCoordinates(svgX, svgY);
    const offsetX = itemCenterX - item.x;
    const offsetY = itemCenterY - item.z; 

    setDraggedItem({ id: itemId, offsetX, offsetY });
    setSelectedItemId(itemId);
  };
  
  const handleDrag = useCallback((e) => {
    if (!draggedItem.id) return;
    e.preventDefault();
    
    const { x: mouseSvgX, y: mouseSvgY } = getSvgCoordinates(e);
    
    const { roomX: mouseRoomX, roomZ: mouseRoomZ } = svgToRoomCoordinates(mouseSvgX, mouseSvgY);
    
    const newRoomX = mouseRoomX - draggedItem.offsetX;
    const newRoomZ = mouseRoomZ - draggedItem.offsetY;

    setDesigns(prevDesigns => {
      const newLayout = prevDesigns[selectedRoom].layout.map(item => {
        if (item.id === draggedItem.id) {
          const design = prevDesigns[selectedRoom];
          const maxRoomX = design.dimensions.length / 2;
          const maxRoomZ = design.dimensions.width / 2;
          const halfW = (item.w || 0.1) / 2;
          const halfH = (item.h || 0.1) / 2;

          const clampedX = Math.max(-maxRoomX + halfW, Math.min(maxRoomX - halfW, newRoomX));
          const clampedZ = Math.max(-maxRoomZ + halfH, Math.min(maxRoomZ - halfH, newRoomZ));

          return { ...item, x: clampedX, z: clampedZ };
        }
        return item;
      });
      return prevDesigns.map((d, index) => 
        index === selectedRoom ? { ...d, layout: newLayout } : d
      );
    });
  }, [draggedItem, selectedRoom]);

  const handleDragEnd = useCallback(() => {
    setDraggedItem({ id: null, offsetX: 0, offsetY: 0 });
  }, []);
  
  const handleRotate = useCallback((itemId) => {
    setDesigns(prevDesigns => {
      const newLayout = prevDesigns[selectedRoom].layout.map(item => {
        if (item.id === itemId) {
          const newRotation = (item.rotation + 90) % 360;
          return { ...item, rotation: newRotation };
        }
        return item;
      });
      return prevDesigns.map((d, index) => 
        index === selectedRoom ? { ...d, layout: newLayout } : d
      );
    });
  }, [selectedRoom]);


  useEffect(() => {
    if (viewMode === '2d') {
      window.addEventListener('mousemove', handleDrag);
      window.addEventListener('mouseup', handleDragEnd);
      
      return () => {
        window.removeEventListener('mousemove', handleDrag);
        window.removeEventListener('mouseup', handleDragEnd);
      };
    }
  }, [viewMode, handleDrag, handleDragEnd]);
  
  const handleSvgClick = (e) => {
      if (e.target.tagName === 'svg' || (designs[selectedRoom] && e.target.tagName === 'rect' && e.target.getAttribute('fill') === designs[selectedRoom].colors[0])) {
          setSelectedItemId(null);
      }
  };

  // --- END 2D INTERACTION LOGIC ---
  
  // --- Handlers (KEEP) ---
  const handlePlaceOrder = async () => {
    const currentDesign = designs[selectedRoom];
    if (!currentDesign) {
      alert("No design selected");
      return;
    }

    let finalFormData = formData;
    if (!finalFormData) {
      const savedData = localStorage.getItem('designFormData');
      if (savedData) {
        try {
          finalFormData = JSON.parse(savedData);
        } catch (e) {
          console.error("Error parsing form data", e);
        }
      }
    }
    
    if (!finalFormData && currentDesign) {
      finalFormData = {
        roomType: currentDesign.style,
        length: currentDesign.dimensions.length,
        width: currentDesign.dimensions.width,
        height: currentDesign.dimensions.height,
        style: currentDesign.style,
        budget: 'N/A',
        furnitureNeeds: currentDesign.furniture,
      };
    }
    
    if (!finalFormData || !currentDesign) {
      alert("Cannot place order: Missing design or form data.");
      return;
    }

    try {
      const response = await fetchWithCredentials('http://127.0.0.1:5000/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ design: currentDesign, form: finalFormData }),
      });
      
      const result = await response.json();

      if (response.ok) {
        setLastRecommendationId(result.recommendation_id);
        setShowConfirmation(true);
        setTimeout(() => {
          setShowConfirmation(false);
          setShowFeedback(true);
        }, 2500);
      } else {
        throw new Error(result.error || 'Failed to place order');
      }
    } catch (error) {
      console.error('Error placing order:', error);
      alert(`Error: ${error.message}`);
    }
  };

  const handleSaveDesign = async () => {
    const currentDesign = designs[selectedRoom];
    if (isSaving || isSaved || !currentDesign) return;
    
    setIsSaving(true);
    try {
      const isUpdating = !!currentDesign.id && !currentDesign.tempId;
      const url = isUpdating 
        ? `http://127.0.0.1:5000/api/saved-designs/${currentDesign.id}` 
        : 'http://127.0.0.1:5000/api/saved-designs';
      const method = isUpdating ? 'PUT' : 'POST';

      const response = await fetchWithCredentials(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ design: currentDesign }),
      });
      
      const result = await response.json();

      if (response.ok) {
        setIsSaved(true);
        if (method === 'POST' && result.design_id && currentDesign.tempId) {
          setDesigns(prevDesigns => prevDesigns.map((d, index) => 
            index === selectedRoom ? { ...d, id: result.design_id, tempId: undefined } : d
          ));
        }
        alert(isUpdating ? "Design updated successfully!" : "Design saved successfully!");
      } else {
        throw new Error(result.error || `Failed to ${isUpdating ? 'update' : 'save'} design`);
      }
    } catch (error) {
      console.error('Error saving design:', error);
      alert(`Error: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (rating === 0) {
      alert("Please select a rating (1-5 stars).");
      return;
    }
    if (!lastRecommendationId) {
      alert("Cannot submit feedback: Recommendation ID is missing.");
      return;
    }
    
    setIsSubmittingFeedback(true);
    try {
      const response = await fetchWithCredentials('http://127.0.0.1:5000/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recommendation_id: lastRecommendationId,
          rating: rating,
          comments: comments
        }),
      });
      
      const result = await response.json();
      if (response.ok) {
        alert("Thank you for your feedback!");
        setShowFeedback(false);
        setRating(0);
        setComments('');
        setLastRecommendationId(null);
        if (onNavigateHome) {
          onNavigateHome();
        }
      } else {
        throw new Error(result.error || 'Failed to submit feedback');
      }
    } catch (error) {
      console.error("Error submitting feedback:", error);
      alert(`Error: ${error.message}`);
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  // --- 2D Plan Rendering (Defined here) ---
  const render2DPlan = () => {
    const currentDesign = designs[selectedRoom];
    if (!currentDesign) return null;
    
    const { length, width } = currentDesign.dimensions;
    const p = 60;
    const wT = 8;
    const sW = 600;
    const sH = 400;
    const uW = sW - p * 2;
    const uH = sH - p * 2;
    const s = Math.min(uW / length, uH / width);
    const rWp = length * s;
    const rHp = width * s;
    const rXp = (sW - rWp) / 2;
    const rYp = (sH - rHp) / 2;
    const rCXp = rXp + rWp / 2;
    const rCYp = rYp + rHp / 2;

    return (
      <svg
        ref={svgRef}
        viewBox={`0 0 ${sW} ${sH}`}
        className="w-full h-full"
        onClick={handleSvgClick}
      >
        <rect x="0" y="0" width={sW} height={sH} fill="#F9FAFB" />
        <path
          d={`M${rXp-wT/2},${rYp-wT/2} h${rWp+wT} v${rHp+wT} h-${rWp+wT} v-${rHp+wT} M${rXp+wT/2},${rYp+wT/2} v${rHp-wT} h${rWp-wT} v-${rHp-wT} h-${rWp-wT}`}
          fill="#374151"
          fillRule="evenodd"
        />
        <rect x={rXp} y={rYp} width={rWp} height={rHp} fill={currentDesign.colors[0] || '#FFFFFF'} />
        
        {currentDesign.layout.map((item, index) => {
          const iwp = item.w * s;
          const ihp = item.h * s;
          const ixp = rCXp + (item.x * s);
          const iyp = rCYp + (item.z * s);
          
          const itemMaterialName = item.material?.toLowerCase() || '';
          const itemColorName = item.color;
          let finalHexColor;

          if (itemMaterialName.includes('fabric')) {
            finalHexColor = mapColorToHex(itemColorName || itemMaterialName);
          } else if (itemMaterialName.includes('wood') || itemMaterialName === 'oak' || itemMaterialName === 'walnut' || itemMaterialName === 'cherry' || itemMaterialName.includes('paint')) { // FIXED: Removed extra parenthesis
            finalHexColor = mapColorToHex(itemMaterialName);
          } else {
            finalHexColor = mapColorToHex(itemColorName);
          }

          return (
            <FurnitureIcon
              key={item.id || index}
              itemId={item.id || index}
              type={item.type}
              x={ixp}
              y={iyp}
              rotation={item.rotation}
              width_px={iwp}
              height_px={ihp}
              color={finalHexColor}
              onDragStart={handleDragStart}
              isSelected={selectedItemId === item.id}
              onRotate={handleRotate}
            />
          );
        })}
        
        <defs>
          <marker id="tick" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="1" markerHeight="10" orient="auto-start-reverse">
            <path d="M 0 0 L 10 10 M 0 10 L 10 0" stroke="#4B5563" strokeWidth="2" />
          </marker>
        </defs>
        <line x1={rXp} y1={rYp-p/2} x2={rXp+rWp} y2={rYp-p/2} stroke="#4B5563" strokeWidth="1" markerStart="url(#tick)" markerEnd="url(#tick)" />
        <text x={rCXp} y={rYp-p/2-5} textAnchor="middle" fontSize="12" fill="#4B5563" fontWeight="bold">{length} ft</text>
        <line x1={rXp-p/2} y1={rYp} x2={rXp-p/2} y2={rYp+rHp} stroke="#4B5563" strokeWidth="1" markerStart="url(#tick)" markerEnd="url(#tick)" />
        <text x={rXp-p/2-5} y={rCYp} textAnchor="middle" fontSize="12" fill="#4B5563" fontWeight="bold" transform={`rotate(-90, ${rXp-p/2-5}, ${rCYp})`}>{width} ft</text>
      </svg>
    );
  };

  // Loading/Error States (KEEP)
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center p-8 bg-white rounded-lg shadow-xl max-w-md">
          <h1 className="text-2xl font-bold text-red-700 mb-4">Error</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <div className="space-x-4">
            <button
              onClick={() => setViewMode('2d')}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
            >
              Try 2D View
            </button>
            <button
              onClick={onNavigateHome}
              className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentDesign = designs[selectedRoom];
  if (!currentDesign) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center p-8 bg-white rounded-lg shadow-xl">
          <h1 className="text-2xl font-bold text-red-700">Error</h1>
          <p className="text-gray-600 mt-2">Could not load design data.</p>
          <button onClick={onNavigateHome} className="mt-4 bg-indigo-600 text-white px-4 py-2 rounded-lg">
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  // --- Main Render (FIXED) ---
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Header */}
      <div className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              {!designId && (
                <button onClick={() => onNavigate && onNavigate('form')} className="text-gray-600 hover:text-indigo-600 flex items-center space-x-2">
                  <ArrowLeft className="w-5 h-5" />
                  <span>Back to Form</span>
                </button>
              )}
              <button onClick={() => onNavigateHome && onNavigateHome()} className="text-gray-600 hover:text-indigo-600 flex items-center space-x-2">
                <Home className="w-5 h-5" />
                <span>Home</span>
              </button>
              <h1 className="text-xl font-bold">Your Designs</h1>
            </div>
            <div className="flex space-x-3">
              <button className="p-2 hover:bg-gray-100 rounded-lg">
                <Share2 className="w-5 h-5" />
              </button>
              <button className="p-2 hover:bg-gray-100 rounded-lg">
                <Download className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-lg shadow-sm p-4">
              <div className="flex space-x-2">
                <button
                  onClick={() => setViewMode('2d')}
                  className={`px-6 py-2 rounded-lg font-semibold ${viewMode === '2d' ? 'bg-indigo-600 text-white' : 'bg-gray-100'}`}
                >
                  2D Plan
                </button>
                <button
                  onClick={() => setViewMode('3d')}
                  className={`px-6 py-2 rounded-lg font-semibold ${viewMode === '3d' ? 'bg-indigo-600 text-white' : 'bg-gray-100'}`}
                >
                  3D View
                </button>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-lg overflow-hidden">
              {viewMode === '2d' ? (
                <div className="relative aspect-video bg-gradient-to-br from-blue-50 to-purple-50 p-4">
                  
                  {/* FIXED: Call the render function */}
                  {render2DPlan()}
                  
                  <div className="absolute bottom-6 left-6 space-y-2 bg-white p-4 rounded-xl shadow-xl">
                    <p className="text-xs font-semibold text-indigo-600 mb-2">Controls</p>
                    <div className="flex items-center space-x-2 text-sm text-gray-700">
                        <Grab className="w-4 h-4 text-indigo-500" />
                        <span>Click & Drag to Move</span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm text-gray-700">
                        <Repeat2 className="w-4 h-4 text-indigo-500" />
                        <span>Click icon on selected item to Rotate</span>
                    </div>
                  </div>
                  {formData?.roomType && (
                    <div className="absolute top-4 left-4 bg-white px-6 py-3 rounded-xl shadow-lg">
                      <p className="text-xs text-gray-500">Room Type</p>
                      <p className="text-lg font-bold text-indigo-600">{formData.roomType}</p>
                    </div>
                  )}
                  <div className="absolute top-4 right-4 bg-indigo-600 text-white px-6 py-3 rounded-xl shadow-xl">
                    <p className="text-xs opacity-90">Style</p>
                    <p className="text-lg font-bold">{currentDesign.style}</p>
                  </div>
                </div>
              ) : (
                <div className="relative aspect-video bg-gray-900">
                  <canvas ref={canvasRef} className="w-full h-full" />
                  {is3DLoading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-indigo-900 bg-opacity-95">
                      <div className="text-center">
                        <div className="w-20 h-20 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-6"></div>
                        <p className="text-white text-xl font-bold">Creating 3D Scene...</p>
                      </div>
                    </div>
                  )}
                  <div className="absolute bottom-6 left-6 space-y-3">
                    <button
                      onClick={() => controlsRef.current?.reset()}
                      className="flex items-center space-x-2 px-5 py-3 bg-white rounded-xl shadow-xl"
                    >
                      <RotateCcw className="w-5 h-5 text-indigo-600" />
                      <span className="font-semibold">Reset</span>
                    </button>
                    <button
                      onClick={() => setAutoRotate(!autoRotate)}
                      className="flex items-center space-x-2 px-5 py-3 bg-white rounded-xl shadow-xl"
                    >
                      <Move className="w-5 h-5 text-indigo-600" />
                      <span className="font-semibold">{autoRotate ? 'Stop' : 'Auto'}</span>
                    </button>
                  </div>
                  <div className="absolute top-6 right-6 bg-indigo-600 text-white rounded-xl shadow-2xl p-5">
                    <div className="flex items-center space-x-3 mb-3">
                      <Maximize2 className="w-6 h-6" />
                      <span className="font-bold text-lg">3D Room</span>
                    </div>
                    <p className="text-sm opacity-90">
                      {currentDesign.dimensions.length} × {currentDesign.dimensions.width} ft
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Alternative Designs */}
            {!designId && (
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h3 className="text-lg font-bold mb-4">Alternative Designs</h3>
                <div className="grid grid-cols-3 gap-4">
                  {designs.map((design, index) => (
                    <button
                      key={design.tempId || design.id || index}
                      onClick={() => setSelectedRoom(index)}
                      className={`relative aspect-video rounded-xl overflow-hidden border-4 transition ${
                        selectedRoom === index ? 'border-indigo-600 shadow-2xl' : 'border-gray-200 hover:border-indigo-300'
                      }`}
                    >
                      <div className="w-full h-full bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center">
                        <div className="text-center">
                          <Home className="w-10 h-10 text-indigo-500 mx-auto mb-2" />
                          <p className="text-xs font-bold">Option {index + 1}</p>
                        </div>
                      </div>
                      {selectedRoom === index && (
                        <div className="absolute top-1 right-1 bg-indigo-600 text-white rounded-full p-1">
                          <Check className="w-3 h-3" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">{currentDesign.name}</h2>
                <button
                  onClick={handleSaveDesign}
                  disabled={isSaving || isSaved}
                  className="p-2 rounded-full hover:bg-red-50 disabled:opacity-50"
                  title={isSaved ? "Design is saved" : "Save this design"}
                >
                  <Heart
                    className={`w-6 h-6 transition-colors ${
                      isSaved ? 'text-red-600 fill-red-600' : 'text-gray-400 hover:text-red-500'
                    }`}
                  />
                </button>
              </div>
              
              <div className="flex items-center mb-4">
                {[1, 2, 3, 4, 5].map(s => (
                  <Star
                    key={s}
                    className={`w-5 h-5 ${s <= currentDesign.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                  />
                ))}
                <span className="text-sm ml-2">({currentDesign.rating})</span>
              </div>
              
              <div className="space-y-3 mb-6">
                <div className="flex items-center space-x-3">
                  <Palette className="w-5 h-5 text-indigo-600" />
                  <span className="text-sm font-semibold">Style:</span>
                  <span className="text-sm">{currentDesign.style}</span>
                </div>
                <div className="flex items-center space-x-3">
                  <Ruler className="w-5 h-5 text-indigo-600" />
                  <span className="text-sm font-semibold">Area:</span>
                  <span className="text-sm">
                    {currentDesign.dimensions.length} × {currentDesign.dimensions.width} ft ({currentDesign.area} sq ft)
                  </span>
                </div>
              </div>
              
              <div className="mb-6">
                <p className="text-sm font-semibold mb-3">Color Palette</p>
                <div className="flex space-x-3">
                  {currentDesign.colors.map((color, i) => (
                    <div
                      key={i}
                      className="w-12 h-12 rounded-lg shadow-md border"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
              
              <div className="mb-6">
                <div className="flex items-center space-x-2 mb-3">
                  <Sofa className="w-5 h-5 text-indigo-600" />
                  <p className="text-sm font-semibold">Furniture</p>
                </div>
                <ul className="space-y-2">
                  {currentDesign.furniture.map((item, i) => (
                    <li key={item.id || i} className="flex items-center space-x-2 text-sm">
                      <div
                        className="w-1.5 h-1.5 rounded-full border"
                        style={{ backgroundColor: mapColorToHex(item.color) }}
                      ></div>
                      <span>
                        {item.type}
                        <span className="text-gray-500">
                          {' '}({item.length || 'N/A'}ft x {item.width || 'N/A'}ft)
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm">Estimated Cost</span>
                  <span className="text-2xl font-bold">{currentDesign.cost}</span>
                </div>
                <button
                  onClick={handlePlaceOrder}
                  disabled={showConfirmation || showFeedback}
                  className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed"
                >
                  Place Order
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-8 max-w-sm text-center">
            <ThumbsUp className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Order Confirmed!</h2>
            <p className="text-gray-600">Your design order has been placed successfully.</p>
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {showFeedback && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmitFeedback} className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full">
            <h2 className="text-2xl font-bold text-gray-900 mb-4 text-center">Rate Your Design</h2>
            <p className="text-center text-gray-600 mb-6">How satisfied are you with this generated design?</p>
            <div className="flex justify-center space-x-2 mb-6">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                  className="p-1 text-gray-300 hover:text-yellow-400 transition-colors"
                >
                  <Star
                    className={`w-8 h-8 ${
                      (hoverRating || rating) >= star ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <div className="mb-6">
              <label htmlFor="comments" className="block text-sm font-medium text-gray-700 mb-2">
                Additional Comments (Optional)
              </label>
              <textarea
                id="comments"
                rows={3}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="What did you like or dislike?"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none"
              ></textarea>
            </div>
            <button
              type="submit"
              disabled={isSubmittingFeedback || rating === 0}
              className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition disabled:bg-indigo-400 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {isSubmittingFeedback ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <MessageSquare className="w-5 h-5" />
              )}
              <span>{isSubmittingFeedback ? 'Submitting...' : 'Submit Feedback'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowFeedback(false);
                setRating(0);
                setComments('');
                if (onNavigateHome) onNavigateHome();
              }}
              className="w-full mt-3 text-center text-gray-600 py-2 rounded-lg hover:bg-gray-100 transition"
            >
              Skip
            </button>
          </form>
        </div>
      )}
    </div>
  );
}