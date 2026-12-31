import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { AnatomySex } from 'open-anatomy-3d';
import maleModelUrl from 'open-anatomy-3d/models/anatomy-male.glb?url';
import femaleModelUrl from 'open-anatomy-3d/models/anatomy-female.glb?url';
import { CLINICAL_PROFILE_BY_KEY } from '../data/anatomyCatalog';
import type {
  ActiveSelection,
  CameraPreset,
  ClinicalPointRecord,
  MeridianRoute,
  PinDraft,
  SystemVisibility,
  Vec3Obj,
} from '../types/anatomy';
import type { Blind3DEvaluation } from '../types/clinicalExtensions';
import type {
  JointLandmarkRecord,
  MyofascialChainRecord,
  NerveDetailRecord,
  ViewerInteractionMode,
} from '../types/knowledgeGraph';
import type { FuAffectedMuscleRecord } from '../types/v3Clinical';
import { inferAnatomicalSide, roundVec3 } from '../utils/clinicalSearch';

export interface AnatomyViewerProps {
  sex: AnatomySex;
  visibility: SystemVisibility;
  skinOpacity: number;
  selected: ActiveSelection;
  isolatedKey: string | null;
  xrayIsolate: boolean;
  hiddenKeys: string[];
  highlightedStructureKeys: string[];
  visiblePoints: ClinicalPointRecord[];
  visibleMeridians: MeridianRoute[];
  activeMeridianId: string | null;
  activePointId: string | null;
  showReferredPain: boolean;
  isPinMode: boolean;
  pinDraft: PinDraft | null;
  // v2.0 4D Engine Extensions
  viewerMode?: ViewerInteractionMode;
  visibleNerves?: NerveDetailRecord[];
  activeNerveId?: string | null;
  visibleLandmarks?: JointLandmarkRecord[];
  activeLandmarkId?: string | null;
  visibleChains?: MyofascialChainRecord[];
  activeChainId?: string | null;
  // Quiz & 3D Blind-Tap Mode
  quizMode?: boolean;
  quizTargetMeshKey?: string | null;
  quizReveal?: boolean;
  quizRevealLabel?: string | null;
  blindTestMode?: boolean;
  blindEvaluation?: Blind3DEvaluation | null;
  // v3.0 Fu's Subcutaneous Teaching Markers & Saved Custom Views
  visibleFuMarkers?: FuAffectedMuscleRecord[];
  activeFuMuscleId?: string | null;
  onSelectFuMuscle?: (id: string) => void;
  captureCameraNonce?: number;
  onCaptureCameraView?: (pos: Vec3Obj, target: Vec3Obj) => void;
  customCameraRestore?: { position: Vec3Obj; target: Vec3Obj; nonce: number } | null;
  cameraCommand: { preset: CameraPreset; nonce: number } | null;
  focusTarget: { position?: Vec3Obj; structureKey?: string; nonce: number } | null;
  onSelectStructure: (key: string) => void;
  onSelectPoint: (id: string) => void;
  onSelectNerve?: (id: string) => void;
  onSelectLandmark?: (id: string) => void;
  onPickCoordinate: (draft: PinDraft) => void;
  onBlindPickCoordinate?: (pos: Vec3Obj) => void;
  onModelReady?: (sex: AnatomySex, meshCount: number) => void;
  // Developer ?debug=1 Coordinate Picker & Real GLB Mesh Catalog Export
  debugPickerActive?: boolean;
  debugPickMarker?: DebugSurfacePick | null;
  onDebugPickSurface?: (pick: DebugSurfacePick) => void;
  onMeshCatalogReady?: (sex: AnatomySex, items: MeshCatalogItem[]) => void;
}

export interface MeshCatalogItem {
  meshName: string;
  structureKey: string;
  zhName: string;
  system: string;
  vertexCount: number;
}

export interface DebugSurfacePick {
  meshName: string;
  structureKey: string;
  position: Vec3Obj;
  normal: Vec3Obj;
  modelVersion: string;
  sex: AnatomySex;
  side: 'left' | 'right' | 'midline' | 'bilateral';
}

interface HoverInfo {
  label: string;
  sublabel: string;
  x: number;
  y: number;
}

// Reusable scratch math objects (zero GC allocations during render)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _box = new THREE.Box3();
const _mouse = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createMuscleBumpTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 2) {
      const shade = 112 + Math.round(Math.sin(y * 0.45) * 18 + (Math.sin(y * 1.7) * 8));
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, size, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.05,
      size / 2,
      size / 2,
      size * 0.48,
    );
    grad.addColorStop(0, 'rgba(2, 6, 14, 0.72)');
    grad.addColorStop(0.55, 'rgba(2, 6, 14, 0.32)');
    grad.addColorStop(1, 'rgba(2, 6, 14, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getCameraCoordsForPreset(preset: CameraPreset): {
  pos: [number, number, number];
  target: [number, number, number];
} {
  switch (preset) {
    case 'posterior':
      return { pos: [0, 1.02, -2.55], target: [0, 0.92, 0] };
    case 'left':
      return { pos: [2.55, 1.02, 0.05], target: [0, 0.92, 0] };
    case 'right':
      return { pos: [-2.55, 1.02, 0.05], target: [0, 0.92, 0] };
    case 'superior':
      return { pos: [0, 3.15, 0.35], target: [0, 0.92, 0] };
    case 'inferior':
      return { pos: [0, -0.45, 2.15], target: [0, 0.85, 0] };
    case 'anterior':
    case 'reset':
    default:
      return { pos: [0, 1.02, 2.55], target: [0, 0.92, 0] };
  }
}

function getPointColorHex(type: ClinicalPointRecord['type']): number {
  switch (type) {
    case 'trigger_point':
      return 0xef4444;
    case 'acupoint':
      return 0x10b981;
    case 'dong_point':
      return 0xf59e0b;
    case 'massage_zone':
      return 0x38bdf8;
    case 'custom':
    default:
      return 0xa78bfa;
  }
}

