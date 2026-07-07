import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let scene, camera, renderer, controls;

// 3D Objects that need dynamic updates
let digesterContainer;    // Parent group for Can 1
let digesterMesh;         // Can 1 Body
let slurryMesh;           // Liquid Slurry inside Can 1
let gasDomeMesh;          // Inverted floating drum inside Can 2
let gasPipeTube;          // Connective gas line

// Mesh references for world coordinates projection (Annotation anchors)
let inletFunnelMesh;
let overflowElbowMesh;
let valveBodyMesh;

// Dimensions and positions
const TANK_SPACING = 3.2; // Spacing between Digester and Gas storage

// Initial Camera configuration
const initialCameraPos = { x: 0, y: 3.2, z: 6.5 };
const initialTarget = { x: 0, y: 0.5, z: 0 };

export function initViewer(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // 1. Create Scene & WebGL Renderer
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080c14); // Dark deep space theme matching style.css
    scene.fog = new THREE.FogExp2(0x080c14, 0.07);

    // 2. Camera Setup
    camera = new THREE.PerspectiveCamera(
        45,
        container.clientWidth / container.clientHeight,
        0.1,
        100
    );
    camera.position.set(initialCameraPos.x, initialCameraPos.y, initialCameraPos.z);

    // 3. Renderer Setup
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // 4. Orbit Controls
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 + 0.1; // Don't go too far below ground
    controls.minDistance = 3.5;
    controls.maxDistance = 20;
    controls.target.set(initialTarget.x, initialTarget.y, initialTarget.z);

    // 5. Lighting Setup
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.95);
    dirLight1.position.set(6, 12, 8);
    dirLight1.castShadow = true;
    dirLight1.shadow.mapSize.width = 2048;
    dirLight1.shadow.mapSize.height = 2048;
    dirLight1.shadow.camera.near = 0.5;
    dirLight1.shadow.camera.far = 25;
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x38bdf8, 0.55); // Cool blue accent fill
    dirLight2.position.set(-6, 6, -6);
    scene.add(dirLight2);

    const pointLight = new THREE.PointLight(0x4ade80, 0.4, 8); // Biological green glow near center
    pointLight.position.set(-TANK_SPACING / 2, 0.5, 0);
    scene.add(pointLight);

    // 6. Base / Ground Plane
    createGround();

    // 7. Generate Procedural Model Elements
    buildModel();

    // 8. Handle Window Resize
    window.addEventListener('resize', onWindowResize);

    // 9. Start Animation Frame Loop
    animate();
}

