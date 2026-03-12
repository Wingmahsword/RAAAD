/* =============================================
   RAAAD! ENERGY — WebGL 3D Can (Transparent Bg)
   Three.js interactive cans with product image
   wrapped as label texture, floating over the
   HTML video background.
   ============================================= */

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// -------- INIT --------
const container = document.getElementById('heroWebGL');
if (!container) throw new Error('heroWebGL container not found');

const width = () => container.clientWidth;
const height = () => container.clientHeight;

// Upscale for sharp rendering
const UPSCALE = Math.min(window.devicePixelRatio * 2, 4);

// Scene (Background transparent so HTML video shows through)
const scene = new THREE.Scene();
scene.background = null;

// Camera
const camera = new THREE.PerspectiveCamera(35, width() / height(), 0.1, 100);
camera.position.set(0, 0, 5.5);

// Renderer
const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true, // MUST BE TRUE to see behind
    powerPreference: 'high-performance',
});
// Must set clear alpha to 0 for full transparency
renderer.setClearColor(0x000000, 0);
renderer.setSize(width(), height());
renderer.setPixelRatio(UPSCALE);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.4;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

// -------- POST-PROCESSING (Bloom) --------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width(), height()),
    0.35,  // strength
    0.5,   // radius
    0.88   // threshold
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// -------- ENVIRONMENT MAP --------
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();