export const AnatomyViewer: React.FC<AnatomyViewerProps> = ({
  sex,
  visibility,
  skinOpacity,
  selected,
  isolatedKey,
  xrayIsolate,
  hiddenKeys,
  highlightedStructureKeys,
  visiblePoints,
  visibleMeridians,
  activeMeridianId,
  activePointId,
  showReferredPain,
  isPinMode,
  pinDraft,
  viewerMode = 'standard',
  visibleNerves = [],
  activeNerveId = null,
  visibleLandmarks = [],
  activeLandmarkId = null,
  visibleChains = [],
  activeChainId = null,
  quizMode = false,
  quizTargetMeshKey = null,
  quizReveal = false,
  quizRevealLabel = null,
  blindTestMode = false,
  blindEvaluation = null,
  visibleFuMarkers = [],
  activeFuMuscleId = null,
  onSelectFuMuscle,
  captureCameraNonce = 0,
  onCaptureCameraView,
  customCameraRestore = null,
  cameraCommand,
  focusTarget,
  onSelectStructure,
  onSelectPoint,
  onSelectNerve,
  onSelectLandmark,
  onPickCoordinate,
  onBlindPickCoordinate,
  onModelReady,
  debugPickerActive = false,
  debugPickMarker = null,
  onDebugPickSurface,
  onMeshCatalogReady,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadProgress, setLoadProgress] = useState<number>(12);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store latest callbacks & props in refs so WebGL scene mounts strictly ONCE
  const callbacksRef = useRef({
    onSelectStructure,
    onSelectPoint,
    onSelectNerve,
    onSelectLandmark,
    onSelectFuMuscle,
    onCaptureCameraView,
    onPickCoordinate,
    onBlindPickCoordinate,
    onModelReady,
    onDebugPickSurface,
    onMeshCatalogReady,
  });
  callbacksRef.current = {
    onSelectStructure,
    onSelectPoint,
    onSelectNerve,
    onSelectLandmark,
    onSelectFuMuscle,
    onCaptureCameraView,
    onPickCoordinate,
    onBlindPickCoordinate,
    onModelReady,
    onDebugPickSurface,
    onMeshCatalogReady,
  };

  const stateRef = useRef({
    sex,
    visibility,
    skinOpacity,
    selected,
    isolatedKey,
    xrayIsolate,
    hiddenKeys,
    highlightedStructureKeys,
    visiblePoints,
    visibleMeridians,
    activeMeridianId,
    activePointId,
    showReferredPain,
    isPinMode,
    pinDraft,
    viewerMode,
    visibleNerves,
    activeNerveId,
    visibleLandmarks,
    activeLandmarkId,
    visibleChains,
    activeChainId,
    quizMode,
    quizTargetMeshKey,
    quizReveal,
    blindTestMode,
    blindEvaluation,
    visibleFuMarkers,
    activeFuMuscleId,
    debugPickerActive,
    debugPickMarker,
  });
  stateRef.current = {
    sex,
    visibility,
    skinOpacity,
    selected,
    isolatedKey,
    xrayIsolate,
    hiddenKeys,
    highlightedStructureKeys,
    visiblePoints,
    visibleMeridians,
    activeMeridianId,
    activePointId,
    showReferredPain,
    isPinMode,
    pinDraft,
    viewerMode,
    visibleNerves,
    activeNerveId,
    visibleLandmarks,
    activeLandmarkId,
    visibleChains,
    activeChainId,
    quizMode,
    quizTargetMeshKey,
    quizReveal,
    blindTestMode,
    blindEvaluation,
    visibleFuMarkers,
    activeFuMuscleId,
    debugPickerActive,
    debugPickMarker,
  };

  // Internal imperative Three.js handles
  const engineRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    isSoftwareGl: boolean;
    modelRoots: Partial<Record<AnatomySex, THREE.Group>>;
    meshMaps: Partial<Record<AnatomySex, Map<string, THREE.Mesh[]>>>;
    structureCenters: Partial<Record<AnatomySex, Map<string, THREE.Vector3>>>;
    jointGroups: Partial<Record<AnatomySex, THREE.Group>>;
    markerGroup: THREE.Group;
    meridianGroup: THREE.Group;
    referredGroup: THREE.Group;
    pinPreviewGroup: THREE.Group;
    nerveGroup: THREE.Group;
    landmarkGroup: THREE.Group;
    chainGroup: THREE.Group;
    blindGroup: THREE.Group;
    markerHitMeshes: THREE.Mesh[];
    muscleBumpTex: THREE.CanvasTexture;
    cameraGoalPos: THREE.Vector3 | null;
    cameraGoalTarget: THREE.Vector3 | null;
    requestRender: () => void;
    loadSexModel: (targetSex: AnatomySex) => void;
    applyVisualState: () => void;
    rebuildClinicalOverlays: () => void;
  } | null>(null);

  // Mount WebGLRenderer & Scene ONCE
  useEffect(() => {
    const mountEl = containerRef.current;
    if (!mountEl) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(mountEl.clientWidth, 320);
    const height = Math.max(mountEl.clientHeight, 320);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1018);
    scene.fog = new THREE.FogExp2(0x0b1018, 0.06);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.05, 40);
    camera.position.set(0, 1.02, 2.55);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    // Studio PBR reflections via RoomEnvironment on all devices
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // Balanced warm/cool clinical studio 3-point lighting
    const hemiLight = new THREE.HemisphereLight(0xc8dcf5, 0x161f2e, 0.95);
    hemiLight.position.set(0, 4, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.85);
    keyLight.position.set(2.4, 3.2, 2.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 10;
      keyLight.shadow.camera.left = -1.4;
      keyLight.shadow.camera.right = 1.4;
      keyLight.shadow.camera.top = 2.1;
      keyLight.shadow.camera.bottom = -0.3;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x88c9ff, 0.95);
    rimLight.position.set(-2.2, 2.2, -2.5);
    scene.add(rimLight);

    const frontFill = new THREE.DirectionalLight(0xe2ecf8, 0.5);
    frontFill.position.set(-1.5, 1.1, 2.2);
    scene.add(frontFill);

    // Clinical grounding pedestal + radial contact shadow
    const pedestalGroup = new THREE.Group();
    pedestalGroup.name = '__pedestal';

    const shadowTex = createContactShadowTexture();
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.58, 36),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.78,
      }),
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.003;
    pedestalGroup.add(shadowDisc);

    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.62, 0.024, 48),
      new THREE.MeshStandardMaterial({
        color: 0x131c2b,
        roughness: 0.78,
        metalness: 0.25,
      }),
    );
    baseDisc.position.y = -0.012;
    baseDisc.receiveShadow = !isSoftwareGl;
    pedestalGroup.add(baseDisc);

    const ringOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.52, 0.535, 64),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ringOuter.rotation.x = -Math.PI / 2;
    ringOuter.position.y = 0.005;
    pedestalGroup.add(ringOuter);

    const ringInner = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.328, 48),
      new THREE.MeshBasicMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    ringInner.rotation.x = -Math.PI / 2;
    ringInner.position.y = 0.005;
    pedestalGroup.add(ringInner);

    // Subtle clinical grid lines on the floor plane
    const grid = new THREE.GridHelper(6, 24, 0x1e293b, 0x131b29);
    grid.position.y = -0.022;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.45;
    pedestalGroup.add(grid);

    scene.add(pedestalGroup);

    // Overlay groups
    const markerGroup = new THREE.Group();
    markerGroup.name = '__markers';
    scene.add(markerGroup);

    const meridianGroup = new THREE.Group();
    meridianGroup.name = '__meridians';
    scene.add(meridianGroup);

    const referredGroup = new THREE.Group();
    referredGroup.name = '__referred_pain';
    scene.add(referredGroup);

    const pinPreviewGroup = new THREE.Group();
    pinPreviewGroup.name = '__pin_preview';
    scene.add(pinPreviewGroup);

    const nerveGroup = new THREE.Group();
    nerveGroup.name = '__nerves_v2';
    scene.add(nerveGroup);

    const landmarkGroup = new THREE.Group();
    landmarkGroup.name = '__landmarks_v2';
    scene.add(landmarkGroup);

    const chainGroup = new THREE.Group();
    chainGroup.name = '__chains_v2';
    scene.add(chainGroup);

    const blindGroup = new THREE.Group();
    blindGroup.name = '__blind_eval';
    scene.add(blindGroup);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.92, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 0.42;
    controls.maxDistance = 4.8;
    controls.maxPolarAngle = Math.PI * 0.94;
    controls.minPolarAngle = 0.08;
    controls.update();

    const muscleBumpTex = createMuscleBumpTexture();

    // On-demand render scheduler with software-WebGL afterDraw sync
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let lastTimestamp = performance.now();

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const delta = Math.min((now - lastTimestamp) / 1000, 0.1);
        lastTimestamp = now;

        const eng = engineRef.current;
        let stillAnimating = false;
        if (eng && eng.cameraGoalPos && eng.cameraGoalTarget) {
          if (isSoftwareGl) {
            camera.position.copy(eng.cameraGoalPos);
            controls.target.copy(eng.cameraGoalTarget);
            eng.cameraGoalPos = null;
            eng.cameraGoalTarget = null;
          } else {
            const lambda = 7.5;
            camera.position.x = THREE.MathUtils.damp(
              camera.position.x,
              eng.cameraGoalPos.x,
              lambda,
              delta,
            );
            camera.position.y = THREE.MathUtils.damp(
              camera.position.y,
              eng.cameraGoalPos.y,
              lambda,
              delta,
            );
            camera.position.z = THREE.MathUtils.damp(
              camera.position.z,
              eng.cameraGoalPos.z,
              lambda,
              delta,
            );
            controls.target.x = THREE.MathUtils.damp(
              controls.target.x,
              eng.cameraGoalTarget.x,
              lambda,
              delta,
            );
            controls.target.y = THREE.MathUtils.damp(
              controls.target.y,
              eng.cameraGoalTarget.y,
              lambda,
              delta,
            );
            controls.target.z = THREE.MathUtils.damp(
              controls.target.z,
              eng.cameraGoalTarget.z,
              lambda,
              delta,
            );

            const distPos = camera.position.distanceTo(eng.cameraGoalPos);
            const distTgt = controls.target.distanceTo(eng.cameraGoalTarget);
            if (distPos < 0.008 && distTgt < 0.008) {
              camera.position.copy(eng.cameraGoalPos);
              controls.target.copy(eng.cameraGoalTarget);
              eng.cameraGoalPos = null;
              eng.cameraGoalTarget = null;
            } else {
              stillAnimating = true;
            }
          }
        }

        const didDamp = controls.update();
        if (didDamp && !isSoftwareGl) {
          stillAnimating = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || stillAnimating) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    // Cancel camera animation immediately if user interacts manually
    controls.addEventListener('start', () => {
      if (engineRef.current) {
        engineRef.current.cameraGoalPos = null;
        engineRef.current.cameraGoalTarget = null;
      }
    });
    controls.addEventListener('change', () => {
      requestRender();
    });

    // Helper: dispose all children of a dynamic overlay group
    function clearGroup(group: THREE.Group) {
      while (group.children.length > 0) {
        const child = group.children[0];
        group.remove(child);
        child.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry?.dispose();
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose());
            } else {
              obj.material?.dispose();
            }
          }
        });
      }
    }

    // Apply layer visibility, highlight, isolate, hidden, and X-ray states
    function applyVisualState() {
      const eng = engineRef.current;
      if (!eng) return;
      const st = stateRef.current;
      const currentSex = st.sex;

      // Toggle male/female model roots
      (['male', 'female'] as AnatomySex[]).forEach((sx) => {
        const root = eng.modelRoots[sx];
        if (root) root.visible = sx === currentSex;
        const jg = eng.jointGroups[sx];
        if (jg) jg.visible = sx === currentSex && st.visibility.joints;
      });

      const meshMap = eng.meshMaps[currentSex];
      if (!meshMap) {
        requestRender();
        return;
      }

      const hiddenSet = new Set(st.hiddenKeys);
      const highlightSet = new Set(st.highlightedStructureKeys);
      const selectedStructureKey =
        st.selected?.kind === 'structure' ? st.selected.key : null;

      meshMap.forEach((meshes, key) => {
        const profile = CLINICAL_PROFILE_BY_KEY[key];
        const system = profile?.system ?? 'muscles';
        const sysVisible = st.visibility[system] ?? true;
        const isHidden = hiddenSet.has(key);
        const isSelected = selectedStructureKey === key;
        const isHighlighted = highlightSet.has(key);
        const isIsolatedTarget = st.isolatedKey === key;

        meshes.forEach((mesh) => {
          const mat = mesh.material as THREE.MeshStandardMaterial;
          const baseColorHex = mesh.userData.baseColorHex as number;

          if (system === 'skin') {
            mesh.visible =
              sysVisible &&
              !isHidden &&
              st.skinOpacity > 0.01 &&
              !st.isolatedKey;
            mat.transparent = true;
            mat.opacity = st.skinOpacity;
            mat.depthWrite = false;
            mat.color.setHex(baseColorHex);
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
            return;
          }

          // 3D Real-Time Muscle Identification Quiz Mode
          if (st.quizMode && st.quizTargetMeshKey) {
            const isTarget = key === st.quizTargetMeshKey;
            if (isTarget) {
              mesh.visible = true;
              mesh.renderOrder = 3;
              mat.transparent = false;
              mat.opacity = 1;
              mat.depthWrite = true;
              mat.color.setHex(st.quizReveal ? 0x10b981 : 0xef4444);
              mat.emissive.setHex(st.quizReveal ? 0x047857 : 0xb91c1c);
              mat.emissiveIntensity = st.quizReveal ? 0.58 : 0.65;
            } else if (system === 'muscles') {
              mesh.visible = true;
              mesh.renderOrder = 1;
              mat.transparent = true;
              mat.opacity = 0.14;
              mat.depthWrite = false;
              mat.color.setHex(0x94a3b8);
              mat.emissive.setHex(0x000000);
              mat.emissiveIntensity = 0;
            } else if (system === 'skeleton') {
              mesh.visible = true;
              mesh.renderOrder = 1;
              mat.transparent = true;
              mat.opacity = 0.28;
              mat.depthWrite = false;
              mat.color.setHex(0xd6d3d1);
              mat.emissive.setHex(0x000000);
              mat.emissiveIntensity = 0;
            } else {
              mesh.visible = false;
            }
            return;
          }

          if (isHidden) {
            mesh.visible = false;
            return;
          }

          if (st.isolatedKey) {
            if (isIsolatedTarget) {
              mesh.visible = true;
              mesh.renderOrder = 2;
              mat.transparent = false;
              mat.opacity = 1;
              mat.depthWrite = true;
              mat.color.setHex(baseColorHex);
              mat.emissive.setHex(0x0e7490);
              mat.emissiveIntensity = 0.28;
            } else if (st.xrayIsolate && sysVisible) {
              mesh.visible = true;
              mesh.renderOrder = 1;
              mat.transparent = true;
              mat.opacity = 0.12;
              mat.depthWrite = false;
              mat.color.setHex(0x64748b);
              mat.emissive.setHex(0x000000);
              mat.emissiveIntensity = 0;
            } else {
              mesh.visible = false;
            }
            return;
          }

          // v2.0 Interaction Mode: 分层剥离 (Peel superficial muscle layer to reveal deep muscles & bones)
          if (st.viewerMode === 'layered' && system === 'muscles' && profile?.layer === '浅层' && !isSelected && !isHighlighted) {
            mesh.visible = sysVisible;
            if (!sysVisible) return;
            mesh.renderOrder = 1;
            mat.transparent = true;
            mat.opacity = 0.13;
            mat.depthWrite = false;
            mat.color.setHex(0x94a3b8);
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
            return;
          }

          // v2.0 Interaction Mode: 关联模式 (Fade unrelated muscles so target + synergists + bones + nerves stand out)
          if (
            st.viewerMode === 'related' &&
            (selectedStructureKey || highlightSet.size > 0) &&
            !isSelected &&
            !isHighlighted &&
            system === 'muscles'
          ) {
            mesh.visible = sysVisible;
            if (!sysVisible) return;
            mesh.renderOrder = 1;
            mat.transparent = true;
            mat.opacity = 0.16;
            mat.depthWrite = false;
            mat.color.setHex(0x64748b);
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
            return;
          }

          mesh.visible = sysVisible;
          if (!sysVisible) return;

          mesh.renderOrder = isSelected || isHighlighted ? 2 : 0;
          mat.transparent = false;
          mat.opacity = 1;
          mat.depthWrite = true;
          mat.color.setHex(baseColorHex);

          if (isSelected) {
            mat.emissive.setHex(0x06b6d4);
            mat.emissiveIntensity = 0.42;
          } else if (isHighlighted) {
            mat.emissive.setHex(0xf59e0b);
            mat.emissiveIntensity = 0.36;
          } else {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        });
      });

      // Update joint hotspot colors
      const jointGroup = eng.jointGroups[currentSex];
      if (jointGroup) {
        jointGroup.children.forEach((child) => {
          if (child instanceof THREE.Mesh) {
            const k = child.userData.structureKey as string;
            const mat = child.material as THREE.MeshStandardMaterial;
            const isSel = selectedStructureKey === k;
            const isHi = highlightSet.has(k);
            mat.color.setHex(isSel ? 0x22d3ee : isHi ? 0xf59e0b : 0xff9a3c);
            mat.emissive.setHex(isSel ? 0x06b6d4 : isHi ? 0xb45309 : 0x7c2d12);
            mat.emissiveIntensity = isSel ? 0.6 : 0.25;
            child.scale.setScalar(isSel ? 1.38 : isHi ? 1.2 : 1.0);
          }
        });
      }

      requestRender();
    }

    // Rebuild 3D clinical markers, meridian tubes, referred pain halos, and live pin preview
    function rebuildClinicalOverlays() {
      const eng = engineRef.current;
      if (!eng) return;
      const st = stateRef.current;

      clearGroup(eng.markerGroup);
      clearGroup(eng.meridianGroup);
      clearGroup(eng.referredGroup);
      clearGroup(eng.pinPreviewGroup);
      clearGroup(eng.nerveGroup);
      clearGroup(eng.landmarkGroup);
      clearGroup(eng.chainGroup);
      clearGroup(eng.blindGroup);
      eng.markerHitMeshes = [];

      // Adjust coordinate scale slightly for female model height (~1.61m vs 1.72m male)
      const yScale = st.sex === 'female' ? 0.935 : 1.0;
      const xScale = st.sex === 'female' ? 0.94 : 1.0;

      // 1. Meridian 3D trajectory curves
      st.visibleMeridians.forEach((mer) => {
        if (mer.curvePoints.length < 2) return;
        const pts = mer.curvePoints.map(
          (p) => new THREE.Vector3(p.x * xScale, p.y * yScale, p.z),
        );
        const curve = new THREE.CatmullRomCurve3(pts);
        const isActive = st.activeMeridianId === mer.id;
        const radius = isActive ? 0.0052 : 0.0032;
        const tubeGeo = new THREE.TubeGeometry(curve, 44, radius, 8, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(mer.color),
          emissive: new THREE.Color(mer.color),
          emissiveIntensity: isActive ? 0.72 : 0.35,
          roughness: 0.3,
          metalness: 0.1,
          transparent: true,
          opacity: isActive ? 0.95 : 0.72,
        });
        const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
        tubeMesh.renderOrder = 3;
        eng.meridianGroup.add(tubeMesh);
      });

      // 2. Clinical point markers
      st.visiblePoints.forEach((pt) => {
        const isActive = st.activePointId === pt.id;
        const colorHex = getPointColorHex(pt.type);
        const pos = new THREE.Vector3(
          pt.position.x * xScale,
          pt.position.y * yScale,
          pt.position.z,
        );

        const group = new THREE.Group();
        group.position.copy(pos);

        let coreGeo: THREE.BufferGeometry;
        if (pt.type === 'dong_point') {
          coreGeo = new THREE.OctahedronGeometry(isActive ? 0.017 : 0.012, 0);
        } else if (pt.type === 'massage_zone') {
          coreGeo = new THREE.TorusGeometry(isActive ? 0.022 : 0.016, 0.0045, 10, 24);
        } else if (pt.type === 'custom') {
          coreGeo = new THREE.OctahedronGeometry(isActive ? 0.016 : 0.012, 1);
        } else {
          coreGeo = new THREE.SphereGeometry(isActive ? 0.0155 : 0.011, 16, 16);
        }

        const coreMat = new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: isActive ? 0.85 : 0.42,
          roughness: 0.25,
          metalness: 0.15,
        });
        const coreMesh = new THREE.Mesh(coreGeo, coreMat);
        coreMesh.userData.pointId = pt.id;
        coreMesh.renderOrder = 6;
        group.add(coreMesh);
        eng.markerHitMeshes.push(coreMesh);

        // Outer calibration ring for active or trigger point markers
        if (isActive || pt.type === 'trigger_point') {
          const haloGeo = new THREE.SphereGeometry(isActive ? 0.026 : 0.018, 16, 16);
          const haloMat = new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: isActive ? 0.34 : 0.18,
            depthWrite: false,
          });
          const haloMesh = new THREE.Mesh(haloGeo, haloMat);
          haloMesh.renderOrder = 5;
          group.add(haloMesh);
        }

        // Larger invisible click target for effortless mobile & desktop picking
        const hitGeo = new THREE.SphereGeometry(0.028, 10, 10);
        const hitMat = new THREE.MeshBasicMaterial({
          visible: false,
        });
        const hitMesh = new THREE.Mesh(hitGeo, hitMat);
        hitMesh.userData.pointId = pt.id;
        group.add(hitMesh);
        eng.markerHitMeshes.push(hitMesh);

        eng.markerGroup.add(group);

        // 3. Referred pain zones for active trigger point
        if (isActive && st.showReferredPain && pt.referredZones && pt.referredZones.length > 0) {
          pt.referredZones.forEach((zone) => {
            const zGeo = new THREE.SphereGeometry(zone.radius, 20, 20);
            const zMat = new THREE.MeshBasicMaterial({
              color: zone.intensity === 'primary' ? 0xef4444 : 0xf97316,
              transparent: true,
              opacity: zone.intensity === 'primary' ? 0.3 : 0.2,
              depthWrite: false,
            });
            const zMesh = new THREE.Mesh(zGeo, zMat);
            zMesh.position.set(
              zone.center.x * xScale,
              zone.center.y * yScale,
              zone.center.z,
            );
            zMesh.renderOrder = 4;
            eng.referredGroup.add(zMesh);
          });
        }
      });

      // 4. Live 3D Pin Draft preview marker
      if (st.pinDraft) {
        const p = st.pinDraft.position;
        const previewCore = new THREE.Mesh(
          new THREE.SphereGeometry(0.015, 16, 16),
          new THREE.MeshStandardMaterial({
            color: 0x22d3ee,
            emissive: 0x06b6d4,
            emissiveIntensity: 0.9,
            roughness: 0.2,
          }),
        );
        previewCore.position.set(p.x, p.y, p.z);
        previewCore.renderOrder = 8;
        eng.pinPreviewGroup.add(previewCore);

        const previewHalo = new THREE.Mesh(
          new THREE.SphereGeometry(0.032, 16, 16),
          new THREE.MeshBasicMaterial({
            color: 0x22d3ee,
            transparent: true,
            opacity: 0.28,
            depthWrite: false,
          }),
        );
        previewHalo.position.set(p.x, p.y, p.z);
        previewHalo.renderOrder = 7;
        eng.pinPreviewGroup.add(previewHalo);
      }

      // 5. Peripheral Nerve Pathways & Entrapment Hotspots (v2.0 Diagnostic Mainline)
      st.visibleNerves.forEach((nrv) => {
        if (nrv.curvePoints.length < 2) return;
        const isActive = st.activeNerveId === nrv.id;
        const pts = nrv.curvePoints.map(
          (p) => new THREE.Vector3(p.x * xScale, p.y * yScale, p.z),
        );
        const curve = new THREE.CatmullRomCurve3(pts);
        const radius = isActive ? 0.0056 : 0.0036;
        const tubeMesh = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 40, radius, 8, false),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(nrv.color),
            emissive: new THREE.Color(nrv.color),
            emissiveIntensity: isActive ? 0.85 : 0.45,
            roughness: 0.25,
            transparent: true,
            opacity: isActive ? 0.96 : 0.78,
          }),
        );
        tubeMesh.renderOrder = 5;
        eng.nerveGroup.add(tubeMesh);

        // Entrapment Hotspots along the nerve
        nrv.entrapmentSites.forEach((site) => {
          const sitePos = new THREE.Vector3(
            site.position.x * xScale,
            site.position.y * yScale,
            site.position.z,
          );
          const core = new THREE.Mesh(
            new THREE.SphereGeometry(isActive ? 0.015 : 0.011, 14, 14),
            new THREE.MeshStandardMaterial({
              color: 0xf59e0b,
              emissive: 0xd97706,
              emissiveIntensity: isActive ? 0.9 : 0.55,
              roughness: 0.25,
            }),
          );
          core.position.copy(sitePos);
          core.userData.nerveId = nrv.id;
          core.userData.nerveLabel = `${nrv.name} · ${site.label}`;
          core.renderOrder = 7;
          eng.nerveGroup.add(core);
          eng.markerHitMeshes.push(core);

          const halo = new THREE.Mesh(
            new THREE.SphereGeometry(isActive ? 0.028 : 0.02, 14, 14),
            new THREE.MeshBasicMaterial({
              color: 0xef4444,
              transparent: true,
              opacity: isActive ? 0.34 : 0.2,
              depthWrite: false,
            }),
          );
          halo.position.copy(sitePos);
          halo.renderOrder = 6;
          eng.nerveGroup.add(halo);
        });
      });

      // 6. Bony Landmarks & Joint Palpation Beacons (v2.0 Structural Foundation)
      st.visibleLandmarks.forEach((lm) => {
        const isActive = st.activeLandmarkId === lm.id;
        const pos = new THREE.Vector3(
          lm.position.x * xScale,
          lm.position.y * yScale,
          lm.position.z,
        );
        const beacon = new THREE.Mesh(
          new THREE.OctahedronGeometry(isActive ? 0.017 : 0.012, 0),
          new THREE.MeshStandardMaterial({
            color: isActive ? 0x22d3ee : 0xf1f5f9,
            emissive: isActive ? 0x06b6d4 : 0x38bdf8,
            emissiveIntensity: isActive ? 0.85 : 0.35,
            roughness: 0.2,
          }),
        );
        beacon.position.copy(pos);
        beacon.userData.landmarkId = lm.id;
        beacon.userData.landmarkLabel = lm.name;
        beacon.renderOrder = 7;
        eng.landmarkGroup.add(beacon);
        eng.markerHitMeshes.push(beacon);

        if (isActive) {
          const ring = new THREE.Mesh(
            new THREE.SphereGeometry(0.028, 14, 14),
            new THREE.MeshBasicMaterial({
              color: 0x22d3ee,
              transparent: true,
              opacity: 0.26,
              depthWrite: false,
            }),
          );
          ring.position.copy(pos);
          ring.renderOrder = 6;
          eng.landmarkGroup.add(ring);
        }
      });

      // 7. Myofascial Chain Continuity Ribbons
      st.visibleChains.forEach((chain) => {
        if (chain.curvePoints.length < 2) return;
        const isActive = st.activeChainId === chain.id;
        const pts = chain.curvePoints.map(
          (p) => new THREE.Vector3(p.x * xScale, p.y * yScale, p.z),
        );
        const curve = new THREE.CatmullRomCurve3(pts);
        const mesh = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 44, isActive ? 0.0075 : 0.0045, 10, false),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(chain.color),
            emissive: new THREE.Color(chain.color),
            emissiveIntensity: isActive ? 0.72 : 0.35,
            roughness: 0.3,
            transparent: true,
            opacity: isActive ? 0.88 : 0.52,
          }),
        );
        mesh.renderOrder = 4;
        eng.chainGroup.add(mesh);
      });

      // 8. 3D Blind-Tap Evaluation Marker & Offset Line
      if (st.blindTestMode && st.blindEvaluation) {
        const ev = st.blindEvaluation;
        const clickV = new THREE.Vector3(
          ev.clickedPosition.x,
          ev.clickedPosition.y,
          ev.clickedPosition.z,
        );
        const targetV = new THREE.Vector3(
          ev.targetPosition.x,
          ev.targetPosition.y,
          ev.targetPosition.z,
        );

        const clickPin = new THREE.Mesh(
          new THREE.SphereGeometry(0.015, 16, 16),
          new THREE.MeshStandardMaterial({
            color: ev.hit ? 0x10b981 : 0xf43f5e,
            emissive: ev.hit ? 0x059669 : 0xe11d48,
            emissiveIntensity: 0.9,
          }),
        );
        clickPin.position.copy(clickV);
        clickPin.renderOrder = 9;
        eng.blindGroup.add(clickPin);

        const truePin = new THREE.Mesh(
          new THREE.SphereGeometry(0.016, 16, 16),
          new THREE.MeshStandardMaterial({
            color: 0x22d3ee,
            emissive: 0x06b6d4,
            emissiveIntensity: 0.95,
          }),
        );
        truePin.position.copy(targetV);
        truePin.renderOrder = 9;
        eng.blindGroup.add(truePin);

        const tolHalo = new THREE.Mesh(
          new THREE.SphereGeometry(0.052, 20, 20),
          new THREE.MeshBasicMaterial({
            color: 0x22d3ee,
            transparent: true,
            opacity: 0.22,
            depthWrite: false,
          }),
        );
        tolHalo.position.copy(targetV);
        tolHalo.renderOrder = 8;
        eng.blindGroup.add(tolHalo);

        const lineGeo = new THREE.BufferGeometry().setFromPoints([clickV, targetV]);
        const lineMat = new THREE.LineBasicMaterial({
          color: ev.hit ? 0x34d399 : 0xfb7185,
        });
        const distLine = new THREE.Line(lineGeo, lineMat);
        distLine.renderOrder = 9;
        eng.blindGroup.add(distLine);
      }

      // 9. v3.0 Fu's Subcutaneous Needling Teaching Markers (Subcutaneous Region Orientation Only)
      st.visibleFuMarkers.forEach((fm) => {
        const isActive = st.activeFuMuscleId === fm.id;
        const zNudge = fm.teachingMarkerPos.z < 0 ? -0.014 : 0.014;
        const pos = new THREE.Vector3(
          fm.teachingMarkerPos.x * xScale,
          fm.teachingMarkerPos.y * yScale,
          fm.teachingMarkerPos.z + zNudge,
        );
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(isActive ? 0.028 : 0.019, 0.005, 10, 24),
          new THREE.MeshStandardMaterial({
            color: isActive ? 0x2dd4bf : 0xf59e0b,
            emissive: isActive ? 0x0d9488 : 0xb45309,
            emissiveIntensity: isActive ? 0.9 : 0.5,
            roughness: 0.25,
          }),
        );
        ring.position.copy(pos);
        ring.userData.fuMuscleId = fm.id;
        ring.userData.fuLabel = `浮针教学区 · ${fm.name}`;
        ring.renderOrder = 8;
        eng.markerGroup.add(ring);
        eng.markerHitMeshes.push(ring);

        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(isActive ? 0.011 : 0.008, 12, 12),
          new THREE.MeshStandardMaterial({
            color: isActive ? 0x5eead4 : 0xfbbf24,
            emissive: isActive ? 0x14b8a6 : 0xd97706,
            emissiveIntensity: 0.85,
          }),
        );
        dot.position.copy(pos);
        dot.userData.fuMuscleId = fm.id;
        dot.userData.fuLabel = `浮针教学区 · ${fm.name}`;
        dot.renderOrder = 8;
        eng.markerGroup.add(dot);
        eng.markerHitMeshes.push(dot);
      });

      // 10. ?debug=1 Developer Coordinate Picker Marker + Surface Normal Arrow
      if (st.debugPickMarker) {
        const dp = st.debugPickMarker;
        const origin = new THREE.Vector3(dp.position.x, dp.position.y, dp.position.z);
        const dir = new THREE.Vector3(dp.normal.x, dp.normal.y, dp.normal.z);
        if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
        dir.normalize();

        const dbgBead = new THREE.Mesh(
          new THREE.SphereGeometry(0.011, 16, 16),
          new THREE.MeshStandardMaterial({
            color: 0xf43f5e,
            emissive: 0xe11d48,
            emissiveIntensity: 0.9,
            roughness: 0.2,
          }),
        );
        dbgBead.position.copy(origin);
        dbgBead.renderOrder = 12;
        eng.pinPreviewGroup.add(dbgBead);

        const arrow = new THREE.ArrowHelper(dir, origin, 0.095, 0x38bdf8, 0.024, 0.014);
        arrow.renderOrder = 12;
        eng.pinPreviewGroup.add(arrow);
      }

      requestRender();
    }

    // Load GLB model for requested sex
    const gltfLoader = new GLTFLoader();
    gltfLoader.setMeshoptDecoder(MeshoptDecoder);
    const loadingSexSet = new Set<AnatomySex>();

    function loadSexModel(targetSex: AnatomySex) {
      const eng = engineRef.current;
      if (!eng) return;
      if (eng.modelRoots[targetSex]) {
        setLoadState('ready');
        applyVisualState();
        rebuildClinicalOverlays();
        return;
      }
      if (loadingSexSet.has(targetSex)) return;
      loadingSexSet.add(targetSex);
      setLoadState('loading');
      setLoadProgress(18);
      setErrorMsg('');

      const url = targetSex === 'female' ? femaleModelUrl : maleModelUrl;
      gltfLoader.load(
        url,
        (gltf) => {
          if (disposed) return;
          loadingSexSet.delete(targetSex);

          const root = gltf.scene;
          root.name = `anatomy_${targetSex}`;

          const meshMap = new Map<string, THREE.Mesh[]>();
          const centersMap = new Map<string, THREE.Vector3>();
          const meshCatalog: MeshCatalogItem[] = [];
          let meshCount = 0;

          root.traverse((obj) => {
            if (!(obj instanceof THREE.Mesh)) return;
            const rawName = obj.name || obj.parent?.name || '';
            const strippedName = rawName.replace(/_\d+$/, '');
            const parentName = obj.parent?.name || '';
            const key = CLINICAL_PROFILE_BY_KEY[rawName]
              ? rawName
              : CLINICAL_PROFILE_BY_KEY[strippedName]
                ? strippedName
                : CLINICAL_PROFILE_BY_KEY[parentName]
                  ? parentName
                  : rawName;
            const profile = CLINICAL_PROFILE_BY_KEY[key];
            const system = profile?.system ?? 'muscles';
            const hexColor = profile?.color
              ? new THREE.Color(profile.color).getHex()
              : 0xb5463d;

            let roughness = 0.56;
            let metalness = 0.04;
            let bumpMap: THREE.Texture | null = null;
            let bumpScale = 0;
            let envMapIntensity = 0.65;

            if (system === 'muscles') {
              roughness = 0.68;
              metalness = 0.02;
              bumpMap = muscleBumpTex;
              bumpScale = 0.004;
              envMapIntensity = 0.5;
            } else if (system === 'skeleton') {
              roughness = 0.52;
              metalness = 0.05;
              envMapIntensity = 0.7;
            } else if (system === 'organs') {
              roughness = 0.4;
              metalness = 0.04;
            } else if (system === 'vessels') {
              roughness = 0.34;
              metalness = 0.08;
            } else if (system === 'nerves') {
              roughness = 0.42;
              metalness = 0.06;
            } else if (system === 'skin') {
              roughness = 0.75;
              metalness = 0.01;
              envMapIntensity = 0.45;
            }

            const stdMat = new THREE.MeshStandardMaterial({
              color: hexColor,
              roughness,
              metalness,
              bumpMap,
              bumpScale,
              envMapIntensity,
            });

            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose());
            } else {
              obj.material?.dispose();
            }

            obj.material = stdMat;
            obj.castShadow = !isSoftwareGl && system !== 'skin';
            obj.receiveShadow = !isSoftwareGl && system !== 'skin';
            obj.userData.structureKey = key;
            obj.userData.meshName = rawName || key;
            obj.userData.baseColorHex = hexColor;

            meshCatalog.push({
              meshName: rawName || key,
              structureKey: key,
              zhName: profile?.zhName ?? key,
              system,
              vertexCount: obj.geometry?.attributes?.position?.count ?? 0,
            });

            if (key) {
              const arr = meshMap.get(key) ?? [];
              arr.push(obj);
              meshMap.set(key, arr);
            }
            meshCount++;
          });

          scene.add(root);
          root.updateMatrixWorld(true);

          // Precompute bounding-box centers for smooth camera focusing
          meshMap.forEach((meshes, key) => {
            _box.makeEmpty();
            meshes.forEach((m) => _box.expandByObject(m));
            if (!_box.isEmpty()) {
              const center = new THREE.Vector3();
              _box.getCenter(center);
              centersMap.set(key, center);
            }
          });

          // Build clickable joint hotspots for this sex
          const jointGroup = new THREE.Group();
          jointGroup.name = `joints_${targetSex}`;
          Object.values(CLINICAL_PROFILE_BY_KEY).forEach((profile) => {
            if (profile.system !== 'joints') return;
            const anchor =
              targetSex === 'female' ? profile.anchorFemale ?? profile.anchor : profile.anchor;
            if (!anchor) return;
            const jMesh = new THREE.Mesh(
              new THREE.SphereGeometry(0.024, 16, 16),
              new THREE.MeshStandardMaterial({
                color: 0xff9a3c,
                emissive: 0x7c2d12,
                emissiveIntensity: 0.25,
                roughness: 0.3,
              }),
            );
            jMesh.position.set(anchor[0], anchor[1], anchor[2]);
            jMesh.userData.structureKey = profile.key;
            jMesh.renderOrder = 4;
            jointGroup.add(jMesh);
            centersMap.set(profile.key, new THREE.Vector3(anchor[0], anchor[1], anchor[2]));
          });
          scene.add(jointGroup);

          eng.modelRoots[targetSex] = root;
          eng.meshMaps[targetSex] = meshMap;
          eng.structureCenters[targetSex] = centersMap;
          eng.jointGroups[targetSex] = jointGroup;

          setLoadProgress(100);
          setLoadState('ready');
          applyVisualState();
          rebuildClinicalOverlays();

          if (!isSoftwareGl) {
            renderer.compile(scene, camera);
          }
          requestRender();
          callbacksRef.current.onModelReady?.(targetSex, meshCount);
          callbacksRef.current.onMeshCatalogReady?.(targetSex, meshCatalog);
        },
        (evt) => {
          if (disposed) return;
          if (evt.total > 0) {
            const pct = Math.min(96, Math.round((evt.loaded / evt.total) * 100));
            setLoadProgress(pct);
          }
        },
        (err) => {
          if (disposed) return;
          loadingSexSet.delete(targetSex);
          console.error('Failed to load Open Anatomy 3D GLB:', err);
          setErrorMsg('三维人体模型加载失败，请刷新重试。');
          setLoadState('error');
        },
      );
    }

    engineRef.current = {
      scene,
      camera,
      renderer,
      controls,
      isSoftwareGl,
      modelRoots: {},
      meshMaps: {},
      structureCenters: {},
      jointGroups: {},
      markerGroup,
      meridianGroup,
      referredGroup,
      pinPreviewGroup,
      nerveGroup,
      landmarkGroup,
      chainGroup,
      blindGroup,
      markerHitMeshes: [],
      muscleBumpTex,
      cameraGoalPos: null,
      cameraGoalTarget: null,
      requestRender,
      loadSexModel,
      applyVisualState,
      rebuildClinicalOverlays,
    };

    // Raycasting for hover & click / 3D pinning
    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverCheck = 0;

    function collectVisibleAnatomyMeshes(includeSkin = false): THREE.Object3D[] {
      const eng = engineRef.current;
      if (!eng) return [];
      const st = stateRef.current;
      const targets: THREE.Object3D[] = [];
      const meshMap = eng.meshMaps[st.sex];
      if (meshMap) {
        meshMap.forEach((meshes, key) => {
          // Ignore translucent skin during normal picking; include when debug picker or opaque skin is active
          if (key === 'skin' && !includeSkin && st.skinOpacity < 0.65) return;
          meshes.forEach((m) => {
            if (m.visible) targets.push(m);
          });
        });
      }
      const jg = eng.jointGroups[st.sex];
      if (jg && jg.visible) {
        jg.children.forEach((c) => targets.push(c));
      }
      return targets;
    }

    function updateMouseCoords(clientX: number, clientY: number) {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    }

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) >= 5) return; // < 5px anti-misclick threshold for orbit vs tap

      const eng = engineRef.current;
      if (!eng) return;
      const st = stateRef.current;

      updateMouseCoords(e.clientX, e.clientY);
      raycaster.setFromCamera(_mouse, camera);

      // Developer ?debug=1 Coordinate Picker: capture exact mesh_name, world position & unit normal
      if (st.debugPickerActive) {
        const targets = collectVisibleAnatomyMeshes(true);
        const hits = raycaster.intersectObjects(targets, false);
        if (hits.length > 0) {
          const hit = hits[0];
          const structureKey = (hit.object.userData.structureKey as string) || 'skin';
          const meshName = (hit.object.userData.meshName as string) || structureKey;
          _vA.copy(hit.point);
          _vB.set(0, 0, 1);
          if (hit.face) {
            _vB
              .copy(hit.face.normal)
              .transformDirection(hit.object.matrixWorld)
              .normalize();
          }
          const pos = roundVec3({ x: _vA.x, y: _vA.y, z: _vA.z }, 4);
          const norm = roundVec3({ x: _vB.x, y: _vB.y, z: _vB.z }, 4);
          callbacksRef.current.onDebugPickSurface?.({
            meshName,
            structureKey,
            position: pos,
            normal: norm,
            modelVersion: 'open-anatomy-3d-0.1.0',
            sex: st.sex,
            side: inferAnatomicalSide(structureKey, pos.x),
          });
        }
        return;
      }

      // In Pin Mode, raycast directly onto anatomy surfaces to capture exact (x, y, z)
      if (st.isPinMode) {
        const targets = collectVisibleAnatomyMeshes();
        const hits = raycaster.intersectObjects(targets, false);
        if (hits.length > 0) {
          const hit = hits[0];
          const structureKey = (hit.object.userData.structureKey as string) || 'skin';
          // Offset 4mm along face normal so pinned bead sits cleanly on surface
          _vA.copy(hit.point);
          if (hit.face) {
            _vB
              .copy(hit.face.normal)
              .transformDirection(hit.object.matrixWorld)
              .normalize()
              .multiplyScalar(0.005);
            _vA.add(_vB);
          }
          const pos = roundVec3({ x: _vA.x, y: _vA.y, z: _vA.z }, 4);
          callbacksRef.current.onPickCoordinate({
            position: pos,
            structure: structureKey,
            side: inferAnatomicalSide(structureKey, pos.x),
          });
        }
        return;
      }

      // In 3D Blind-Tap Mode, capture clicked surface coordinate for Euclidean distance scoring
      if (st.blindTestMode) {
        if (st.blindEvaluation) return;
        const targets = collectVisibleAnatomyMeshes();
        const hits = raycaster.intersectObjects(targets, false);
        if (hits.length > 0) {
          const hit = hits[0];
          const pos = roundVec3({ x: hit.point.x, y: hit.point.y, z: hit.point.z }, 4);
          callbacksRef.current.onBlindPickCoordinate?.(pos);
        }
        return;
      }

      // Priority 1: Check 3D clinical markers, nerves & bony landmarks first
      if (eng.markerHitMeshes.length > 0) {
        const mHits = raycaster.intersectObjects(eng.markerHitMeshes, false);
        if (mHits.length > 0) {
          const ud = mHits[0].object.userData;
          if (ud.pointId) {
            callbacksRef.current.onSelectPoint(ud.pointId as string);
            return;
          }
          if (ud.nerveId) {
            callbacksRef.current.onSelectNerve?.(ud.nerveId as string);
            return;
          }
          if (ud.landmarkId) {
            callbacksRef.current.onSelectLandmark?.(ud.landmarkId as string);
            return;
          }
          if (ud.fuMuscleId) {
            callbacksRef.current.onSelectFuMuscle?.(ud.fuMuscleId as string);
            return;
          }
        }
      }

      // Priority 2: Check anatomical structures (locked during 3D quiz so orbiting/clicking never exits quiz)
      if (st.quizMode) {
        return;
      }
      const targets = collectVisibleAnatomyMeshes();
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const structureKey = hits[0].object.userData.structureKey as string;
        if (structureKey) {
          callbacksRef.current.onSelectStructure(structureKey);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 55) return;
      lastHoverCheck = now;

      const eng = engineRef.current;
      if (!eng) return;
      const st = stateRef.current;

      // Prevent structure-name spoiler tooltip while answering 3D muscle quiz or 3D blind-tap
      if ((st.quizMode && !st.quizReveal) || (st.blindTestMode && !st.blindEvaluation)) {
        renderer.domElement.style.cursor = st.blindTestMode ? 'crosshair' : 'grab';
        setHoverInfo(null);
        return;
      }

      const rect = renderer.domElement.getBoundingClientRect();
      updateMouseCoords(e.clientX, e.clientY);
      raycaster.setFromCamera(_mouse, camera);

      const relX = e.clientX - rect.left;
      const relY = e.clientY - rect.top;

      if (!st.isPinMode && eng.markerHitMeshes.length > 0) {
        const mHits = raycaster.intersectObjects(eng.markerHitMeshes, false);
        if (mHits.length > 0) {
          const ud = mHits[0].object.userData;
          if (ud.pointId) {
            const pt = st.visiblePoints.find((p) => p.id === ud.pointId);
            if (pt) {
              renderer.domElement.style.cursor = 'pointer';
              setHoverInfo({
                label: pt.name,
                sublabel: pt.code ? `${pt.code} · 点击查看临床定位` : '点击查看临床定位',
                x: relX,
                y: relY,
              });
              return;
            }
          }
          if (ud.nerveId) {
            renderer.domElement.style.cursor = 'pointer';
            setHoverInfo({
              label: String(ud.nerveLabel || '周围神经卡压点'),
              sublabel: '点击查看神经走行与卡压鉴别',
              x: relX,
              y: relY,
            });
            return;
          }
          if (ud.landmarkId) {
            renderer.domElement.style.cursor = 'pointer';
            setHoverInfo({
              label: String(ud.landmarkLabel || '骨性定位标志'),
              sublabel: '点击查看触诊定位与附着肌肉',
              x: relX,
              y: relY,
            });
            return;
          }
          if (ud.fuMuscleId) {
            renderer.domElement.style.cursor = 'pointer';
            setHoverInfo({
              label: String(ud.fuLabel || '浮针教学标记'),
              sublabel: '皮下层次教学区（点击查看危险结构与 RAP）',
              x: relX,
              y: relY,
            });
            return;
          }
        }
      }

      const targets = collectVisibleAnatomyMeshes();
      const hits = raycaster.intersectObjects(targets, false);
      if (hits.length > 0) {
        const key = hits[0].object.userData.structureKey as string;
        const prof = CLINICAL_PROFILE_BY_KEY[key];
        renderer.domElement.style.cursor = st.isPinMode ? 'crosshair' : 'pointer';
        setHoverInfo({
          label: prof ? prof.zhName : key,
          sublabel: st.isPinMode
            ? `点击采集三维坐标 (${hits[0].point.x.toFixed(3)}, ${hits[0].point.y.toFixed(3)}, ${hits[0].point.z.toFixed(3)})`
            : prof?.enName ?? '',
          x: relX,
          y: relY,
        });
      } else {
        renderer.domElement.style.cursor = st.isPinMode ? 'crosshair' : 'grab';
        setHoverInfo(null);
      }
    };

    const onPointerLeave = () => {
      setHoverInfo(null);
    };

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // ResizeObserver for crisp viewport sizing when sidebars open/close or window resizes
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.floor(entry.contentRect.width), 200);
        const h = Math.max(Math.floor(entry.contentRect.height), 200);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(mountEl);

    // Trigger initial model load
    loadSexModel(stateRef.current.sex);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      muscleBumpTex.dispose();
      shadowTex.dispose();
      envRT.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
      renderer.dispose();
      engineRef.current = null;
    };
  }, []);

  // Load sex model when sex changes
  useEffect(() => {
    engineRef.current?.loadSexModel(sex);
  }, [sex]);

  // Sync material visibility, highlights, isolation, 4D viewer mode, and 3D quiz mode
  useEffect(() => {
    engineRef.current?.applyVisualState();
  }, [
    sex,
    visibility,
    skinOpacity,
    selected,
    isolatedKey,
    xrayIsolate,
    hiddenKeys,
    highlightedStructureKeys,
    viewerMode,
    quizMode,
    quizTargetMeshKey,
    quizReveal,
  ]);

  // Sync clinical markers, meridians, nerves, landmarks, chains, referred pain, pin draft & blind eval
  useEffect(() => {
    engineRef.current?.rebuildClinicalOverlays();
  }, [
    sex,
    visiblePoints,
    visibleMeridians,
    activeMeridianId,
    activePointId,
    showReferredPain,
    pinDraft,
    visibleNerves,
    activeNerveId,
    visibleLandmarks,
    activeLandmarkId,
    visibleChains,
    activeChainId,
    blindTestMode,
    blindEvaluation,
    visibleFuMarkers,
    activeFuMuscleId,
    debugPickMarker,
  ]);

  // Capture current camera view on demand (v3.0 Saved Custom Views)
  useEffect(() => {
    if (!captureCameraNonce) return;
    const eng = engineRef.current;
    if (!eng) return;
    callbacksRef.current.onCaptureCameraView?.(
      roundVec3({ x: eng.camera.position.x, y: eng.camera.position.y, z: eng.camera.position.z }, 3),
      roundVec3({ x: eng.controls.target.x, y: eng.controls.target.y, z: eng.controls.target.z }, 3),
    );
  }, [captureCameraNonce]);

  // Restore saved custom camera view
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng || !customCameraRestore) return;
    eng.cameraGoalPos = new THREE.Vector3(
      customCameraRestore.position.x,
      customCameraRestore.position.y,
      customCameraRestore.position.z,
    );
    eng.cameraGoalTarget = new THREE.Vector3(
      customCameraRestore.target.x,
      customCameraRestore.target.y,
      customCameraRestore.target.z,
    );
    eng.requestRender();
  }, [customCameraRestore]);

  // Handle preset camera transitions
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng || !cameraCommand) return;
    const { pos, target } = getCameraCoordsForPreset(cameraCommand.preset);
    eng.cameraGoalPos = new THREE.Vector3(pos[0], pos[1], pos[2]);
    eng.cameraGoalTarget = new THREE.Vector3(target[0], target[1], target[2]);
    eng.requestRender();
  }, [cameraCommand]);

  // Handle smooth focus-on-point or focus-on-structure
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng || !focusTarget) return;

    let tgt: THREE.Vector3 | null = null;
    if (focusTarget.position) {
      const yScale = stateRef.current.sex === 'female' ? 0.935 : 1.0;
      const xScale = stateRef.current.sex === 'female' ? 0.94 : 1.0;
      tgt = new THREE.Vector3(
        focusTarget.position.x * xScale,
        focusTarget.position.y * yScale,
        focusTarget.position.z,
      );
    } else if (focusTarget.structureKey) {
      const c = eng.structureCenters[stateRef.current.sex]?.get(focusTarget.structureKey);
      if (c) tgt = c.clone();
    }

    if (!tgt) return;

    // Choose optimal anterior/posterior viewing angle based on Z position of target
    const viewDirZ = tgt.z < -0.025 ? -1 : 1;
    const viewDirX = Math.abs(tgt.x) > 0.14 ? Math.sign(tgt.x) * 0.55 : tgt.x * 1.1;
    const offset = new THREE.Vector3(viewDirX, 0.12, viewDirZ * 1.05).normalize().multiplyScalar(1.08);

    eng.cameraGoalTarget = tgt;
    eng.cameraGoalPos = tgt.clone().add(offset);
    eng.requestRender();
  }, [focusTarget]);

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#0B1018] select-none"
      data-testid="anatomy-viewport"
      data-model-state={loadState}
      data-sex={sex}
      data-pin-mode={isPinMode ? 'true' : 'false'}
    >
      {/* Dedicated empty mount node for WebGL canvas (never re-created on React re-renders) */}
      <div ref={containerRef} className="w-full h-full" />

      {/* 3D Quiz Spoiler-Free Top Hint / Post-Answer Revealed Label */}
      {quizMode && !quizReveal && (
        <div className="pointer-events-none absolute top-3.5 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-md bg-[#111927] border border-rose-500/45 text-xs text-rose-200 whitespace-nowrap shadow-md">
          3D 识肌 · 拖拽旋转观察红色目标肌，答题后自动揭晓结构名称
        </div>
      )}
      {quizMode && quizReveal && quizRevealLabel && (
        <div
          data-testid="quiz-3d-reveal-banner"
          className="pointer-events-none absolute top-3.5 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-md bg-[#0E1E1B] border border-emerald-500/55 text-xs font-medium text-emerald-200 whitespace-nowrap shadow-md"
        >
          已揭晓目标结构：{quizRevealLabel}
        </div>
      )}

      {/* 3D Blind-Tap Spoiler-Free Top Hint */}
      {blindTestMode && !blindEvaluation && (
        <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-md bg-[#111927] border border-amber-500/45 text-xs text-amber-200 whitespace-nowrap">
          3D 起止点/穴位盲测 · 旋转人体并直接点击目标位置表面计算欧氏偏差
        </div>
      )}

      {/* Pin Mode subtle top instruction bar (non-blocking, solid dark surface, no backdrop-filter) */}
      {isPinMode && (
        <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-md bg-[#111927] border border-cyan-500/40 text-xs text-cyan-200 whitespace-nowrap">
          三维标点模式已开启 · 直接点击人体模型表面采集精确 (X, Y, Z) 坐标
        </div>
      )}

      {/* Hover Tooltip */}
      {hoverInfo && (
        <div
          className="pointer-events-none absolute z-30 px-2.5 py-1.5 rounded bg-[#0F172A]/95 border border-slate-700/80 shadow-lg max-w-[260px]"
          style={{
            left: Math.min(hoverInfo.x + 14, (containerRef.current?.clientWidth ?? 800) - 240),
            top: Math.max(hoverInfo.y - 44, 12),
          }}
        >
          <div className="text-xs font-medium text-slate-100 truncate">{hoverInfo.label}</div>
          {hoverInfo.sublabel && (
            <div className="text-[11px] text-slate-400 font-mono-tabular truncate mt-0.5">
              {hoverInfo.sublabel}
            </div>
          )}
        </div>
      )}

      {/* Loading Backdrop */}
      {loadState === 'loading' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0B1018]/92">
          <div className="w-56 space-y-3 text-center">
            <div className="text-sm font-medium text-slate-200">
              正在加载三维解剖模型（{sex === 'male' ? '男性' : '女性'}）
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-cyan-500 transition-all duration-200"
                style={{ width: `${loadProgress}%` }}
              />
            </div>
            <div className="text-xs font-mono-tabular text-slate-400">
              Open Anatomy 3D · {loadProgress}%
            </div>
          </div>
        </div>
      )}

      {/* Error or Context Lost Fallback */}
      {(loadState === 'error' || contextLost) && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0B1018]/95 p-6">
          <div className="max-w-sm rounded-lg border border-slate-800 bg-[#121926] p-6 text-center space-y-3">
            <div className="text-sm font-semibold text-rose-400">
              {contextLost ? 'WebGL 渲染上下文已暂停' : '三维模型加载异常'}
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {errorMsg || '当前浏览器图形上下文暂时不可用，请重试加载三维解剖引擎。'}
            </p>
            <button
              type="button"
              onClick={() => engineRef.current?.loadSexModel(sex)}
              className="px-4 py-2 text-xs font-medium rounded-md bg-cyan-600 text-white hover:bg-cyan-500 transition-colors"
            >
              重新加载模型
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