function createGround() {
    const gridHelper = new THREE.GridHelper(30, 30, 0x1e293b, 0x0f172a);
    gridHelper.position.y = -1.5;
    scene.add(gridHelper);

    const floorGeo = new THREE.PlaneGeometry(50, 50);
    const floorMat = new THREE.MeshStandardMaterial({
        color: 0x06090f,
        roughness: 0.9,
        metalness: 0.1
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.51;
    floor.receiveShadow = true;
    scene.add(floor);
}

function buildModel() {
    // -------------------------------------------------------------
    // DIGESTER TANK (Can 1 Group - Placed Left)
    // -------------------------------------------------------------
    digesterContainer = new THREE.Group();
    digesterContainer.position.set(-TANK_SPACING / 2, 0, 0);
    scene.add(digesterContainer);

    // Jerrycan Outer Body (Glassmorphic translucent plastic)
    const bodyGeo = new THREE.BoxGeometry(1.4, 2.4, 1.1);
    const bodyMat = new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,       // HDPE Jerrycan Blue
        roughness: 0.25,
        metalness: 0.05,
        transparent: true,
        opacity: 0.38,
        transmission: 0.65,    // High transmission to see slurry inside
        ior: 1.48,
        thickness: 0.12,
        side: THREE.DoubleSide
    });
    digesterMesh = new THREE.Mesh(bodyGeo, bodyMat);
    digesterMesh.castShadow = true;
    digesterMesh.receiveShadow = true;
    digesterContainer.add(digesterMesh);

    // Standard PVC pipe material
    const pipeMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,       // Light grey PVC
        roughness: 0.45,
        metalness: 0.05
    });

    // Add HDPE Top Handle (Bridge handle typical of Jerrycans)
    const handleGroup = new THREE.Group();
    handleGroup.position.set(0, 1.2, 0);
    
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.10), bodyMat);
    postL.position.set(-0.25, 0.07, 0);
    handleGroup.add(postL);
    
    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.10), bodyMat);
    postR.position.set(0.25, 0.07, 0);
    handleGroup.add(postR);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.10), bodyMat);
    grip.position.set(0, 0.14, 0);
    handleGroup.add(grip);
    
    digesterContainer.add(handleGroup);

    // Inlet PVC Pipe Assembly (Group containing pipe and funnel for perfect alignment)
    const inletGroup = new THREE.Group();
    inletGroup.position.set(-0.4, 0.2, 0);
    inletGroup.rotation.z = -0.15;

    const inletGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.4, 16);
    const inletPipe = new THREE.Mesh(inletGeo, pipeMat);
    inletPipe.position.set(0, 0, 0);
    inletPipe.castShadow = true;
    inletPipe.receiveShadow = true;
    inletGroup.add(inletPipe);

    const funnelGeo = new THREE.CylinderGeometry(0.18, 0.08, 0.3, 16);
    const funnel = new THREE.Mesh(funnelGeo, pipeMat);
    funnel.position.set(0, 1.35, 0); // Placed exactly on top of the 2.4-length pipe (1.2 half-height + 0.15 half-height of funnel)
    funnel.castShadow = true;
    funnel.receiveShadow = true;
    inletGroup.add(funnel);
    inletFunnelMesh = funnel; // Anchor

    digesterContainer.add(inletGroup);

    // -----------------------------------------------------------------
    // Overflow Outlet: Single continuous pipe from wall → elbow → drain
    // Digester box right wall at x = +0.7, overflow at y = 0.4
    // -----------------------------------------------------------------
    const OVERFLOW_Y = 0.4;
    const WALL_X = 0.7;
    const PIPE_R = 0.045;
    const CORNER_X = WALL_X + 0.35;  // 1.05 — where the bend happens
    const DRAIN_BOTTOM = -1.0;        // Below tank bottom

    // Bulkhead seal ring where pipe exits the wall
    const bulkheadGeo = new THREE.TorusGeometry(PIPE_R + 0.02, 0.015, 8, 16);
    const bulkhead = new THREE.Mesh(bulkheadGeo, pipeMat);
    bulkhead.position.set(WALL_X, OVERFLOW_Y, 0);
    bulkhead.rotation.y = Math.PI / 2;
    digesterContainer.add(bulkhead);

    // Single continuous path: wall exit → horizontal → smooth 90° bend → vertical drain
    const overflowPath = new THREE.CatmullRomCurve3([
        new THREE.Vector3(WALL_X - 0.05, OVERFLOW_Y, 0),     // Just inside wall
        new THREE.Vector3(WALL_X + 0.15, OVERFLOW_Y, 0),     // Horizontal run
        new THREE.Vector3(CORNER_X - 0.05, OVERFLOW_Y, 0),   // Approach corner
        new THREE.Vector3(CORNER_X, OVERFLOW_Y - 0.02, 0),   // Bend entry
        new THREE.Vector3(CORNER_X + 0.02, OVERFLOW_Y - 0.12, 0), // Mid-bend
        new THREE.Vector3(CORNER_X, OVERFLOW_Y - 0.25, 0),   // Bend exit
        new THREE.Vector3(CORNER_X, OVERFLOW_Y - 0.5, 0),    // Vertical run
        new THREE.Vector3(CORNER_X, DRAIN_BOTTOM, 0)          // Drain bottom
    ]);
    const overflowGeo = new THREE.TubeGeometry(overflowPath, 48, PIPE_R, 16, false);
    const overflowPipe = new THREE.Mesh(overflowGeo, pipeMat);
    overflowPipe.castShadow = true;
    digesterContainer.add(overflowPipe);

    // Thicker elbow sleeve ring at the bend for visual realism
    const sleeveGeo = new THREE.TorusGeometry(PIPE_R + 0.015, 0.012, 8, 16);
    const sleeveTop = new THREE.Mesh(sleeveGeo, pipeMat);
    sleeveTop.position.set(CORNER_X - 0.06, OVERFLOW_Y, 0);
    sleeveTop.rotation.y = Math.PI / 2;
    digesterContainer.add(sleeveTop);

    const sleeveBottom = new THREE.Mesh(sleeveGeo.clone(), pipeMat);
    sleeveBottom.position.set(CORNER_X, OVERFLOW_Y - 0.26, 0);
    digesterContainer.add(sleeveBottom);

    // Annotation anchor at the elbow corner
    const elbowHelper = new THREE.Group();
    elbowHelper.position.set(CORNER_X, OVERFLOW_Y, 0);
    digesterContainer.add(elbowHelper);
    overflowElbowMesh = elbowHelper;

    // Slurry/Digestate Liquid mesh inside Can 1
    const slurryGeo = new THREE.BoxGeometry(1.36, 1.0, 1.06);
    const slurryMat = new THREE.MeshStandardMaterial({
        color: 0x4d7c0f,       // Biogas organic brown-green slurry
        roughness: 0.9,
        transparent: true,
        opacity: 0.85
    });
    slurryMesh = new THREE.Mesh(slurryGeo, slurryMat);
    slurryMesh.position.set(0, -0.6, 0); // Start anchored towards bottom
    digesterContainer.add(slurryMesh);

    // Brass Gas Port Outflow on top of Digester
    const brassMat = new THREE.MeshStandardMaterial({
        color: 0xd97706,       // Brass/gold
        roughness: 0.2,
        metalness: 0.8
    });
    const gasPortGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.2, 16);
    const gasPort = new THREE.Mesh(gasPortGeo, brassMat);
    gasPort.position.set(0.3, 1.25, 0);
    digesterContainer.add(gasPort);

    // -------------------------------------------------------------
    // GAS STORAGE TANK (Can 2 Group - Placed Right)
    // -------------------------------------------------------------
    const storageContainer = new THREE.Group();
    storageContainer.position.set(TANK_SPACING / 2, 0, 0);
    scene.add(storageContainer);

    // Outer Jacket Barrel (Water Seal)
    const outerGeo = new THREE.CylinderGeometry(0.8, 0.8, 2.2, 24, 1, true); // open-ended cylinder
    const outerMat = new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,
        roughness: 0.4,
        metalness: 0.1,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide
    });
    const outerJacket = new THREE.Mesh(outerGeo, outerMat);
    outerJacket.position.y = -0.1;
    outerJacket.castShadow = true;
    outerJacket.receiveShadow = true;
    storageContainer.add(outerJacket);

    // Water level representation inside outer jacket (Blue transparent cylinder disk)
    const waterGeo = new THREE.CylinderGeometry(0.79, 0.79, 1.6, 24);
    const waterMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        transparent: true,
        opacity: 0.45,
        roughness: 0.1
    });
    const waterSeal = new THREE.Mesh(waterGeo, waterMat);
    waterSeal.position.y = -0.4;
    storageContainer.add(waterSeal);

    // Inner Floating Drum (Inverted Gas holding container)
    const innerGeo = new THREE.CylinderGeometry(0.72, 0.72, 1.8, 24);
    const innerMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,       // Metallic silver finish
        roughness: 0.45,
        metalness: 0.75
    });
    gasDomeMesh = new THREE.Mesh(innerGeo, innerMat);
    gasDomeMesh.castShadow = true;
    gasDomeMesh.receiveShadow = true;
    gasDomeMesh.position.y = -0.3; // Nested initially
    storageContainer.add(gasDomeMesh);

    // Add Handle to the Floating Gas Dome (Silver metal loop)
    const storageHandleGroup = new THREE.Group();
    storageHandleGroup.position.set(0, 0.9, 0);
    
    const postL2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.10), innerMat);
    postL2.position.set(-0.2, 0.07, 0);
    storageHandleGroup.add(postL2);
    
    const postR2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.10), innerMat);
    postR2.position.set(0.2, 0.07, 0);
    storageHandleGroup.add(postR2);

    const grip2 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.10), innerMat);
    grip2.position.set(0, 0.14, 0);
    storageHandleGroup.add(grip2);
    
    gasDomeMesh.add(storageHandleGroup);

    // Brass Gas Port on top of Floating Drum
    const storageGasPort = new THREE.Mesh(gasPortGeo, brassMat);
    storageGasPort.position.set(0, 0.95, 0);
    gasDomeMesh.add(storageGasPort);

    // -------------------------------------------------------------
    // CONNECTIVE GAS PIPING (Valves and Tubing)
    // -------------------------------------------------------------
    createGasPiping();
}