const envGeo = new THREE.SphereGeometry(50, 64, 32);
const envMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
        colorTop: { value: new THREE.Color(0x1a1a2e) },
        colorMid: { value: new THREE.Color(0x2a2a3a) },
        colorBot: { value: new THREE.Color(0x0a0a0a) },
        accentColor: { value: new THREE.Color(0xe63333) },
    },
    vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
    fragmentShader: `
    uniform vec3 colorTop, colorMid, colorBot, accentColor;
    varying vec3 vWorldPos;
    void main() {
      float y = normalize(vWorldPos).y;
      vec3 col = mix(colorBot, colorMid, smoothstep(-1.0, 0.0, y));
      col = mix(col, colorTop, smoothstep(0.0, 1.0, y));
      float accent = smoothstep(0.2, 0.8, normalize(vWorldPos).x) * 0.12;
      col = mix(col, accentColor, accent * smoothstep(-0.1, 0.6, y));
      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
envScene.add(new THREE.Mesh(envGeo, envMat));

[
    { pos: [12, 10, 8], color: 0xffffff, size: 3 },
    { pos: [-10, 8, -6], color: 0xccddff, size: 2.5 },
    { pos: [0, -5, 12], color: 0xe63333, size: 1.5 },
    { pos: [8, 3, -10], color: 0xffeedd, size: 2 },
].forEach(({ pos, color, size }) => {
    const m = new THREE.Mesh(
        new THREE.SphereGeometry(size, 16, 16),
        new THREE.MeshBasicMaterial({ color })
    );
    m.position.set(...pos);
    envScene.add(m);
});

const envMap = pmremGenerator.fromScene(envScene, 0.04).texture;
pmremGenerator.dispose();

// -------- LIGHTING --------
scene.add(new THREE.AmbientLight(0xffffff, 0.5));

const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
keyLight.position.set(4, 5, 6);
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x9999cc, 0.5);
fillLight.position.set(-4, 3, 4);
scene.add(fillLight);

const rimLight = new THREE.DirectionalLight(0xe63333, 0.7);
rimLight.position.set(0, 3, -5);
scene.add(rimLight);

scene.add(Object.assign(new THREE.PointLight(0xffffff, 0.6, 15), { position: new THREE.Vector3(0, 4, 3) }));
scene.add(Object.assign(new THREE.PointLight(0xe63333, 0.4, 8), { position: new THREE.Vector3(0, -2, 2) }));

// -------- CAN GEOMETRY --------
function createCanGeometry() {
    const points = [];
    const R = 0.52, topR = 0.46, lipR = 0.48, H = 1.55, bev = 0.05;

    points.push(new THREE.Vector2(0, 0));
    points.push(new THREE.Vector2(R - bev, 0));
    points.push(new THREE.Vector2(R, bev));
    points.push(new THREE.Vector2(R, H * 0.12));
    points.push(new THREE.Vector2(R, H * 0.83));
    points.push(new THREE.Vector2(R - 0.015, H * 0.86));
    points.push(new THREE.Vector2(topR + 0.02, H * 0.91));
    points.push(new THREE.Vector2(topR, H * 0.93));
    points.push(new THREE.Vector2(topR - 0.015, H * 0.94));
    points.push(new THREE.Vector2(lipR, H * 0.96));
    points.push(new THREE.Vector2(lipR, H * 0.98));
    points.push(new THREE.Vector2(topR, H * 0.99));
    points.push(new THREE.Vector2(topR, H));
    points.push(new THREE.Vector2(0, H));

    const geo = new THREE.LatheGeometry(points, 128);
    geo.computeVertexNormals();
    geo.translate(0, -H / 2, 0);

    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        let angle = Math.atan2(z, x);
        uv.setXY(i, (angle + Math.PI) / (2 * Math.PI), (y + H / 2) / H);
    }
    uv.needsUpdate = true;
    return geo;
}

const canGeo = createCanGeometry();

// -------- TEXTURES --------
const textureLoader = new THREE.TextureLoader();
const labelTexture = textureLoader.load('images/trans-can.png', (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
});

// -------- MATERIALS --------
const canMaterial = new THREE.MeshPhysicalMaterial({
    map: labelTexture,
    color: 0xf0f0f0,
    metalness: 0.85,
    roughness: 0.08,
    envMap,
    envMapIntensity: 1.8,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 1.0,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    transmission: 0.15,
    thickness: 0.3,
    ior: 1.4,
});

const canMaterial2 = canMaterial.clone();
canMaterial2.opacity = 0.88;
canMaterial2.transmission = 0.2;

// -------- CAN GROUP --------
const canGroup = new THREE.Group();

const can1 = new THREE.Mesh(canGeo, canMaterial);
can1.rotation.set(0, 0.3, -0.08);
can1.position.set(-0.35, 0, 0);
canGroup.add(can1);

const can2 = new THREE.Mesh(canGeo.clone(), canMaterial2);
can2.rotation.set(0.1, -0.8, 0.12);
can2.position.set(0.75, -0.06, -0.3);
canGroup.add(can2);

scene.add(canGroup);

// -------- PARTICLES --------
const pCount = 100;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(pCount * 3);
for (let i = 0; i < pCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = 0.5 + Math.random() * 0.15;
    pPos[i * 3] = Math.cos(angle) * r + (Math.random() - 0.5) * 1.5;
    pPos[i * 3 + 1] = (Math.random() - 0.5) * 1.4;
    pPos[i * 3 + 2] = Math.sin(angle) * r + (Math.random() - 0.5) * 1.5;
}
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));

const droplets = new THREE.Points(pGeo, new THREE.PointsMaterial({
    color: 0xffffff, size: 0.018, transparent: true, opacity: 0.5,
    sizeAttenuation: true, blending: THREE.AdditiveBlending, depthWrite: false,
}));
scene.add(droplets);

// -------- MOUSE INTERACTION --------
let targetRotX = 0, targetRotY = 0;
let currentRotX = 0, currentRotY = 0;

document.addEventListener('mousemove', (e) => {
    targetRotY = ((e.clientX / window.innerWidth) * 2 - 1) * 0.5;
    targetRotX = ((e.clientY / window.innerHeight) * 2 - 1) * 0.2;
});

// -------- SCROLL --------
let scrollProgress = 0;
window.addEventListener('scroll', () => {
    scrollProgress = window.scrollY / window.innerHeight;
}, { passive: true });

// -------- ANIMATION --------
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    // Mouse follow
    currentRotX += (targetRotX - currentRotX) * 0.04;
    currentRotY += (targetRotY - currentRotY) * 0.04;

    // Can rotation
    canGroup.rotation.y = t * 0.12 + currentRotY;
    canGroup.rotation.x = Math.sin(t * 0.25) * 0.04 + currentRotX;
    canGroup.rotation.z = Math.sin(t * 0.18) * 0.015;
    canGroup.position.y = Math.sin(t * 0.7) * 0.06;

    // Scroll parallax
    if (scrollProgress < 1.5) {
        canGroup.position.y += scrollProgress * -1.5;
        canGroup.scale.setScalar(Math.max(0.5, 1 - scrollProgress * 0.15));
    }

    // Particles
    const dArr = droplets.geometry.attributes.position.array;
    for (let i = 0; i < pCount; i++) {
        dArr[i * 3 + 1] += Math.sin(t * 1.5 + i * 0.7) * 0.0006;
        dArr[i * 3] += Math.cos(t * 0.8 + i * 0.4) * 0.0002;
    }
    droplets.geometry.attributes.position.needsUpdate = true;
    droplets.rotation.y = t * 0.015;

    composer.render();
}

animate();

// -------- RESIZE --------
window.addEventListener('resize', () => {
    camera.aspect = width() / height();
    camera.updateProjectionMatrix();
    renderer.setSize(width(), height());
    renderer.setPixelRatio(UPSCALE);
    composer.setSize(width(), height());
});

// -------- REVEAL --------
setTimeout(() => {
    container.style.opacity = '1';
    container.style.transform = 'translateY(0) scale(1)';
}, 1600);
