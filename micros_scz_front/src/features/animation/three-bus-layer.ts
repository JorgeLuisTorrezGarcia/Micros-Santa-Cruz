import type { Coordinates } from '../../domain/geo.ts';
import * as THREE from 'three';
import * as maplibregl from 'maplibre-gl';

const BASE_MODEL_SCALE = 3;
const WALKER_MODEL_HEIGHT = 1.75;
const LINE_LABEL_SIZE = { width: 4.8, height: 1.35 };
const LINE_LABEL_GAP = 0.2;

function disposeObjectResources(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh || object instanceof THREE.Sprite)) return;
    if (object instanceof THREE.Mesh) geometries.add(object.geometry);
    const objectMaterials = Array.isArray(object.material)
      ? object.material
      : [object.material];
    objectMaterials.forEach((material) => {
      materials.add(material);
      Object.values(material).forEach((value) => {
        if (value instanceof THREE.Texture) textures.add(value);
      });
    });
  });

  textures.forEach((texture) => texture.dispose());
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}

/**
 * ThreeBusLayer:
 * Custom WebGL layer for MapLibre GL JS rendering the 3D microbus model and a
 * walking pedestrian avatar, with a procedural vehicle retained as fallback.
 *
 * Uses MapLibre's Mercator unit space multiplied with Three.js camera projection
 * matrix (m.multiply(l)) to ensure zero float-precision loss on modern GPUs.
 * Uses a fixed world-space light rig and no shadow-map pass for lower render cost.
 */
export class ThreeBusLayer implements maplibregl.CustomLayerInterface {
  public id = 'three-bus-3d-layer';
  public type: 'custom' = 'custom';
  public renderingMode: '3d' = '3d';

  private map: maplibregl.Map | null = null;
  private camera = new THREE.Camera();
  private scene = new THREE.Scene();
  private renderer: THREE.WebGLRenderer | null = null;

  // 3D Subject Groups (anchored at local (0, 0, 0))
  private busGroup = new THREE.Group();
  private pedestrianGroup = new THREE.Group();
  private pedestrianFallbackGroup = new THREE.Group();
  private pedestrianAnimationRoot: THREE.Object3D | null = null;
  private pedestrianMixer: THREE.AnimationMixer | null = null;
  private readonly modelMatrix = new THREE.Matrix4();
  private readonly projectionMatrix = new THREE.Matrix4();
  private readonly modelScaleVector = new THREE.Vector3();
  private readonly pedestrianLegs: THREE.Mesh[] = [];
  private readonly pedestrianArms: THREE.Mesh[] = [];
  private glbLineMaterials: THREE.MeshStandardMaterial[] = [];
  private isDisposed = false;
  private modelLoadPromise: Promise<void> = Promise.resolve();

  // Dynamic Mesh References for Real-time Branding Updates
  private busStripeMesh: THREE.Mesh | null = null;
  private roofSignCanvas: HTMLCanvasElement | null = null;
  private roofSignTexture: THREE.CanvasTexture | null = null;
  private lineLabelCanvas: HTMLCanvasElement | null = null;
  private lineLabelTexture: THREE.CanvasTexture | null = null;
  private lineLabelMesh: THREE.Mesh | null = null;
  private modelFrontSignCanvas: HTMLCanvasElement | null = null;
  private modelFrontSignTexture: THREE.Texture | null = null;
  private modelFrontSignSource: CanvasImageSource | null = null;
  private pedJacketMesh: THREE.Mesh | null = null;

  // Animation & Transform State
  private currentCoords: Coordinates = [-63.18, -17.78];
  private currentBearing = 0;
  private isBusActive = true;
  private isPedestrianActive = false;
  private currentLineLabel = 'L-72';
  private currentLineColor = '#10b981';
  private currentElapsedSeconds = 0;
  private mercatorX = 0;
  private mercatorY = 0;
  private mercatorZ = 0;
  private mercatorMeterScale = 0;