function createGasPiping() {
    const pipeGroup = new THREE.Group();
    scene.add(pipeGroup);

    // A curve pathway for the flexible black gas hose
    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-TANK_SPACING / 2 + 0.3, 1.35, 0),   // Top of digester port
        new THREE.Vector3(-TANK_SPACING / 2 + 0.4, 2.0, 0),    // Curve high point 1
        new THREE.Vector3(0, 2.2, 0.2),                         // Middle bridge height
        new THREE.Vector3(TANK_SPACING / 2 - 0.4, 2.0, 0),     // Curve high point 2
        new THREE.Vector3(TANK_SPACING / 2, 1.2, 0)            // Storage port entry (dynamic connection)
    ]);

    const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.03, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,       // Black rubber gas tube
        roughness: 0.8
    });
    gasPipeTube = new THREE.Mesh(tubeGeo, tubeMat);
    pipeGroup.add(gasPipeTube);

    // Add a visual schematic 3-way valve block in the center of the line
    const valveGroup = new THREE.Group();
    valveGroup.position.set(0, 2.2, 0.2);
    
    const blockGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const brassMat = new THREE.MeshStandardMaterial({
        color: 0xd97706,
        roughness: 0.2,
        metalness: 0.8
    });
    const valveBody = new THREE.Mesh(blockGeo, brassMat);
    valveGroup.add(valveBody);
    valveBodyMesh = valveBody; // Anchor

    // Valve handle lever (Red plastic toggle)
    const handleGeo = new THREE.BoxGeometry(0.18, 0.03, 0.04);
    const redMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        roughness: 0.4
    });
    const handle = new THREE.Mesh(handleGeo, redMat);
    handle.position.set(0, 0.08, 0);
    valveGroup.add(handle);

    pipeGroup.add(valveGroup);
}

// -------------------------------------------------------------
// REAL-TIME UPDATE BINDINGS
// -------------------------------------------------------------
export function updateViewer(activeVol, totalVol, gasYield) {
    if (!digesterContainer || !slurryMesh || !gasDomeMesh) return;

    // 1. Scale the Digester Tank size slightly to visually reflect total container capacity
    const baseVolume = 50.0;
    const sizeRatio = Math.max(20.0, Math.min(250.0, totalVol)) / baseVolume;
    const scaleFactor = Math.cbrt(sizeRatio);
    digesterContainer.scale.set(scaleFactor, scaleFactor, scaleFactor);

    // Adjust container Y position so it rests flat on the floor helper grid
    const baseHalfHeight = 1.2;
    const groundOffset = -1.5;
    digesterContainer.position.y = groundOffset + (baseHalfHeight * scaleFactor);

    // 2. Adjust Slurry liquid height to reflect actual calculated active volume (Vd) vs total volume (Vt)
    const liquidFraction = Math.max(0.1, Math.min(0.9, activeVol / totalVol));
    const maxSlurryHeight = 2.0;
    const currentSlurryHeight = maxSlurryHeight * liquidFraction;
    
    slurryMesh.scale.y = currentSlurryHeight;
    slurryMesh.position.y = -1.1 + (currentSlurryHeight / 2);

    // 3. Move the floating gas dome (Can 2) vertically to represent gas yield pressure
    const baseEmptyY = -0.35;
    const maxFloatY = 0.55;
    const gasFillRatio = Math.min(1.0, gasYield / 300.0);
    const targetY = baseEmptyY + (maxFloatY - baseEmptyY) * gasFillRatio;
    gasDomeMesh.position.y = targetY;

    // 4. Redraw/stretch gas pipe connector to keep connected with the floating dome
    rebuildGasPipePath(targetY);
}