  constructor() {
    this.camera.matrixAutoUpdate = false;
    this.setupScene();
  }

  private setupScene() {
    // 1. High-illumination Lighting Rig to guarantee vibrant visibility at all camera angles
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.3);
    this.scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfffdf5, 2.1);
    sunLight.position.set(25, -35, 60);
    this.scene.add(sunLight);

    const skyFillLight = new THREE.DirectionalLight(0xdbeafe, 0.8);
    skyFillLight.position.set(-25, 35, 40);
    this.scene.add(skyFillLight);

    // 2. Build Procedural 3D Microbús Cruceño
    this.buildBusModel();

    // 3. Build Procedural 3D Walking Pedestrian Character
    this.buildPedestrianModel();

    this.scene.add(this.busGroup);
    this.scene.add(this.pedestrianGroup);
  }

  private loadBusModel(): Promise<void> {
    const modelUrl = `${import.meta.env.BASE_URL}assets/microbus_1.glb`;
    return import('three/addons/loaders/GLTFLoader.js')
      .then(({ GLTFLoader }) => new GLTFLoader().loadAsync(modelUrl))
      .then((gltf) => {
        if (this.isDisposed) {
          disposeObjectResources(gltf.scene);
          return;
        }

        gltf.scene.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(gltf.scene);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        if (size.z <= 0 || size.y <= 0) {
          throw new Error('El modelo 3D no tiene dimensiones válidas.');
        }

        const modelRoot = new THREE.Group();
        modelRoot.rotation.x = Math.PI / 2;
        modelRoot.scale.setScalar(8.6 / size.z);
        modelRoot.position.z = (size.y * 8.6) / size.z / 2 - 0.1;
        gltf.scene.position.sub(center);
        // The GLB's nose points opposite the map's local forward axis.
        gltf.scene.rotation.y = Math.PI;
        modelRoot.add(gltf.scene);
        modelRoot.updateMatrixWorld(true);
        const modelBounds = new THREE.Box3().setFromObject(modelRoot);

        this.glbLineMaterials = [];
        gltf.scene.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];
          materials.forEach((material) => {
            if (material instanceof THREE.MeshStandardMaterial && material.name === 'verde') {
              this.glbLineMaterials.push(material);
            }
            if (
              material instanceof THREE.MeshStandardMaterial &&
              material.name === 'frente' &&
              material.map &&
              !this.modelFrontSignTexture
            ) {
              const image = material.map.image as CanvasImageSource & {
                width: number;
                height: number;
              };
              const canvas = document.createElement('canvas');
              canvas.width = image.width;
              canvas.height = image.height;
              const context = canvas.getContext('2d');
              if (!context) return;
              context.drawImage(image, 0, 0, canvas.width, canvas.height);
              this.modelFrontSignCanvas = canvas;
              this.modelFrontSignTexture = material.map;
              this.modelFrontSignSource = image;
              material.map.image = canvas;
              material.map.needsUpdate = true;
            }
          });
        });

        disposeObjectResources(this.busGroup);
        this.busGroup.clear();
        this.busStripeMesh = null;
        this.busGroup.add(modelRoot);
        this.createRoofSign(2.6, 3.55);
        this.createLineLabelBillboard(
          modelBounds.max.z + LINE_LABEL_SIZE.height / 2 + LINE_LABEL_GAP
        );
        this.updateRoofSignCanvas();
        this.updateLineLabelCanvas();
        this.updateBusLineColor();
        this.map?.triggerRepaint();
      })
      .catch((error: unknown) => {
        if (!this.isDisposed) {
          console.warn(
            'No se pudo cargar el modelo 3D del micro; se usará el modelo de respaldo.',
            error
          );
        }
      });
  }

  private loadPedestrianModel(): Promise<void> {
    const modelUrl = `${import.meta.env.BASE_URL}assets/simu-compressed.glb`;
    return Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/loaders/DRACOLoader.js'),
    ])
      .then(([{ GLTFLoader }, { DRACOLoader }]) => {
        const dracoLoader = new DRACOLoader();
        const gltfLoader = new GLTFLoader().setDRACOLoader(dracoLoader);
        return gltfLoader.loadAsync(modelUrl).finally(() => dracoLoader.dispose());
      })
      .then((gltf) => {
        if (this.isDisposed) {
          disposeObjectResources(gltf.scene);
          return;
        }

        const walkingClip = gltf.animations.find(
          (clip) => clip.name.trim().toLowerCase() === 'walking'
        );

        gltf.scene.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(gltf.scene);
        const size = bounds.getSize(new THREE.Vector3());
        if (size.y <= 0) {
          disposeObjectResources(gltf.scene);
          throw new Error('El modelo del avatar no tiene una altura válida.');
        }

        const center = bounds.getCenter(new THREE.Vector3());
        gltf.scene.position.set(-center.x, -bounds.min.y, -center.z);
        gltf.scene.rotation.y = Math.PI;

        const modelRoot = new THREE.Group();
        modelRoot.rotation.x = Math.PI / 2;
        modelRoot.scale.setScalar(WALKER_MODEL_HEIGHT / size.y);
        modelRoot.add(gltf.scene);

        if (walkingClip) {
          const mixer = new THREE.AnimationMixer(gltf.scene);
          mixer.clipAction(walkingClip).setLoop(THREE.LoopRepeat, Infinity).play();
          mixer.setTime(Math.max(0, this.currentElapsedSeconds));
          this.pedestrianAnimationRoot = gltf.scene;
          this.pedestrianMixer = mixer;
        }

        this.pedestrianGroup.add(modelRoot);
        this.pedestrianFallbackGroup.visible = false;
        this.map?.triggerRepaint();
      })
      .catch((error: unknown) => {
        if (!this.isDisposed) {
          console.warn(
            'No se pudo cargar el modelo 3D del avatar; se usará el avatar de respaldo.',
            error
          );
        }
      });
  }

  public whenModelReady(): Promise<void> {
    return this.modelLoadPromise;
  }

  private updateMercatorPosition() {
    if (!this.map) return;
    const mercator = maplibregl.MercatorCoordinate.fromLngLat(this.currentCoords, 0);
    this.mercatorX = mercator.x;
    this.mercatorY = mercator.y;
    this.mercatorZ = mercator.z;
    this.mercatorMeterScale = mercator.meterInMercatorCoordinateUnits();
  }

  /**
   * Procedural Toyota Coaster / Santa Cruz microbus model.
   * Model units are in meters:
   * Width (X): ~3.2m, Length (Y): ~8.6m, Height (Z): ~3.4m
   * +Y faces forward (North when bearing = 0)
   * +Z is Up
   */
  private buildBusModel() {
    this.busGroup.clear();

    const width = 3.2;
    const length = 8.6;
    const height = 3.2;

    // --- 1. Lower Chassis (Bright Glossy White/Off-White) ---
    const lowerBodyGeo = new THREE.BoxGeometry(width, length, height * 0.52);
    const lowerBodyMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.22,
      metalness: 0.12,
    });
    const lowerBody = new THREE.Mesh(lowerBodyGeo, lowerBodyMat);
    lowerBody.position.set(0, 0, height * 0.26 + 0.5);
    this.busGroup.add(lowerBody);

    // --- 2. Iconic Santa Cruz Transit Line Color Stripe ---
    const stripeGeo = new THREE.BoxGeometry(width + 0.06, length * 0.98, height * 0.24);
    const stripeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(this.currentLineColor),
      roughness: 0.18,
      metalness: 0.25,
      emissive: new THREE.Color(this.currentLineColor),
      emissiveIntensity: 0.28,
    });
    this.busStripeMesh = new THREE.Mesh(stripeGeo, stripeMat);
    this.busStripeMesh.position.set(0, 0, height * 0.28 + 0.5);
    this.busGroup.add(this.busStripeMesh);

    // --- 3. Cabin & Panoramic Tinted Windows ---
    const windowGeo = new THREE.BoxGeometry(width - 0.08, length * 0.92, height * 0.44);
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.08,
      metalness: 0.88,
    });
    const windows = new THREE.Mesh(windowGeo, windowMat);
    windows.position.set(0, 0, height * 0.68 + 0.5);
    this.busGroup.add(windows);

    // --- 4. Aerodynamic Curved White Roof ---
    const roofGeo = new THREE.BoxGeometry(width + 0.02, length * 0.96, 0.28);
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.28,
      metalness: 0.15,
    });
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.set(0, 0, height + 0.55);
    this.busGroup.add(roof);

    // Roof AC Climate Unit (Metallic Silver with Dual Fans)
    const acBaseGeo = new THREE.BoxGeometry(width * 0.65, 2.4, 0.45);
    const acMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.35,
      metalness: 0.65,
    });
    const acUnit = new THREE.Mesh(acBaseGeo, acMat);
    acUnit.position.set(0, -0.6, height + 0.82);
    this.busGroup.add(acUnit);

    // AC Fan Grilles
    const fanGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.08, 16);
    const fanMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
    const fan1 = new THREE.Mesh(fanGeo, fanMat);
    fan1.rotation.x = Math.PI / 2;
    fan1.position.set(0, -0.2, height + 1.05);
    this.busGroup.add(fan1);

    const fan2 = new THREE.Mesh(fanGeo, fanMat);
    fan2.rotation.x = Math.PI / 2;
    fan2.position.set(0, -1.0, height + 1.05);
    this.busGroup.add(fan2);

    // --- 5. Front & Rear Chrome Bumpers ---
    const bumperMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.92,
      roughness: 0.1,
    });

    const frontBumperGeo = new THREE.BoxGeometry(width + 0.1, 0.45, 0.45);
    const frontBumper = new THREE.Mesh(frontBumperGeo, bumperMat);
    frontBumper.position.set(0, length / 2 + 0.2, 0.45);
    this.busGroup.add(frontBumper);

    const rearBumperGeo = new THREE.BoxGeometry(width + 0.1, 0.45, 0.45);
    const rearBumper = new THREE.Mesh(rearBumperGeo, bumperMat);
    rearBumper.position.set(0, -length / 2 - 0.2, 0.45);
    this.busGroup.add(rearBumper);

    // --- 6. Four Sturdy Wheels with Chrome Hubcaps ---
    const tireRadius = 0.62;
    const tireWidth = 0.42;
    const tireGeo = new THREE.CylinderGeometry(tireRadius, tireRadius, tireWidth, 20);
    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.9,
      metalness: 0.1,
    });

    const hubcapGeo = new THREE.CylinderGeometry(tireRadius * 0.52, tireRadius * 0.52, tireWidth + 0.04, 16);
    const hubcapMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      metalness: 0.88,
      roughness: 0.18,
    });

    const wheelPositions = [
      [-width / 2 - 0.08, length * 0.32, tireRadius], // Front Left
      [width / 2 + 0.08, length * 0.32, tireRadius],  // Front Right
      [-width / 2 - 0.08, -length * 0.28, tireRadius], // Rear Left
      [width / 2 + 0.08, -length * 0.28, tireRadius],  // Rear Right
    ];

    wheelPositions.forEach(([wx, wy, wz]) => {
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(wx, wy, wz);
      this.busGroup.add(tire);

      const hubcap = new THREE.Mesh(hubcapGeo, hubcapMat);
      hubcap.rotation.z = Math.PI / 2;
      hubcap.position.set(wx, wy, wz);
      this.busGroup.add(hubcap);
    });

    // --- 7. Dual Headlights (Front Warm Beam Glow) ---
    const headlightGeo = new THREE.BoxGeometry(0.55, 0.15, 0.35);
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfef08a,
      emissiveIntensity: 2.5,
    });

    const leftHeadlight = new THREE.Mesh(headlightGeo, headlightMat);
    leftHeadlight.position.set(-width * 0.34, length / 2 + 0.04, 0.95);
    this.busGroup.add(leftHeadlight);

    const rightHeadlight = new THREE.Mesh(headlightGeo, headlightMat);
    rightHeadlight.position.set(width * 0.34, length / 2 + 0.04, 0.95);
    this.busGroup.add(rightHeadlight);

    // Forward Warm Headlight Beam illuminating the street in front
    const beamGeo = new THREE.ConeGeometry(3.2, 9.0, 16, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const headlightBeam = new THREE.Mesh(beamGeo, beamMat);
    headlightBeam.rotation.x = -Math.PI / 2;
    headlightBeam.position.set(0, length / 2 + 4.5, 0.4);
    this.busGroup.add(headlightBeam);

    // --- 8. Dual Taillights (Rear Vivid Red Glow) ---
    const taillightMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 2.5,
    });

    const leftTail = new THREE.Mesh(headlightGeo, taillightMat);
    leftTail.position.set(-width * 0.34, -length / 2 - 0.04, 1.05);
    this.busGroup.add(leftTail);

    const rightTail = new THREE.Mesh(headlightGeo, taillightMat);
    rightTail.position.set(width * 0.34, -length / 2 - 0.04, 1.05);
    this.busGroup.add(rightTail);

    // --- 9. Front Illuminated Route Sign (Canvas Texture) ---
    this.createRoofSign(width);
    const busBounds = new THREE.Box3().setFromObject(this.busGroup);
    this.createLineLabelBillboard(
      busBounds.max.z + LINE_LABEL_SIZE.height / 2 + LINE_LABEL_GAP
    );

    // --- 10. Soft Asphalt Ground Shadow Disc ---
    const shadowGeo = new THREE.PlaneGeometry(width * 1.5, length * 1.35);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.position.set(0, 0, 0.08);
    this.busGroup.add(shadow);
  }

  /**
   * Builds the illuminated front route destination sign.
   */
  private createRoofSign(width: number, roofHeight = 3.92) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    this.roofSignCanvas = canvas;
    this.updateRoofSignCanvas();

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    this.roofSignTexture = texture;

    const signMat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: false,
    });

    const signGeo = new THREE.PlaneGeometry(width, 1.0);
    const signMesh = new THREE.Mesh(signGeo, signMat);
    signMesh.position.set(0, 0, roofHeight);
    this.busGroup.add(signMesh);
  }

  private updateRoofSignCanvas() {
    if (!this.roofSignCanvas) return;
    const ctx = this.roofSignCanvas.getContext('2d');
    if (!ctx) return;

    // Premium dark border with line color accent
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 512, 192);

    // Vibrant line brand bar
    ctx.fillStyle = this.currentLineColor;
    ctx.fillRect(0, 0, 512, 34);

    // Inner glowing display plate
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(16, 44, 480, 134);

    // Route Number Text (e.g. L-72)
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 84px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.currentLineLabel.replace('Línea ', 'L-'), 256, 112);

    if (this.roofSignTexture) {
      this.roofSignTexture.needsUpdate = true;
    }
    this.updateModelFrontSign();
  }

  private createLineLabelBillboard(height: number) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 144;
    this.lineLabelCanvas = canvas;
    this.updateLineLabelCanvas();

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    this.lineLabelTexture = texture;

    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    });
    const geometry = new THREE.PlaneGeometry(
      LINE_LABEL_SIZE.width,
      LINE_LABEL_SIZE.height
    );
    const billboard = new THREE.Mesh(geometry, material);
    billboard.position.set(0, 0, height);
    billboard.rotation.order = 'ZYX';
    billboard.rotation.x = Math.PI / 2;
    billboard.renderOrder = 10;
    this.lineLabelMesh = billboard;
    this.busGroup.add(billboard);
  }

  private updateLineLabelCanvas() {
    const canvas = this.lineLabelCanvas;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#0f172a';
    context.strokeStyle = this.currentLineColor;
    context.lineWidth = 8;
    context.beginPath();
    context.roundRect(8, 8, 496, 128, 64);
    context.fill();
    context.stroke();

    context.fillStyle = this.currentLineColor;
    context.beginPath();
    context.arc(56, 72, 16, 0, Math.PI * 2);
    context.fill();

    const label = this.currentLineLabel.replace('Línea ', 'L-');
    context.fillStyle = '#ffffff';
    context.font = `900 ${Math.min(76, 300 / label.length)}px sans-serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(label, 280, 72, 400);
    if (this.lineLabelTexture) this.lineLabelTexture.needsUpdate = true;
  }

  private updateModelFrontSign() {
    if (!this.modelFrontSignCanvas || !this.modelFrontSignSource) return;
    const canvas = this.modelFrontSignCanvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(this.modelFrontSignSource, 0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#171d19';
    ctx.fillRect(canvas.width * 0.14, canvas.height * 0.045, canvas.width * 0.72, canvas.height * 0.14);
    ctx.strokeStyle = '#4b5a4f';
    ctx.lineWidth = Math.max(1, canvas.width * 0.002);
    ctx.strokeRect(canvas.width * 0.14, canvas.height * 0.045, canvas.width * 0.72, canvas.height * 0.14);
    ctx.fillStyle = '#39d05e';
    ctx.font = `bold ${Math.round(canvas.width * 0.1)}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const routeLabel = this.currentLineLabel.replace('Línea ', 'L-').replace(/^L-/, 'LINEA ');
    ctx.fillText(routeLabel, canvas.width / 2, canvas.height * 0.11, canvas.width * 0.68);
    if (this.modelFrontSignTexture) this.modelFrontSignTexture.needsUpdate = true;
  }

  private updateBusLineColor() {
    if (this.busStripeMesh) {
      const material = this.busStripeMesh.material as THREE.MeshStandardMaterial;
      material.color.set(this.currentLineColor);
      material.emissive.set(this.currentLineColor);
    }
    this.glbLineMaterials.forEach((material) => material.color.set(this.currentLineColor));
  }

  /**
   * Procedural 3D Walking Pedestrian Avatar with backpack, cap and walking posture.
   * Model units in meters: Height ~3.6m for clear visibility on map perspective.
   */
  private buildPedestrianModel() {
    this.pedestrianGroup.clear();
    this.pedestrianFallbackGroup.clear();
    this.pedestrianFallbackGroup.visible = true;
    this.pedestrianGroup.add(this.pedestrianFallbackGroup);

    const charHeight = 3.6;

    // --- Ground Glowing Pulse Disk ---
    const ringGeo = new THREE.RingGeometry(1.2, 2.2, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(0, 0, 0.1);
    this.pedestrianGroup.add(ring);

    const innerCircleGeo = new THREE.CircleGeometry(1.0, 32);
    const innerCircleMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    const innerCircle = new THREE.Mesh(innerCircleGeo, innerCircleMat);
    innerCircle.position.set(0, 0, 0.08);
    this.pedestrianGroup.add(innerCircle);

    // --- Legs (Jeans & White Sneakers in Walking Stride) ---
    const legGeo = new THREE.CylinderGeometry(0.22, 0.2, 1.3, 12);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5 });

    const shoeGeo = new THREE.BoxGeometry(0.35, 0.65, 0.25);
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });

    // Left leg forward
    const leftLeg = new THREE.Mesh(legGeo, legMat);
    leftLeg.rotation.x = -Math.PI / 10;
    leftLeg.position.set(-0.35, 0.25, 0.85);
    this.pedestrianLegs.push(leftLeg);
    this.pedestrianFallbackGroup.add(leftLeg);

    const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
    leftShoe.position.set(-0.35, 0.45, 0.16);
    this.pedestrianFallbackGroup.add(leftShoe);

    // Right leg backward
    const rightLeg = new THREE.Mesh(legGeo, legMat);
    rightLeg.rotation.x = Math.PI / 10;
    rightLeg.position.set(0.35, -0.25, 0.85);
    this.pedestrianLegs.push(rightLeg);
    this.pedestrianFallbackGroup.add(rightLeg);

    const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
    rightShoe.position.set(0.35, -0.45, 0.16);
    this.pedestrianFallbackGroup.add(rightShoe);

    // --- Torso & Jacket ---
    const torsoGeo = new THREE.BoxGeometry(1.1, 0.7, 1.3);
    const jacketMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      roughness: 0.3,
      metalness: 0.1,
    });
    this.pedJacketMesh = new THREE.Mesh(torsoGeo, jacketMat);
    this.pedJacketMesh.position.set(0, 0, 2.05);
    this.pedestrianFallbackGroup.add(this.pedJacketMesh);

    // Backpack on the back (-Y)
    const packGeo = new THREE.BoxGeometry(0.85, 0.45, 1.0);
    const packMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
    const pack = new THREE.Mesh(packGeo, packMat);
    pack.position.set(0, -0.45, 2.05);
    this.pedestrianFallbackGroup.add(pack);

    // --- Arms (Walking Swing) ---
    const armGeo = new THREE.CylinderGeometry(0.16, 0.14, 1.1, 12);
    const armMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 });

    const leftArm = new THREE.Mesh(armGeo, armMat);
    leftArm.rotation.x = Math.PI / 8;
    leftArm.position.set(-0.7, -0.2, 1.85);
    this.pedestrianArms.push(leftArm);
    this.pedestrianFallbackGroup.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, armMat);
    rightArm.rotation.x = -Math.PI / 8;
    rightArm.position.set(0.7, 0.2, 1.85);
    this.pedestrianArms.push(rightArm);
    this.pedestrianFallbackGroup.add(rightArm);

    // --- Head & Stylized Baseball Cap ---
    const headGeo = new THREE.SphereGeometry(0.48, 16, 16);
    const headMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.4 });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.set(0, 0, 2.95);
    this.pedestrianFallbackGroup.add(head);

    // Cap Dome & Visor
    const capGeo = new THREE.SphereGeometry(0.52, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 });
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(0, 0, 3.02);
    this.pedestrianFallbackGroup.add(cap);

    const visorGeo = new THREE.BoxGeometry(0.65, 0.45, 0.08);
    const visor = new THREE.Mesh(visorGeo, capMat);
    visor.position.set(0, 0.48, 3.02);
    this.pedestrianFallbackGroup.add(visor);

    // --- Floating Destination Diamond / Aura Beacon Above Head ---
    const beaconGeo = new THREE.OctahedronGeometry(0.45, 0);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.8,
    });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.set(0, 0, charHeight + 0.4);
    this.pedestrianGroup.add(beacon);
  }

  /**
   * Updates state from animation trajectory sampler.
   */
  public updateState(params: {
    coords: Coordinates;
    bearingDeg: number;
    isBus: boolean;
    lineLabel: string;
    lineColor: string;
    elapsedSeconds?: number;
  }) {
    this.currentCoords = params.coords;
    this.currentBearing = params.bearingDeg;
    this.isBusActive = params.isBus;
    this.isPedestrianActive = !params.isBus;
    this.currentElapsedSeconds = params.elapsedSeconds ?? 0;
    this.pedestrianMixer?.setTime(Math.max(0, this.currentElapsedSeconds));
    this.updateMercatorPosition();
    const gaitSwing = Math.sin(this.currentElapsedSeconds * Math.PI * 4) * 0.35;
    this.pedestrianLegs[0].rotation.x = -Math.PI / 10 + gaitSwing;
    this.pedestrianLegs[1].rotation.x = Math.PI / 10 - gaitSwing;
    this.pedestrianArms[0].rotation.x = Math.PI / 8 - gaitSwing * 0.7;
    this.pedestrianArms[1].rotation.x = -Math.PI / 8 + gaitSwing * 0.7;

    if (params.lineColor !== this.currentLineColor) {
      this.currentLineColor = params.lineColor;
      this.updateBusLineColor();
      this.updateRoofSignCanvas();
      this.updateLineLabelCanvas();
      if (this.pedJacketMesh) {
        (this.pedJacketMesh.material as THREE.MeshStandardMaterial).color.set(params.lineColor);
      }
    }

    if (params.lineLabel !== this.currentLineLabel) {
      this.currentLineLabel = params.lineLabel;
      this.updateRoofSignCanvas();
      this.updateLineLabelCanvas();
    }

    this.map?.triggerRepaint();
  }

  // --- MapLibre CustomLayerInterface methods ---

  public onAdd(map: maplibregl.Map, gl: WebGL2RenderingContext) {
    this.isDisposed = false;
    this.map = map;
    this.updateMercatorPosition();
    this.renderer = new THREE.WebGLRenderer({
      canvas: map.getCanvas(),
      context: gl,
      antialias: false,
    });
    this.renderer.autoClear = false;
    this.renderer.autoClearDepth = false;
    this.renderer.shadowMap.enabled = false;
    this.modelLoadPromise = Promise.all([
      this.loadBusModel(),
      this.loadPedestrianModel(),
    ]).then(() => undefined);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public render: maplibregl.CustomLayerInterface['render'] = (_gl: WebGL2RenderingContext, options: any) => {
    if (!this.map || !this.renderer) return;

    // MapLibre GL v6 passes options containing defaultProjectionData.mainMatrix or modelViewProjectionMatrix
    const rawMatrix =
      options?.defaultProjectionData?.mainMatrix ||
      options?.modelViewProjectionMatrix ||
      options?.projectionMatrix ||
      (Array.isArray(options) ? options : null);

    if (!rawMatrix) return;

    const zoomScale = Math.min(6, Math.max(0.6, Math.pow(2, 17 - this.map.getZoom())));
    const modelScale = this.mercatorMeterScale * BASE_MODEL_SCALE * zoomScale;
    const rad = (this.currentBearing * Math.PI) / 180;
    this.modelMatrix
      .makeTranslation(this.mercatorX, this.mercatorY, this.mercatorZ)
      .scale(this.modelScaleVector.set(modelScale, -modelScale, modelScale));
    this.projectionMatrix.fromArray(rawMatrix).multiply(this.modelMatrix);
    this.camera.projectionMatrix = this.projectionMatrix;
    this.busGroup.rotation.z = -rad;
    if (this.lineLabelMesh) {
      const cameraBearing = (this.map.getBearing() * Math.PI) / 180;
      this.lineLabelMesh.rotation.z = rad - cameraBearing;
    }
    this.pedestrianGroup.rotation.z = -rad;
    this.busGroup.rotation.x = this.isBusActive
      ? Math.sin(this.currentElapsedSeconds * Math.PI * 2) * 0.012
      : 0;

    // Toggle active subject
    this.busGroup.visible = this.isBusActive;
    this.pedestrianGroup.visible = this.isPedestrianActive;

    // Render Three.js overlay
    this.renderer.resetState();
    this.renderer.render(this.scene, this.camera);
  };

  public onRemove() {
    this.isDisposed = true;
    this.pedestrianMixer?.stopAllAction();
    if (this.pedestrianAnimationRoot) {
      this.pedestrianMixer?.uncacheRoot(this.pedestrianAnimationRoot);
    }
    this.pedestrianMixer = null;
    this.pedestrianAnimationRoot = null;
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
    disposeObjectResources(this.scene);
    this.scene.clear();
    this.glbLineMaterials = [];
    this.pedestrianLegs.length = 0;
    this.pedestrianArms.length = 0;
    this.roofSignCanvas = null;
    this.roofSignTexture = null;
    this.lineLabelCanvas = null;
    this.lineLabelTexture = null;
    this.lineLabelMesh = null;
    this.modelFrontSignCanvas = null;
    this.modelFrontSignTexture = null;
    this.modelFrontSignSource = null;
    this.map = null;
  }
}