function rebuildGasPipePath(storageY) {
    if (gasPipeTube && scene) {
        scene.remove(gasPipeTube);
    }

    const storagePortY = storageY + 0.95;
    
    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-TANK_SPACING / 2 + (0.3 * digesterContainer.scale.x), digesterContainer.position.y + (1.25 * digesterContainer.scale.y), 0),
        new THREE.Vector3(-TANK_SPACING / 2 + 0.4, 2.0, 0),
        new THREE.Vector3(0, 2.3, 0.1),
        new THREE.Vector3(TANK_SPACING / 2 - 0.4, Math.max(2.0, storagePortY + 0.5), 0),
        new THREE.Vector3(TANK_SPACING / 2, storagePortY, 0)
    ]);

    const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.03, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.8
    });
    
    gasPipeTube = new THREE.Mesh(tubeGeo, tubeMat);
    scene.add(gasPipeTube);
}

// -------------------------------------------------------------
// 3D ANNOTATION COORDINATE EXTRACTOR
// -------------------------------------------------------------
function updateHUDAnnotations() {
    if (!scene || !camera || !renderer) return;

    const overlay = document.getElementById('annotations-overlay');
    if (!overlay) return;

    const width = renderer.domElement.clientWidth;
    const height = renderer.domElement.clientHeight;

    const project = (mesh, yOffset = 0) => {
        if (!mesh) return { x: 0, y: 0, visible: false };
        
        const tempV = new THREE.Vector3();
        mesh.getWorldPosition(tempV);
        tempV.y += yOffset;
        
        // Frustum visibility check (don't display behind camera)
        const frustum = new THREE.Frustum();
        const matrix = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        frustum.setFromProjectionMatrix(matrix);
        
        const inFrustum = frustum.containsPoint(tempV);
        if (!inFrustum) return { x: 0, y: 0, visible: false };

        tempV.project(camera);
        
        const x = (tempV.x * 0.5 + 0.5) * width;
        const y = (tempV.y * -0.5 + 0.5) * height;
        
        return { x, y, visible: true };
    };

    const points = {
        inlet: project(inletFunnelMesh, 0.25),
        digester: project(digesterMesh, 0.0),
        overflow: project(overflowElbowMesh, 0.15),
        valve: project(valveBodyMesh, 0.25),
        storage: project(gasDomeMesh, 0.3)
    };

    for (const [key, pos] of Object.entries(points)) {
        const el = document.getElementById(`anno-${key}`);
        if (!el) continue;
        if (pos.visible) {
            el.style.left = `${pos.x}px`;
            el.style.top = `${pos.y}px`;
            el.classList.add('visible');
        } else {
            el.classList.remove('visible');
        }
    }
}

export function resetCamera() {
    if (!controls || !camera) return;
    controls.target.set(initialTarget.x, initialTarget.y, initialTarget.z);
    camera.position.set(initialCameraPos.x, initialCameraPos.y, initialCameraPos.z);
    controls.update();
}

function onWindowResize() {
    const container = document.getElementById('canvas-container');
    if (!container || !camera || !renderer) return;

    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
}

// -------------------------------------------------------------
// ENGINE ANIMATION LOOP
// -------------------------------------------------------------
function animate() {
    requestAnimationFrame(animate);

    if (controls) {
        controls.update();
    }

    // Gentle floating drum micro-animation representing gas pressure
    if (scene && gasDomeMesh) {
        const time = Date.now() * 0.001;
        if (gasDomeMesh.position.y > -0.3) {
            gasDomeMesh.position.y += Math.sin(time * 2.0) * 0.0015;
        }
    }

    // Dynamic 3D HUD tracking
    updateHUDAnnotations();

    if (renderer && scene && camera) {
        renderer.render(scene, camera);
    }
}
