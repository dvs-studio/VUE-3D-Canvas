/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * VUE 3D Canvas - Main Application Entry
 * Author / Creator: Victory Ukpong
 * 
 * High-performance, lightweight, non-raytraced 3D texturing and painting application
 * using the browser WebGL renderer and backward-compatible .xblend project files.
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  ToolType, 
  BrushPreset, 
  Layer, 
  BlendMode, 
  ViewportShadingMode, 
  SelectionMask, 
  MeshModelAsset,
  BloomSettings,
  SurfaceShadingMode,
  PatternStampConfig,
  EdgeWearConfig,
  LayerPBRSettings,
  ThemeMode,
  PreferencesState,
  TextureFillConfig,
  GizmoStyle,
  BaseLayerSettings,
} from './core/types';
import { DEFAULT_BRUSH_PRESETS } from './tools/brushPresets';
import { chooseExternalAssetFolder, scanRememberedExternalAssetFolder, type ExternalAsset } from './tools/externalAssetLibrary';
import { UndoRingBuffer } from './core/history';
import { WasmMemoryEngine } from './core/wasmMemoryEngine';
import { XBlendManager } from './core/xblendFormat';
import { FillSuite, TriplanarConfig } from './tools/fillSuite';
import * as THREE from 'three';
import { geometryToOBJ } from './renderer/objExporter';
import { BUILTIN_MODELS, parseOBJ, repairArchitecturalMesh, reimportUVsFromOBJ } from './renderer/modelGeometry';
import { UVChannelManager } from './tools/uvChannelManager';
import { SmartUVUnwrapEngine } from './tools/smartUVUnwrap';

import { PhotoshopMenuBar } from './ui/PhotoshopMenuBar';
import { ToolOptionsBar } from './ui/ToolOptionsBar';
import { TabletBrushCarousel } from './ui/TabletBrushCarousel';
import { ToolBox } from './ui/ToolBox';
import { DockablePanelFrame } from './ui/DockablePanelFrame';
import { LayersPanel } from './ui/panels/LayersPanel';
import { ColorWheelPanel } from './ui/panels/ColorWheelPanel';
import { BrushLibraryPanel } from './ui/panels/BrushLibraryPanel';
import { AssetGalleryModule } from './ui/AssetGalleryModule';
import { NavigatorPanel } from './ui/panels/NavigatorPanel';
import { MeshPartsPanel, type MeshPartOption } from './ui/panels/MeshPartsPanel';
import { CircularCarousel } from './ui/CircularCarousel';
import { NumpadOverlay } from './ui/NumpadOverlay';
import { TriplanarDialog } from './ui/TriplanarDialog';
import { GaussianBlurDialog } from './ui/GaussianBlurDialog';
import { StochasticScatterDialog } from './ui/StochasticScatterDialog';
import { StitchStudioDialog } from './ui/StitchStudioDialog';
import { LayerSettingsModal } from './ui/LayerSettingsModal';
import { BaseLayerSettingsDialog, DEFAULT_BASE_LAYER_SETTINGS } from './ui/BaseLayerSettingsDialog';
import { PatternStampDialog } from './ui/PatternStampDialog';
import { EdgeWearDialog } from './ui/EdgeWearDialog';
import { ExportModelDialog } from './ui/ExportModelDialog';
import { PreferencesModal } from './ui/PreferencesModal';
import { TextureAutoNodeModal } from './ui/TextureAutoNodeModal';
import { PatternStampEngine } from './tools/patternStampTool';
import { EdgeWearEngine } from './tools/edgeWearFilter';
import { TextureFilterConfig, TextureFilterKind, applyTextureFilterToCanvas } from './tools/textureFilters';
import { TextureFilterDialog } from './ui/TextureFilterDialog';
import { BumpLevelsDialog, BumpLevels, applyBumpLevelsToLayer } from './ui/BumpLevelsDialog';
import { LayerConversions } from './tools/layerConversions';
import { applyHeightLevels, DEFAULT_HEIGHT_LEVELS } from './tools/heightLevels';
import { GaussianBlurOptions } from './tools/gaussianBlur';
import { StochasticScatterConfig } from './tools/stochasticScatter';
import { StitchConfig } from './tools/stitchStudio';
import { ProjectionModal } from './ui/ProjectionModal';
import { AboutModal } from './ui/AboutModal';
import { ProjectSettingsModal, MatchedTextureMap } from './ui/ProjectSettingsModal';
import { ExportTextureDialog } from './ui/ExportTextureDialog';
import { DockerGroup, DockerTabItem } from './ui/DockerGroup';
import { SymmetryPanel } from './ui/panels/SymmetryPanel';
import { MaskPanel } from './ui/panels/MaskPanel';
import { SubdivisionPanel } from './ui/panels/SubdivisionPanel';
import { buildCombinedHeightMap, createSubdivisionPreviewGeometry } from './renderer/subdivisionPreview';
import type { SubdivisionPreviewOptions } from './renderer/subdivisionPreview';
import { UndoSettingsDialog } from './ui/UndoSettingsDialog';
import { SymmetryConfig, SymmetryEngine } from './tools/symmetryEngine';
import { GpuDiagnosticsModal } from './ui/GpuDiagnosticsModal';
import { LagoonMenu } from './ui/LagoonMenu';

import { Viewport3D } from './renderer/Viewport3D';
import { Viewport2D } from './renderer/Viewport2D';
import { 
  Layers as LayersIcon, 
  Palette, 
  Paintbrush, 
  Compass, 
  Share2, 
  History, 
  Hash, 
  HardDrive,
  SplitSquareVertical,
  Square as SquareIcon,
  Eraser,
  Sparkles,
  Stamp,
  Fingerprint,
  PenTool,
  PaintBucket,
  Pipette,
  Hand,
  ZoomIn,
  Sliders,
  Settings,
  Tablet,
  Image as ImageIcon
} from 'lucide-react';

export default function App() {
  // Initialize layers with base offscreen canvases
  const [layers, setLayers] = useState<Layer[]>(() => {
    const memory = WasmMemoryEngine.getInstance();
    const createLayer = (id: string, name: string, channel: any = 'color'): Layer => {
      const cvs = document.createElement('canvas');
      cvs.width = 1024;
      cvs.height = 1024;
      const ctx = cvs.getContext('2d')!;
      memory.registerBuffer(1024 * 1024 * 4);
      return {
        id,
        name,
        visible: true,
        opacity: 100,
        blendMode: 'normal',
        locked: false,
        canvas: cvs,
        ctx,
        channel,
      };
    };

    const baseLayer = createLayer('layer_base', 'Base Color Layer');
    baseLayer.isBaseLayer = true;
    baseLayer.locked = true;
    // The base is a protected world-space background, not a UV paint canvas.
    baseLayer.ctx.clearRect(0, 0, 1024, 1024);

    const decalLayer = createLayer('layer_details', 'Paint & Details Layer');

    return [baseLayer, decalLayer];
  });

  const [activeLayerId, setActiveLayerId] = useState<string>('layer_details');
  const [maskEditLayerId, setMaskEditLayerId] = useState<string | null>(null);
  const [maskDiagnosticLayerId, setMaskDiagnosticLayerId] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<ToolType>('brush');
  const [brushes, setBrushes] = useState<BrushPreset[]>(DEFAULT_BRUSH_PRESETS);
  const [activeBrush, setActiveBrush] = useState<BrushPreset>(DEFAULT_BRUSH_PRESETS[0]);
  const [primaryColor, setPrimaryColor] = useState<string>('#e6e6e6');
  const [secondaryColor, setSecondaryColor] = useState<string>('#1a1a1a');

  // Application Preferences & Workspace Settings
  const [preferences, setPreferences] = useState<PreferencesState>(() => {
    const defaults: PreferencesState = {
      constantRefresh: false,
      refreshRateMode: 'on_demand',
      customRefreshRate: 60,
      gizmoStyle: 'box',
      gizmoSizePercent: 100,
      uiScalePercent: 100,
      tabletMode: false,
      navSensitivity: 1.0,
      optionsBarLayout: 'clusters',
      tabletSubOperator: 'radial',
      architecturalRepair: false,
      gizmoLabelMargin: 31,
      gizmoLabelFontSize: 8,
      autoHideFloatingDialogs: true,
      selectionFeedback: 'lighten',
    };
    try {
      const saved = localStorage.getItem('vue3d_preferences');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.fileNormalsOnImport !== true) {
          parsed.architecturalRepair = false;
          parsed.fileNormalsOnImport = true;
          localStorage.setItem('vue3d_preferences', JSON.stringify({ ...defaults, ...parsed }));
        }
        return { ...defaults, ...parsed };
      }
    } catch {}
    return defaults;
  });

  const handleUpdatePreferences = useCallback((patch: Partial<PreferencesState>) => {
    setPreferences(prev => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem('vue3d_preferences', JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  // 3D Viewport State
  const [modelKey, setModelKey] = useState<string>('sphere');
  const [customOBJText, setCustomOBJText] = useState<string | undefined>(undefined);
  const [activeGeometry, setActiveGeometry] = useState<THREE.BufferGeometry>(() => {
    const geom = BUILTIN_MODELS.sphere().geometry;
    UVChannelManager.ensureBaseChannels(geom);
    return geom;
  });
  const exportMesh = useMemo(() => new THREE.Mesh(activeGeometry), [activeGeometry]);
  const [activeUVChannel, setActiveUVChannel] = useState<string>('uv_original');
  const [uvGeometryVersion, setUvGeometryVersion] = useState(0);
  const [isXRayBrushActive, setIsXRayBrushActive] = useState<boolean>(false);
  const [xrayVertexSelection, setXrayVertexSelection] = useState<Set<number>>(new Set());

  // Keep activeGeometry synchronized when model or OBJ changes
  useEffect(() => {
    let geom: THREE.BufferGeometry;
    if (customOBJText) {
      geom = parseOBJ(customOBJText);
    } else if (BUILTIN_MODELS[modelKey]) {
      geom = BUILTIN_MODELS[modelKey]().geometry;
    } else {
      geom = BUILTIN_MODELS.suzanneHeadEyes().geometry;
    }
    if (customOBJText && preferences.architecturalRepair === true) {
      repairArchitecturalMesh(geom);
    }
    UVChannelManager.ensureBaseChannels(geom);
    setActiveGeometry(geom);
    setActiveUVChannel('uv_original');
    setXrayVertexSelection(new Set());
  }, [modelKey, customOBJText, preferences.architecturalRepair]);

  const [shadingMode, setShadingMode] = useState<ViewportShadingMode>('material');
  const [viewMode, setViewMode] = useState<'3d' | '2d' | 'split'>('3d');
  const [splitRatio, setSplitRatio] = useState(0.5);
  const [isSplitDragging, setIsSplitDragging] = useState(false);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const handleSplitPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isSplitDragging || viewMode !== 'split' || !splitContainerRef.current) return;
    const rect = splitContainerRef.current.getBoundingClientRect();
    const availableWidth = Math.max(1, rect.width - 8);
    setSplitRatio(Math.max(0.25, Math.min(0.75, (event.clientX - rect.left) / availableWidth)));
  };
  const handleSplitPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsSplitDragging(true);
  };
  const handleSplitPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    setIsSplitDragging(false);
  };
  const [isOrtho, setIsOrtho] = useState<boolean>(false);
  const [zoomFactor, setZoomFactor] = useState<number>(1.0);
  const [selectionMask, setSelectionMask] = useState<SelectionMask | null>(null);

  // Live undo is a normal stack (default 30). Only the .xblend file stores 3 states.
  const [undoBuffer] = useState<UndoRingBuffer>(() => new UndoRingBuffer());

  // Procedural Node Graph
  const [materialProps, setMaterialProps] = useState({
    metallic: 0.15,
    roughness: 0.35,
    normalStrength: 1.0,
    clearcoat: 0.1,
    ior: 1.45,
  });

  // Project Settings & File Management (.xblend)
  const [projectName, setProjectName] = useState<string>('VUE3D_Model_Project');
  const [embed3DAssets, setEmbed3DAssets] = useState<boolean>(false); // Linked by default

  // Screenshot Projection & Strict Navigation Lock
  const [isNavLocked, setIsNavLocked] = useState<boolean>(false);
  const [projectionScreenshotUrl, setProjectionScreenshotUrl] = useState<string | null>(null);
  const [isProjectionModalOpen, setIsProjectionModalOpen] = useState<boolean>(false);

  // Android / Tablet Touch Input Navigation Toggle
  const [touchNavEnabled, setTouchNavEnabled] = useState<boolean>(false);

  // Square Gizmo & Viewport Layout (Perspective vs Quad View)
  const [showGizmo, setShowGizmo] = useState<boolean>(true);
  const [viewLayout, setViewLayout] = useState<'perspective' | 'quad'>('perspective');

  // Live Canonical Composite Canvas for 3D Viewport & Navigator Clone
  const [compositeCanvas] = useState<HTMLCanvasElement>(() => {
    const cvs = document.createElement('canvas');
    cvs.width = 1024;
    cvs.height = 1024;
    const ctx = cvs.getContext('2d')!;
    ctx.fillStyle = '#9c9c9c';
    ctx.fillRect(0, 0, 1024, 1024);
    return cvs;
  });

  // CorelDraw-style Texture & Alpha Mask Export Dialog State
  const [exportDialogOpen, setExportDialogOpen] = useState<boolean>(false);
  const [exportDialogLayerId, setExportDialogLayerId] = useState<string>('layer_details');
  const [exportDialogMode, setExportDialogMode] = useState<'merged' | 'alpha_mask'>('merged');

  // Docker Tabs grouping state
  const [useDockerTabs, setUseDockerTabs] = useState<boolean>(true);
  const [dockerGroup1Tab, setDockerGroup1Tab] = useState<string>('layers');
  const [dockerGroup2Tab, setDockerGroup2Tab] = useState<string>('navigator');

  const handleOpenExportDialog = (layerId: string, mode: 'merged' | 'alpha_mask') => {
    setExportDialogLayerId(layerId);
    setExportDialogMode(mode);
    setExportDialogOpen(true);
  };

  // UI Dialogs
  const [isCarouselOpen, setIsCarouselOpen] = useState<boolean>(false);
  const [isTriplanarOpen, setIsTriplanarOpen] = useState<boolean>(false);
  const [externalAssets, setExternalAssets] = useState<ExternalAsset[]>([]);
  const [isScanningExternalAssets, setIsScanningExternalAssets] = useState(false);
  const [externalAssetStatus, setExternalAssetStatus] = useState('');

  const handleScanExternalAssetFolder = useCallback(async () => {
    setIsScanningExternalAssets(true);
    setExternalAssetStatus('Scanning selected library…');
    try {
      const assets = await chooseExternalAssetFolder();
      setExternalAssets(assets);
      setExternalAssetStatus(assets.length ? `${assets.length} library images found` : 'No images found in texture / brush / mask folders');
    } catch (error) {
      setExternalAssetStatus(error instanceof Error ? error.message : 'Could not scan the selected folder');
    } finally { setIsScanningExternalAssets(false); }
  }, []);

  useEffect(() => {
    let active = true;
    scanRememberedExternalAssetFolder().then(assets => {
      if (active && assets.length) { setExternalAssets(assets); setExternalAssetStatus(`${assets.length} remembered library images loaded`); }
    }).catch(() => { /* Re-select the folder when permission is required. */ });
    return () => { active = false; };
  }, []);
  const [isTextureFilterOpen, setIsTextureFilterOpen] = useState<boolean>(false);
  const [textureFilterInitialKind, setTextureFilterInitialKind] = useState<TextureFilterKind | undefined>(undefined);
  const [bumpLevelsTargetId, setBumpLevelsTargetId] = useState<string | null>(null);
  const [bumpLevelsMode, setBumpLevelsMode] = useState<'bump' | 'displacement'>('bump');
  const [isGaussianBlurOpen, setIsGaussianBlurOpen] = useState<boolean>(false);
  const [isStochasticScatterOpen, setIsStochasticScatterOpen] = useState<boolean>(false);
  const [isStitchStudioOpen, setIsStitchStudioOpen] = useState<boolean>(false);
  const [isAboutOpen, setIsAboutOpen] = useState<boolean>(false);
  const [isProjectSettingsOpen, setIsProjectSettingsOpen] = useState<boolean>(false);
  const [isUndoSettingsOpen, setIsUndoSettingsOpen] = useState<boolean>(false);
  const [surfaceMode, setSurfaceMode] = useState<SurfaceShadingMode>('default');

  const [isPreferencesOpen, setIsPreferencesOpen] = useState<boolean>(false);
  const [isLagoonActive, setIsLagoonActive] = useState<boolean>(false);

  // Tablet Mode Workspace Drawer & Carousel States
  const [tabletDrawerOpen, setTabletDrawerOpen] = useState<boolean>(false);
  const [isTabletToolsOpen, setIsTabletToolsOpen] = useState<boolean>(false);
  const [isTabletOptionsOpen, setIsTabletOptionsOpen] = useState<boolean>(false);

  // Texture Import Dialog State
  const [isTextureAutoNodeOpen, setIsTextureAutoNodeOpen] = useState<boolean>(false);
  const [stagedTextureUrl, setStagedTextureUrl] = useState<string>('');
  const [stagedTextureName, setStagedTextureName] = useState<string>('');
  const textureFileInputRef = useRef<HTMLInputElement | null>(null);

  const [isGpuDiagnosticsOpen, setIsGpuDiagnosticsOpen] = useState<boolean>(false);

  // Layer Material & PBR Settings Modal
  const [isLayerSettingsOpen, setIsLayerSettingsOpen] = useState<boolean>(false);
  const [layerSettingsTargetId, setLayerSettingsTargetId] = useState<string | null>(null);
  const [isBaseLayerSettingsOpen, setIsBaseLayerSettingsOpen] = useState(false);
  const [baseLayerSettings, setBaseLayerSettings] = useState<BaseLayerSettings>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('vue3d_base_layer_colours') || 'null');
      return { ...DEFAULT_BASE_LAYER_SETTINGS, ...(saved || {}), colorAOpacity: 100, colorBOpacity: 100, layerOpacity: 100 };
    } catch { return { ...DEFAULT_BASE_LAYER_SETTINGS }; }
  });

  const updateBaseLayerSettings = (patch: Partial<BaseLayerSettings>) => {
    setBaseLayerSettings(current => ({ ...current, ...patch }));
  };
  const resetBaseLayerSettings = () => {
    setBaseLayerSettings({ ...DEFAULT_BASE_LAYER_SETTINGS });
    setLayers(prev => prev.map(layer => layer.isBaseLayer ? { ...layer, opacity: 100 } : layer));
  };
  const saveBaseLayerSettings = () => {
    try {
      localStorage.setItem('vue3d_base_layer_colours', JSON.stringify({ colorA: baseLayerSettings.colorA, colorB: baseLayerSettings.colorB, tileScale: baseLayerSettings.tileScale ?? 2 }));
    } catch (error) { console.warn('Base layer colour preferences could not be saved:', error); }
    setIsBaseLayerSettingsOpen(false);
  };

  // Pattern Stamp Tool Config & Dialog
  const [isPatternStampDialogOpen, setIsPatternStampDialogOpen] = useState<boolean>(false);
  const [patternStampConfig, setPatternStampConfig] = useState<PatternStampConfig>({
    stampId: 'hazard_stripes',
    stampName: 'Hazard Caution',
    stampDataUrl: '',
    size: 80,
    rotation: 0,
    opacity: 100,
    sharpness: 0.9,
    missingEdgeAmount: 0.15,
    edgeJitter: 0.1,
    enableGrungeOverlay: false,
    grungePreset: 'scratched',
    grungeBlendMode: 'multiply',
    grungeOpacity: 60,
    grungeScale: 1.5,
  });

  // Edge Wear & AO Curvature Filter Dialog
  const [isEdgeWearDialogOpen, setIsEdgeWearDialogOpen] = useState<boolean>(false);

  // Theme & Mesh Component Visibility State
  const [currentTheme, setCurrentTheme] = useState<ThemeMode>('cs5');
  const [meshComponentVisibility, setMeshComponentVisibility] = useState<string>('all');
  const [isolateSelectedGroupOnly, setIsolateSelectedGroupOnly] = useState<boolean>(false);
  const [hiddenMeshComponents, setHiddenMeshComponents] = useState<string[]>([]);
  const [frameMeshComponentTrigger, setFrameMeshComponentTrigger] = useState<{ id: string; timestamp: number } | null>(null);
  const meshPartOptions = useMemo<MeshPartOption[]>(() => {
    const indices = activeGeometry.userData?.componentIndices as Record<string, Uint32Array> | undefined;
    const names = activeGeometry.userData?.componentNames as Record<string, string> | undefined;
    if (indices && Object.keys(indices).length) return Object.keys(indices).map(id => ({ id, name: names?.[id] || id.replace(/_/g, ' ') }));
    if (activeGeometry.groups?.length) return activeGeometry.groups.map((group, index) => ({ id: String(index), name: names?.[String(index)] || `Part ${index + 1}` }));
    return [];
  }, [activeGeometry]);
  useEffect(() => { setMeshComponentVisibility('all'); setHiddenMeshComponents([]); setIsolateSelectedGroupOnly(false); setFrameMeshComponentTrigger(null); }, [activeGeometry]);
  const toggleMeshPartVisibility = (id: string, visible: boolean) => setHiddenMeshComponents(current => visible ? current.filter(item => item !== id) : current.includes(id) ? current : [...current, id]);
  const showAllMeshParts = () => { setHiddenMeshComponents([]); setMeshComponentVisibility('all'); setIsolateSelectedGroupOnly(false); };
  const frameSelectedMeshPart = (id = meshComponentVisibility) => {
    if (id === 'all') return;
    setHiddenMeshComponents(current => current.filter(partId => partId !== id));
    setFrameMeshComponentTrigger({ id, timestamp: Date.now() });
  };
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', currentTheme);
    document.documentElement.className = `theme-${currentTheme}`;
    document.body.setAttribute('data-theme', currentTheme);
    document.body.className = `theme-${currentTheme}`;
  }, [currentTheme]);

  // Model & Multi-Channel Exporter Dialog
  const [isExportModelDialogOpen, setIsExportModelDialogOpen] = useState<boolean>(false);

  // Symmetry Tool Configuration
  const [symmetryConfig, setSymmetryConfig] = useState<SymmetryConfig>({
    axis: 'X',
    direction: '+ to -',
    originMode: 'mesh_origin',
    locatorValue: 0,
    activeRealtimeMirror: false,
    showVirtualCursorPlane: false,
    axes: {
      X: true,
      Y: false,
      Z: false,
    },
  });

  // Floating & Docked Panels Visibility. Keep the Window menu state between launches.
  const defaultActivePanels: Record<string, boolean> = {
    layers: true,
    brushes: true,
    colorWheel: true,
    navigator: true,
    symmetry: true,
    masking: false,
    uvEditor: false,
    subdivision: true,
    meshParts: true,
    assetGallery: true,
  };
  const defaultPanelFloating: Record<string, boolean> = {
    layers: false,
    brushes: false,
    colorWheel: false,
    navigator: false,
    symmetry: false,
    masking: false,
    uvEditor: true,
    meshParts: false,
    assetGallery: false,
  };
  const readPanelLayout = (key: string, defaults: Record<string, boolean>) => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return defaults;
      const restored = { ...defaults };
      Object.keys(defaults).forEach(id => {
        if (typeof saved[id] === 'boolean') restored[id] = saved[id];
      });
      return restored;
    } catch {
      return defaults;
    }
  };
  const [activePanels, setActivePanels] = useState<Record<string, boolean>>(
    () => readPanelLayout('vue3d_panel_visibility', defaultActivePanels)
  );

  const [panelFloating, setPanelFloating] = useState<Record<string, boolean>>(
    () => readPanelLayout('vue3d_panel_floating', defaultPanelFloating)
  );

  useEffect(() => {
    try {
      localStorage.setItem('vue3d_panel_visibility', JSON.stringify(activePanels));
    } catch (error) {
      console.warn('Could not persist panel visibility preferences.', error);
    }
  }, [activePanels]);

  useEffect(() => {
    try {
      localStorage.setItem('vue3d_panel_floating', JSON.stringify(panelFloating));
    } catch (error) {
      console.warn('Could not persist floating panel preferences.', error);
    }
  }, [panelFloating]);

  // 3D Viewport UnrealBloomPass Post-Processing Settings
  const [bloomSettings, setBloomSettings] = useState<BloomSettings>({
    enabled: true,
    strength: 1.4,
    radius: 0.45,
    threshold: 0.15,
  });

  const [textureVersion, setTextureVersion] = useState(0);
  // Coalesce rapid paint notifications so a stroke/eraser does not composite
  // the entire 1024² layer stack synchronously for every pointer event.
  const compositeSyncFrameRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (compositeSyncFrameRef.current !== null) {
      cancelAnimationFrame(compositeSyncFrameRef.current);
      compositeSyncFrameRef.current = null;
    }
  }, []);

  const [subdivisionSettings, setSubdivisionSettings] = useState<SubdivisionPreviewOptions>({
    enabled: false,
    algorithm: 'catmull-clark',
    levels: 1,
    sharpAngle: 45,
    crease: 0.65,
    boundary: true,
    displacement: 0,
  });
  const subdivisionHeightMap = useMemo(
    () => subdivisionSettings.enabled && subdivisionSettings.displacement > 0
      ? buildCombinedHeightMap(layers)
      : null,
    [layers, subdivisionSettings.enabled, subdivisionSettings.displacement]
  );
  const subdivisionPreviewGeometry = useMemo(() => {
    if (!activeGeometry || !subdivisionSettings.enabled || subdivisionSettings.levels === 0) return null;
    try {
      return createSubdivisionPreviewGeometry(activeGeometry, subdivisionSettings, subdivisionHeightMap);
    } catch (error) {
      console.warn('Subdivision preview could not be generated:', error);
      return null;
    }
  }, [activeGeometry, subdivisionSettings, subdivisionHeightMap]);
  useEffect(() => () => {
    if (subdivisionPreviewGeometry && subdivisionPreviewGeometry !== activeGeometry) {
      subdivisionPreviewGeometry.dispose();
    }
  }, [subdivisionPreviewGeometry, activeGeometry]);

  // Synchronously composites all visible layers into canonical compositeCanvas
  const syncCompositeCanvas = useCallback((sourceLayers: Layer[] = layers) => {
    const ctx = compositeCanvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 1024, 1024);

    sourceLayers.forEach(layer => {
      if (!layer.visible || layer.isGroup || layer.isBaseLayer) return;
      if (layer.groupId) {
        const parent = sourceLayers.find(l => l.id === layer.groupId);
        if (parent && !parent.visible) return;
      }
      const pbr = layer.pbrSettings || ({} as any);
      const colorOn = pbr.colorOn ?? !['height', 'normal', 'emission', 'roughness'].includes(layer.channel);
      const colorInfluence = Math.max(0, Math.min(1, pbr.colorInfluence ?? 1));
      if (!colorOn || colorInfluence <= 0) return;
      ctx.save();
      ctx.globalAlpha = (layer.opacity / 100) * colorInfluence;
      let gco: GlobalCompositeOperation = 'source-over';
      switch (layer.blendMode) {
        case 'multiply': gco = 'multiply'; break;
        case 'screen': gco = 'screen'; break;
        case 'overlay': gco = 'overlay'; break;
        case 'darken': gco = 'darken'; break;
        case 'lighten': gco = 'lighten'; break;
        case 'hard_light': gco = 'hard-light'; break;
        case 'soft_light': gco = 'soft-light'; break;
        case 'difference': gco = 'difference'; break;
        default: gco = 'source-over'; break;
      }
      ctx.globalCompositeOperation = gco;
      ctx.drawImage(layer.canvas, 0, 0, 1024, 1024);
      ctx.restore();
    });
  }, [layers, compositeCanvas]);

  const notifyTextureUpdated = useCallback(() => {
    // Pointer events can arrive faster than the display refresh. Keep the
    // active layer mutation immediate, but perform the expensive full-layer
    // composite once on the next frame rather than once per dab.
    if (compositeSyncFrameRef.current !== null) return;
    compositeSyncFrameRef.current = requestAnimationFrame(() => {
      compositeSyncFrameRef.current = null;
      syncCompositeCanvas();
      setTextureVersion(v => v + 1);
    });
  }, [syncCompositeCanvas]);

  const notifyUVGeometryUpdated = useCallback(() => { setUvGeometryVersion(v => v + 1); notifyTextureUpdated(); }, [notifyTextureUpdated]);

  const handleRebakeTexture = useCallback((fromChannel: string, toChannel: string, resolution: number) => {
    if (!activeGeometry || !Number.isFinite(resolution) || resolution < 1) return;
    const activeLayer = layers.find(layer => layer.id === activeLayerId) || layers.find(layer => !layer.isGroup);
    if (!activeLayer || activeLayer.isGroup || activeLayer.locked) return;

    const bakedCanvas = UVChannelManager.rebakeTexture(activeGeometry, activeLayer.canvas, fromChannel, toChannel, resolution);
    // Rebuild every layer at the requested texture resolution.
    const nextLayers = layers.map(layer => {
      const canvas = document.createElement('canvas');
      canvas.width = resolution;
      canvas.height = resolution;
      const ctx = canvas.getContext('2d');
      if (!ctx) return layer;
      if (layer.id === activeLayer.id) {
        ctx.drawImage(bakedCanvas, 0, 0, resolution, resolution);
        return { ...layer, canvas, ctx, uvChannel: toChannel };
      }
      // Keep every other layer aligned with the rebaked active texture resolution.
      ctx.drawImage(layer.canvas, 0, 0, resolution, resolution);
      return { ...layer, canvas, ctx };
    });

    UVChannelManager.setActiveChannel(activeGeometry, toChannel);
    setActiveUVChannel(toChannel);
    setLayers(nextLayers);
    undoBuffer.pushState('Re-Bake Texture [' + fromChannel + ' -> ' + toChannel + ']', nextLayers);
    setUvGeometryVersion(v => v + 1);
    syncCompositeCanvas(nextLayers);
    setTextureVersion(v => v + 1);
  }, [activeGeometry, layers, activeLayerId, undoBuffer, syncCompositeCanvas]);
  const handleSeamlessUV = useCallback((radius: number) => {
    const target = layers.find(layer => layer.id === activeLayerId);
    if (!target || target.isGroup || target.locked) return;
    undoBuffer.pushState('Apply Seamless UV Gutter', layers);
    SmartUVUnwrapEngine.dilateTextureSeams(target.canvas, Math.max(0, Math.min(16, radius)));
    notifyTextureUpdated();
  }, [layers, activeLayerId, undoBuffer, notifyTextureUpdated]);

  const handleSymmetrize = useCallback((allLayers = false) => {
    if (allLayers) {
      layers.forEach(l => {
        if (l.visible && !l.locked) {
          SymmetryEngine.symmetrizeLayer(l, symmetryConfig);
        }
      });
      undoBuffer.pushState(`Symmetrize All Layers (${symmetryConfig.axis}: ${symmetryConfig.direction})`, layers);
    } else {
      const activeLayer = layers.find(l => l.id === activeLayerId);
      if (activeLayer && !activeLayer.locked) {
        SymmetryEngine.symmetrizeLayer(activeLayer, symmetryConfig);
        undoBuffer.pushState(`Symmetrize ${activeLayer.name} (${symmetryConfig.axis}: ${symmetryConfig.direction})`, layers);
      }
    }
    notifyTextureUpdated();
  }, [layers, activeLayerId, symmetryConfig, undoBuffer, notifyTextureUpdated]);

  const handleOpenHelpPDF = useCallback(() => {
    window.open('/help.pdf', '_blank');
  }, []);

  const handleOpenTutorialPDF = useCallback(() => {
    window.open('/tutorial.pdf', '_blank');
  }, []);

  const handleDownloadHelpDocx = useCallback(() => {
    const a = document.createElement('a');
    a.href = '/help.docx';
    a.download = 'VUE_3D_Canvas_Help_Documentation.docx';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }, []);

  // Initial Composite Sync
  useEffect(() => {
    syncCompositeCanvas();
  }, [syncCompositeCanvas]);

  // Record initial state in undo buffer
  useEffect(() => {
    undoBuffer.pushState('Initial Setup', layers);
  }, []);

  // Sync brush color with primaryColor
  useEffect(() => {
    setActiveBrush(b => ({ ...b, color: primaryColor }));
  }, [primaryColor]);

  // Global Keyboard Shortcuts (Numpad, Undo, Tools, Carousel)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user is inside an input field
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        return;
      }

      // Undo / Redo (Strictly 1 state per press, preventing key-repeat cascades)
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z' || e.key === 'Z') {
          e.preventDefault();
          if (e.repeat) return;
          if (e.shiftKey) handleRedo();
          else handleUndo();
          return;
        }
        if (e.key === 'y' || e.key === 'Y') {
          e.preventDefault();
          if (e.repeat) return;
          handleRedo();
          return;
        }
        if (e.key === 's' || e.key === 'S') {
          e.preventDefault();
          handleSaveXBlend();
          return;
        }
      }

      // F8: Projection Screenshot
      if (e.key === 'F8') {
        e.preventDefault();
        triggerProjectionScreenshot();
        return;
      }

      // Tab: Toggle Autodesk Sketchbook / Maya Lagoon Mode
      if (e.key === 'Tab') {
        e.preventDefault();
        setIsLagoonActive(lagoon => !lagoon);
        return;
      }

      // V: Circular Carousel
      if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        setIsCarouselOpen(open => !open);
        return;
      }

      // Numpad Controls
      if (e.key === '1') handleNumpadKey('1', e.ctrlKey);
      else if (e.key === '3') handleNumpadKey('3', e.ctrlKey);
      else if (e.key === '7') handleNumpadKey('7', e.ctrlKey);
      else if (e.key === '5') handleNumpadKey('5', false);
      else if (e.key === '0') handleNumpadKey('0', false);
      else if (e.key === '.') handleNumpadKey('.', false);

      // Single-Key Tools
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.key === 'b' || e.key === 'B') setActiveTool('brush');
        else if (e.key === 'e' || e.key === 'E') setActiveTool('eraser');
        else if (e.key === 'r' || e.key === 'R') setActiveTool('blur');
        else if (e.key === 's' || e.key === 'S') setActiveTool('clone');
        else if (e.key === 'u' || e.key === 'U') setActiveTool('smudge');
        else if (e.key === 'p' || e.key === 'P') setActiveTool('pen');
        else if (e.key === 'm' || e.key === 'M') setActiveTool('marquee_rect');
        else if (e.key === 'l' || e.key === 'L') setActiveTool('lasso');
        else if (e.key === 'g' || e.key === 'G') setActiveTool('bucket');
        else if (e.key === 'i' || e.key === 'I') setActiveTool('eyedropper');
        else if (e.key === 'h' || e.key === 'H') setActiveTool('hand');
        else if (e.key === 'n' || e.key === 'N') {
          const target = e.target as HTMLElement | null;
          const pointerInsideUV2D = document.body.dataset.uv2dPointerInside === 'true';
          const focusInsideUV2D = !!target?.closest('[data-vue3d-viewport2d="true"]');
          if (!pointerInsideUV2D && !focusInsideUV2D) setTabletDrawerOpen(open => !open);
        }
        else if (e.key === 'x' || e.key === 'X') swapColors();
        else if (e.key === 'd' || e.key === 'D') resetColors();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [layers, undoBuffer]);

  // Color actions
  const swapColors = () => {
    setPrimaryColor(secondaryColor);
    setSecondaryColor(primaryColor);
  };

  const resetColors = () => {
    setPrimaryColor('#ffffff');
    setSecondaryColor('#000000');
  };

  // Undo / Redo Handlers
  const handleUndo = () => {
    if (undoBuffer.undo(layers)) {
      setLayers([...layers]);
      const activeStillExists = layers.some(layer => layer.id === activeLayerId);
      if (!activeStillExists && layers.length) setActiveLayerId(layers[layers.length - 1].id);
      setMaskEditLayerId(current => current && layers.some(layer => layer.id === current && layer.layerRole === 'mask') ? current : null);
      setMaskDiagnosticLayerId(current => current && layers.some(layer => layer.id === current && layer.layerRole === 'mask') ? current : null);
      notifyTextureUpdated();
    }
  };

  const handleRedo = () => {
    if (undoBuffer.redo(layers)) {
      setLayers([...layers]);
      const activeStillExists = layers.some(layer => layer.id === activeLayerId);
      if (!activeStillExists && layers.length) setActiveLayerId(layers[layers.length - 1].id);
      setMaskEditLayerId(current => current && layers.some(layer => layer.id === current && layer.layerRole === 'mask') ? current : null);
      setMaskDiagnosticLayerId(current => current && layers.some(layer => layer.id === current && layer.layerRole === 'mask') ? current : null);
      notifyTextureUpdated();
    }
  };

  // Layer Management
  const handleAddLayer = () => {
    const memory = WasmMemoryEngine.getInstance();
    const cvs = document.createElement('canvas');
    cvs.width = 1024;
    cvs.height = 1024;
    const ctx = cvs.getContext('2d')!;
    memory.registerBuffer(1024 * 1024 * 4);

    const newLayer: Layer = {
      id: `layer_${Date.now()}`,
      name: `Layer ${layers.length + 1}`,
      visible: true,
      opacity: 100,
      blendMode: 'normal',
      locked: false,
      canvas: cvs,
      ctx,
      channel: 'color',
    };

    const updated = [...layers, newLayer];
    setLayers(updated);
    setActiveLayerId(newLayer.id);
    undoBuffer.pushState('Add Layer', updated);
    notifyTextureUpdated();
  };

  const handleAddMatcapLayer = () => {
    const memory = WasmMemoryEngine.getInstance();
    const cvs = document.createElement('canvas');
    cvs.width = 1024;
    cvs.height = 1024;
    const ctx = cvs.getContext('2d')!;
    memory.registerBuffer(1024 * 1024 * 4);
    const id = `matcap_${Date.now()}`;
    const newLayer: Layer = {
      id,
      name: 'Matcap Layer',
      visible: true,
      opacity: 100,
      blendMode: 'normal',
      locked: false,
      canvas: cvs,
      ctx,
      channel: 'color',
      layerRole: 'matcap',
      pbrSettings: {
        roughness: 0.5, metallic: 0, bumpHeight: 1, normalStrength: 1,
        emissionStrength: 1, emissionColor: '#ffffff', opacity: 1,
        enableColor: true, enableBump: false, reflectionSource: 'matcap',
        reflectionIntensity: 0.8, matcapPreset: 'chrome',
        colorOn: false, colorInfluence: 0, reflectionOn: true,
        reflectionInfluence: 1, emissionOn: false, emissionInfluence: 0,
        bumpOn: false, bumpInfluence: 0, normalLock: false,
      },
    };
    const updated = [...layers, newLayer];
    setLayers(updated);
    setActiveLayerId(id);
    undoBuffer.pushState('Add Matcap Layer', updated);
    notifyTextureUpdated();
  };

  const handleAddMaskLayer = (targetLayerId: string = activeLayerId) => {
    const target = layers.find(layer => layer.id === targetLayerId && !layer.isGroup && layer.layerRole !== 'mask' && !layer.isBaseLayer);
    if (!target) return;
    const memory = WasmMemoryEngine.getInstance();
    const cvs = document.createElement('canvas');
    cvs.width = target.canvas.width || 1024;
    cvs.height = target.canvas.height || 1024;
    const ctx = cvs.getContext('2d')!;
    // New masks start transparent: untouched pixels are neutral pass-through.
    // White reveals, black conceals and grey partially influences only where painted.
    memory.registerBuffer(cvs.width * cvs.height * 4);
    const id = `mask_${Date.now()}`;
    const newLayer: Layer = {
      id, name: `${target.name} Mask`, visible: true, opacity: 100,
      blendMode: 'normal', locked: false, canvas: cvs, ctx, channel: 'color',
      layerRole: 'mask', maskTargetLayerId: target.id,
      pbrSettings: {
        roughness: 0.5, metallic: 0, bumpHeight: 1, normalStrength: 1,
        emissionStrength: 1, emissionColor: '#ffffff', opacity: 1,
        enableColor: false, enableBump: false, reflectionSource: 'hdri',
        reflectionIntensity: 0, colorOn: false, colorInfluence: 0,
        reflectionOn: false, reflectionInfluence: 0, emissionOn: false,
        emissionInfluence: 0, bumpOn: false, bumpInfluence: 0, normalLock: false,
      },
    };
    const targetIndex = layers.findIndex(layer => layer.id === target.id);
    const updated = [...layers];
    updated.splice(targetIndex + 1, 0, newLayer);
    setLayers(updated);
    setActiveLayerId(id);
    setMaskEditLayerId(id);
    setMaskDiagnosticLayerId(null);
    undoBuffer.pushState('Add Layer Mask', updated);
    notifyTextureUpdated();
  };

  const handleAddTearLayer = () => {
    const target = layers.find(layer => layer.id === activeLayerId && !layer.isGroup && layer.layerRole !== 'mask' && layer.layerRole !== 'tear' && !layer.isBaseLayer);
    if (!target) return;
    const memory = WasmMemoryEngine.getInstance();
    const cvs = document.createElement('canvas');
    cvs.width = target.canvas.width || 1024;
    cvs.height = target.canvas.height || 1024;
    const ctx = cvs.getContext('2d')!;
    // White is the intact surface. Paint black to open a hole to the layer below;
    // paint green to extend the mask through the configured underlying stack depth.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cvs.width, cvs.height);
    memory.registerBuffer(cvs.width * cvs.height * 4);
    const id = `tear_${Date.now()}`;
    const newLayer: Layer = {
      id, name: `${target.name} Tear`, visible: true, opacity: 100,
      blendMode: 'normal', locked: false, canvas: cvs, ctx, channel: 'color',
      layerRole: 'tear', maskTargetLayerId: target.id, tearStackDepth: 2,
      pbrSettings: {
        roughness: 0.5, metallic: 0, bumpHeight: 1, normalStrength: 1,
        emissionStrength: 1, emissionColor: '#ffffff', opacity: 1,
        enableColor: false, enableBump: false, reflectionSource: 'hdri',
        reflectionIntensity: 0, colorOn: false, colorInfluence: 0,
        reflectionOn: false, reflectionInfluence: 0, emissionOn: false,
        emissionInfluence: 0, bumpOn: false, bumpInfluence: 0, normalLock: false,
      },
    };
    const updated = [...layers, newLayer];
    setLayers(updated);
    setActiveLayerId(id);
    undoBuffer.pushState('Add Tear Layer', updated);
    notifyTextureUpdated();
  };

  const handleUpdateTearStackDepth = (layerId: string, depth: number) => {
    const updated = layers.map(layer => layer.id === layerId && layer.layerRole === 'tear'
      ? { ...layer, tearStackDepth: Math.max(1, Math.min(8, Math.round(depth))) }
      : layer);
    setLayers(updated);
    notifyTextureUpdated();
  };

  const handleDeleteLayer = (id: string) => {
    if (layers.length <= 1 || layers.some(layer => layer.id === id && layer.isBaseLayer)) return;
    const updated = layers.filter(l => l.id !== id && l.maskTargetLayerId !== id);
    setLayers(updated);
    if (activeLayerId === id) {
      setActiveLayerId(updated[updated.length - 1].id);
    }
    undoBuffer.pushState('Delete Layer', updated);
    notifyTextureUpdated();
  };

  const handleDuplicateLayer = (id: string) => {
    const src = layers.find(l => l.id === id);
    if (!src || src.isBaseLayer) return;

    const memory = WasmMemoryEngine.getInstance();
    const cvs = document.createElement('canvas');
    cvs.width = 1024;
    cvs.height = 1024;
    const ctx = cvs.getContext('2d')!;
    ctx.drawImage(src.canvas, 0, 0);
    memory.registerBuffer(1024 * 1024 * 4);

    const dup: Layer = {
      id: `layer_${Date.now()}`,
      name: `${src.name} Copy`,
      visible: true,
      opacity: src.opacity,
      blendMode: src.blendMode,
      locked: false,
      canvas: cvs,
      ctx,
      channel: src.channel,
    };

    const updated = [...layers, dup];
    setLayers(updated);
    setActiveLayerId(dup.id);
    undoBuffer.pushState('Duplicate Layer', updated);
    notifyTextureUpdated();
  };

  const handleToggleVisibility = (id: string) => {
    if (layers.some(layer => layer.id === id && layer.isBaseLayer)) return;
    setLayers(layers.map(l => l.id === id ? { ...l, visible: !l.visible } : l));
    notifyTextureUpdated();
  };

  const handleToggleLock = (id: string) => {
    if (layers.some(layer => layer.id === id && layer.isBaseLayer)) return;
    setLayers(layers.map(l => l.id === id ? { ...l, locked: !l.locked } : l));
  };

  const handleUpdateOpacity = (id: string, opacity: number) => {
    if (layers.some(layer => layer.id === id && layer.isBaseLayer)) {
      updateBaseLayerSettings({ layerOpacity: opacity });
      setLayers(prev => prev.map(layer => layer.id === id ? { ...layer, opacity } : layer));
      return;
    }
    setLayers(layers.map(l => l.id === id ? { ...l, opacity } : l));
    notifyTextureUpdated();
  };

  const handleUpdateBlendMode = (id: string, blendMode: BlendMode) => {
    if (layers.some(layer => layer.id === id && layer.isBaseLayer)) return;
    setLayers(layers.map(l => l.id === id ? { ...l, blendMode } : l));
    notifyTextureUpdated();
  };

  const handleMoveLayer = (id: string, dir: 'up' | 'down') => {
    const idx = layers.findIndex(l => l.id === id);
    if (idx === -1 || layers[idx].isBaseLayer) return;
    const targetIdx = dir === 'up' ? idx + 1 : idx - 1;
    if (targetIdx < 0 || targetIdx >= layers.length || layers[targetIdx].isBaseLayer) return;
    if (targetIdx < 0 || targetIdx >= layers.length) return;

    const copy = [...layers];
    const temp = copy[idx];
    copy[idx] = copy[targetIdx];
    copy[targetIdx] = temp;
    setLayers(copy);
    notifyTextureUpdated();
  };

  // 3D Camera View Snap Trigger
  const [viewSnapTrigger, setViewSnapTrigger] = useState<{ view: 'front' | 'back' | 'right' | 'left' | 'top' | 'bottom'; timestamp: number } | null>(null);

  // Numpad Key Action
  const handleNumpadKey = (key: string, ctrl: boolean) => {
    if (key === '1') {
      setViewSnapTrigger({ view: ctrl ? 'back' : 'front', timestamp: Date.now() });
    } else if (key === '3') {
      setViewSnapTrigger({ view: ctrl ? 'left' : 'right', timestamp: Date.now() });
    } else if (key === '7') {
      setViewSnapTrigger({ view: ctrl ? 'bottom' : 'top', timestamp: Date.now() });
    } else if (key === '5') {
      setIsOrtho(o => !o);
    } else if (key === '0') {
      setZoomFactor(1.0);
    }
  };

  // Screenshot Projection Workflow (Master Spec Section 6)
  const triggerProjectionScreenshot = () => {
    // 1. Lock 3D navigation
    setIsNavLocked(true);

    // 2. Capture screenshot from WebGL canvas
    const canvas3D = document.querySelector('canvas.cursor-crosshair') as HTMLCanvasElement;
    if (canvas3D) {
      const dataUrl = canvas3D.toDataURL('image/png');
      setProjectionScreenshotUrl(dataUrl);
      setIsProjectionModalOpen(true);
    }
  };

  const handleApplyReprojection = (editedCanvas: HTMLCanvasElement) => {
    const targetLayer = layers.find(l => l.id === activeLayerId);
    if (targetLayer) {
      // Reproject edited canvas pixels back onto 3D UV texture
      targetLayer.ctx.save();
      targetLayer.ctx.globalAlpha = 0.95;
      targetLayer.ctx.drawImage(editedCanvas, 0, 0, targetLayer.canvas.width, targetLayer.canvas.height);
      targetLayer.ctx.restore();

      undoBuffer.pushState('Apply Projection Reprojection', layers);
      notifyTextureUpdated();
    }

    // Unlock 3D navigation
    setIsNavLocked(false);
    setIsProjectionModalOpen(false);
  };

  const handleCancelProjection = () => {
    setIsNavLocked(false);
    setIsProjectionModalOpen(false);
  };

  // Triplanar Box Mapping Fill Execution
  const handleConfirmTriplanar = async (config: TriplanarConfig) => {
    const targetLayer = layers.find(l => l.id === activeLayerId);
    if (targetLayer) {
      await FillSuite.applyTriplanarBoxFill(
        targetLayer.ctx,
        config,
        activeBrush.opacity,
        null,
        activeGeometry,
        activeGeometry.userData?.uvChannels?.[activeUVChannel] as Float32Array | undefined,
      );
      undoBuffer.pushState('Triplanar Box Mapping Fill', layers);
      notifyTextureUpdated();
    }
  };

  // Gaussian Blur Execution
  const handleApplyGaussianBlur = (opts: GaussianBlurOptions) => {
    undoBuffer.pushState(`Gaussian Blur (${opts.radius}px)`, layers);
    notifyTextureUpdated();
  };

  // Stochastic Layer Scattering Execution
  const handleApplyStochasticScatter = (cfg: StochasticScatterConfig) => {
    undoBuffer.pushState(`Scatter ${cfg.stampType}`, layers);
    notifyTextureUpdated();
  };

  // Jenny Stitch Studio Execution
  const handleApplyStitchStudio = (cfg: StitchConfig) => {
    undoBuffer.pushState(`Stitch Studio (${cfg.stitchStyle})`, layers);
    notifyTextureUpdated();
  };

  // Layer Conversion Handlers
  const handleApplyTextureFilter = async (config: TextureFilterConfig) => {
    const target = layers.find(layer => layer.id === activeLayerId);
    if (!target || target.locked || target.isGroup) return;
    if (
      !config.uvCoverageMask ||
      config.uvCoverageMaskWidth !== target.canvas.width ||
      config.uvCoverageMaskHeight !== target.canvas.height ||
      config.uvCoverageMask.length < target.canvas.width * target.canvas.height
    ) {
      console.error('Texture filter was not applied: active UV coverage is missing or has the wrong dimensions.');
      return;
    }
    const maskRequested = config.useMeshPartMask !== false && !!config.targetMeshPart && config.targetMeshPart !== 'all';
    if (maskRequested && (
      !config.meshPartMask ||
      config.meshPartMaskWidth !== target.canvas.width ||
      config.meshPartMaskHeight !== target.canvas.height ||
      config.meshPartMask.length < target.canvas.width * target.canvas.height
    )) {
      console.error('Texture filter was not applied: the selected mesh-part UV mask is missing or has the wrong dimensions.');
      return;
    }
    try {
      undoBuffer.pushState('Apply ' + config.kind + ' Image Filter', layers);
      await applyTextureFilterToCanvas(target.canvas, config);
      setLayers(previous => previous.map(layer => layer.id === target.id ? target : layer));
      notifyTextureUpdated();
      setIsTextureFilterOpen(false);
    } catch (error) {
      console.error('Texture filter failed:', error);
    }
  };

  const handleConvertToBump = (layerId: string) => {
    const target = layers.find(l => l.id === layerId);
    if (target && !target.isGroup && !target.locked) { setBumpLevelsMode('bump'); setBumpLevelsTargetId(layerId); }
  };

  const handleApplyBumpLevels = (levels: BumpLevels) => {
    const target = layers.find(layer => layer.id === bumpLevelsTargetId);
    if (!target || target.isGroup || target.locked) return;
    undoBuffer.pushState(bumpLevelsMode === 'displacement' ? 'Convert Layer to Displacement (Levels)' : 'Convert Layer to Grayscale Bump (Levels)', layers);
    applyBumpLevelsToLayer(target, levels);
    if (bumpLevelsMode === 'displacement') LayerConversions.convertToDisplacementMap(target);
    else LayerConversions.convertToBumpMap(target);
    setLayers(previous => previous.map(layer => layer.id === target.id ? target : layer));
    notifyTextureUpdated();
    setBumpLevelsTargetId(null);
  };

  const handleConvertToNormal = (layerId: string) => {
    const target = layers.find(l => l.id === layerId);
    if (target) {
      LayerConversions.convertToNormalMap(target);
      setLayers(previous => previous.map(layer => {
        if (layer.id === target.id) return target;
        if (!layer.pbrSettings?.normalLock) return layer;
        return { ...layer, pbrSettings: { ...layer.pbrSettings, normalLock: false } };
      }));
      undoBuffer.pushState('Convert Layer to Normal Map', layers);
      notifyTextureUpdated();
    }
  };

  const handleConvertToClipMask = (layerId: string) => {
    const target = layers.find(l => l.id === layerId);
    if (target) {
      LayerConversions.convertToAlphaClipMask(target);
      undoBuffer.pushState('Convert Layer to Alpha Clip Mask', layers);
      notifyTextureUpdated();
    }
  };

  const handleAddGroup = () => {
    const groupId = `group_${Date.now()}`;
    const groupCount = layers.filter(l => l.isGroup).length + 1;
    const newGroup: Layer = {
      id: groupId,
      name: `Group ${groupCount}`,
      visible: true,
      opacity: 100,
      blendMode: 'normal',
      locked: false,
      canvas: document.createElement('canvas'),
      ctx: document.createElement('canvas').getContext('2d')!,
      channel: 'color',
      isGroup: true,
      collapsed: false,
    };
    newGroup.canvas.width = 1024;
    newGroup.canvas.height = 1024;
    const updated = [...layers, newGroup];
    setLayers(updated);
    setActiveLayerId(groupId);
    undoBuffer.pushState('Create Layer Group', updated);
  };

  const handleToggleGroupCollapse = (groupId: string) => {
    setLayers(prev => prev.map(l => l.id === groupId ? { ...l, collapsed: !l.collapsed } : l));
  };

  const handleGroupSelectedLayers = (layerIds: string[]) => {
    const ids = layerIds.filter(id => {
      const layer = layers.find(l => l.id === id);
      return layer && !layer.isGroup && !layer.isBaseLayer;
    });
    if (ids.length < 1) return;
    const groupId = `group_${Date.now()}`;
    const groupCount = layers.filter(l => l.isGroup).length + 1;
    const newGroup: Layer = {
      id: groupId,
      name: `Group ${groupCount}`,
      visible: true,
      opacity: 100,
      blendMode: 'normal',
      locked: false,
      canvas: document.createElement('canvas'),
      ctx: document.createElement('canvas').getContext('2d')!,
      channel: 'color',
      isGroup: true,
      collapsed: false,
    };
    newGroup.canvas.width = 1024;
    newGroup.canvas.height = 1024;
    const updated = layers.map(l => ids.includes(l.id) ? { ...l, groupId } : l);
    updated.push(newGroup);
    setLayers(updated);
    setActiveLayerId(groupId);
    undoBuffer.pushState('Group Selected Layers', updated);
  };

  const handleMoveSelectedLayersToGroup = (layerIds: string[], groupId: string) => {
    const group = layers.find(layer => layer.id === groupId && layer.isGroup);
    if (!group) return;
    const ids = new Set(layerIds.filter(id => {
      const layer = layers.find(item => item.id === id);
      return !!layer && !layer.isGroup && !layer.locked && !layer.isBaseLayer;
    }));
    if (!ids.size) return;
    const updated = layers.map(layer => ids.has(layer.id) ? { ...layer, groupId } : layer);
    setLayers(updated);
    undoBuffer.pushState('Move Selected Layers to Group', updated);
  };

  const handleMergeSelectedLayers = (layerIds: string[]) => {
    const selected = layers.filter(layer => layerIds.includes(layer.id) && !layer.isGroup && !layer.locked && layer.visible);
    if (selected.length < 2) return;

    // Bump/displacement layers are height contributors, not ordinary color layers.
    // Merge their evaluated height into a dedicated height layer and open Levels.
    const canMergeHeight = selected.every(layer => {
      const isHeightLayer = layer.channel === 'height';
      const bumpOn = layer.pbrSettings?.bumpOn ?? isHeightLayer;
      const colorOn = layer.pbrSettings?.colorOn ?? !isHeightLayer;
      return bumpOn && !colorOn;
    });
    if (canMergeHeight) {
      const uvChannel = selected[0].uvChannel || 'uv_original';
      if (selected.some(layer => (layer.uvChannel || 'uv_original') !== uvChannel)) {
        window.alert('Merge bump/displacement layers using the same UV channel only.');
        return;
      }

      const width = Math.max(1, selected[0].canvas.width);
      const height = Math.max(1, selected[0].canvas.height);
      const values = new Float32Array(width * height);
      for (const layer of selected) {
        const pbr = layer.pbrSettings;
        const bumpOn = pbr?.bumpOn ?? layer.channel === 'height';
        const influence = Math.max(0, Math.min(1,
          (pbr?.bumpInfluence ?? (bumpOn ? 1 : 0)) * (layer.opacity ?? 100) / 100
        ));
        if (!bumpOn || influence <= 0) continue;

        const sourceCanvas = document.createElement('canvas');
        sourceCanvas.width = width;
        sourceCanvas.height = height;
        const sourceContext = sourceCanvas.getContext('2d');
        if (!sourceContext) continue;
        sourceContext.drawImage(layer.canvas, 0, 0, width, height);
        const pixels = sourceContext.getImageData(0, 0, width, height).data;
        const ramp = (pbr?.bumpRamp?.length ? pbr.bumpRamp : [{ position: 0, height: 0 }, { position: 1, height: 1 }])
          .slice().sort((a, b) => a.position - b.position);
        const rampValue = (value: number) => {
          if (value <= ramp[0].position) return ramp[0].height;
          if (value >= ramp[ramp.length - 1].position) return ramp[ramp.length - 1].height;
          for (let i = 0; i < ramp.length - 1; i++) {
            const left = ramp[i], right = ramp[i + 1];
            if (value >= left.position && value <= right.position) {
              const t = (value - left.position) / Math.max(0.000001, right.position - left.position);
              return left.height + (right.height - left.height) * t;
            }
          }
          return value;
        };

        for (let pixel = 0; pixel < values.length; pixel++) {
          const offset = pixel * 4;
          const alpha = pixels[offset + 3] / 255;
          if (alpha <= 0) continue;
          const luminance = (0.299 * pixels[offset] + 0.587 * pixels[offset + 1] + 0.114 * pixels[offset + 2]) / 255;
          const adjusted = applyHeightLevels(luminance, pbr?.heightLevels);
          values[pixel] = Math.min(1, values[pixel] + rampValue(adjusted) * influence * alpha);
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const image = ctx.createImageData(width, height);
      for (let pixel = 0; pixel < values.length; pixel++) {
        const value = Math.round(Math.max(0, Math.min(1, values[pixel])) * 255);
        const offset = pixel * 4;
        image.data[offset] = image.data[offset + 1] = image.data[offset + 2] = value;
        image.data[offset + 3] = 255;
      }
      ctx.putImageData(image, 0, 0);

      const selectedIds = new Set(selected.map(layer => layer.id));
      const firstIndex = layers.findIndex(layer => selectedIds.has(layer.id));
      const sameGroup = selected.every(layer => layer.groupId === selected[0].groupId);
      const mergedHeight: Layer = {
        id: 'layer_merged_height_' + Date.now(),
        name: 'Merged Height (' + selected.length + ' Layers)',
        visible: true,
        opacity: 100,
        blendMode: 'normal',
        locked: false,
        canvas,
        ctx,
        channel: 'height',
        uvChannel,
        ...(sameGroup && selected[0].groupId ? { groupId: selected[0].groupId } : {}),
        pbrSettings: {
          roughness: 0.5, metallic: 0, bumpHeight: 1, normalStrength: 1,
          emissionStrength: 0, emissionColor: '#ffffff', opacity: 1,
          enableColor: false, enableBump: true, reflectionSource: 'hdri', reflectionIntensity: 0.8,
          colorOn: false, colorInfluence: 0, reflectionOn: false, reflectionInfluence: 0,
          emissionOn: false, emissionInfluence: 0, bumpOn: true, bumpInfluence: 1,
          bumpRamp: [{ position: 0, height: 0 }, { position: 1, height: 1 }],
          heightLevels: DEFAULT_HEIGHT_LEVELS, normalLock: false,
        },
      };
      const remaining = layers.filter(layer => !selectedIds.has(layer.id));
      remaining.splice(Math.max(0, firstIndex), 0, mergedHeight);
      setLayers(remaining);
      setActiveLayerId(mergedHeight.id);
      undoBuffer.pushState('Merge Bump/Displacement Layers to Height', remaining);
      notifyTextureUpdated();
      setBumpLevelsMode('bump');
      setBumpLevelsTargetId(mergedHeight.id);
      return;
    }

    const channel = selected[0].channel;
    if (selected.some(layer => layer.channel !== channel)) {
      window.alert('Merge selected visible layers with the same texture channel only.');
      return;
    }
    const pbrSignature = JSON.stringify(selected[0].pbrSettings ?? null);
    if (selected.some(layer => JSON.stringify(layer.pbrSettings ?? null) !== pbrSignature)) {
      window.alert('Merge layers with matching PBR settings only. This preserves their material response.');
      return;
    }
    const width = Math.max(1, selected[0].canvas.width);
    const height = Math.max(1, selected[0].canvas.height);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const operation: Record<string, GlobalCompositeOperation> = {
      normal: 'source-over', multiply: 'multiply', screen: 'screen', overlay: 'overlay',
      darken: 'darken', lighten: 'lighten', hard_light: 'hard-light',
      soft_light: 'soft-light', difference: 'difference',
    };
    selected.forEach(layer => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, (layer.opacity ?? 100) / 100));
      ctx.globalCompositeOperation = operation[layer.blendMode] || 'source-over';
      ctx.drawImage(layer.canvas, 0, 0, width, height);
      ctx.restore();
    });
    const selectedIds = new Set(selected.map(layer => layer.id));
    const firstIndex = layers.findIndex(layer => selectedIds.has(layer.id));
    const sameGroup = selected.every(layer => layer.groupId === selected[0].groupId);
    const merged: Layer = {
      id: 'layer_merged_' + Date.now(),
      name: 'Merged ' + selected.length + ' Layers',
      visible: true,
      opacity: 100,
      blendMode: 'normal',
      locked: false,
      canvas,
      ctx,
      channel,
      uvChannel: selected[0].uvChannel,
      ...(sameGroup && selected[0].groupId ? { groupId: selected[0].groupId } : {}),
      ...(selected[0].pbrSettings ? { pbrSettings: { ...selected[0].pbrSettings } } : {}),
    };
    const remaining = layers.filter(layer => !selectedIds.has(layer.id));
    remaining.splice(Math.max(0, firstIndex), 0, merged);
    setLayers(remaining);
    setActiveLayerId(merged.id);
    undoBuffer.pushState('Merge Selected Layers', remaining);
    notifyTextureUpdated();
  };
  const handleDeleteSelectedLayers = (layerIds: string[]) => {
    const ids = new Set(layerIds.filter(id => !layers.some(layer => layer.id === id && layer.isBaseLayer)));
    if (ids.size === 0) return;
    const updated = layers.filter(l => !ids.has(l.id));
    if (updated.length === 0) return;
    setLayers(updated);
    if (ids.has(activeLayerId)) setActiveLayerId(updated.find(l => !l.isGroup)?.id || updated[0].id);
    undoBuffer.pushState('Delete Selected Layers', updated);
    notifyTextureUpdated();
  };

  const handleRenameGroup = (groupId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setLayers(prev => prev.map(l => l.id === groupId && l.isGroup ? { ...l, name: trimmed } : l));
  };

  const handleConvertToEmissive = (layerId: string) => {
    const target = layers.find(l => l.id === layerId);
    if (!target) return;
    LayerConversions.convertToEmissive(target);
    undoBuffer.pushState('Convert Layer to Emissive', layers);
    notifyTextureUpdated();
  };

  const handleConvertToDisplacement = (layerId: string) => {
    const target = layers.find(l => l.id === layerId);
    if (!target || target.isGroup || target.isTextureFill || target.locked) return;
    setBumpLevelsMode('displacement');
    setBumpLevelsTargetId(layerId);
  };

  const handleConvertToReflection = (layerId: string) => {
    const target = layers.find(l => l.id === layerId);
    if (!target || target.isTextureFill) return;
    LayerConversions.convertToReflection(target);
    undoBuffer.pushState('Convert Layer to Reflection', layers);
    notifyTextureUpdated();
  };

  const handleSelectLayer = (id: string) => {
    const selected = layers.find(layer => layer.id === id);
    if (selected?.layerRole !== 'mask') { setMaskEditLayerId(null); setMaskDiagnosticLayerId(null); }
    const layer = layers.find(l => l.id === id);
    if (activeLayerId !== id && activeGeometry) {
      setLayers(prev => prev.map(item => item.id === activeLayerId && !item.isGroup ? { ...item, uvChannel: activeUVChannel } : item));
    }
    setActiveLayerId(id);
    if (layer && !layer.isGroup && activeGeometry) {
      const nextChannel = layer.uvChannel || 'uv_original';
      if (UVChannelManager.setActiveChannel(activeGeometry, nextChannel)) {
        setActiveUVChannel(nextChannel);
        setUvGeometryVersion(v => v + 1);
        notifyTextureUpdated();
      }
    }
  };

  const handleToggleMaskEdit = (layerId: string) => {
    const mask = layers.find(layer => layer.id === layerId && layer.layerRole === 'mask');
    if (!mask) return;
    if (maskEditLayerId === layerId) {
      setMaskEditLayerId(null);
      setMaskDiagnosticLayerId(null);
      const targetId = mask.maskTargetLayerId || layers[Math.max(0, layers.findIndex(layer => layer.id === layerId) - 1)]?.id;
      if (targetId) handleSelectLayer(targetId);
      return;
    }
    setMaskDiagnosticLayerId(null);
    setMaskEditLayerId(layerId);
    handleSelectLayer(layerId);
  };

  const handleToggleMaskDiagnostic = (layerId: string) => {
    setMaskDiagnosticLayerId(current => current === layerId ? null : layerId);
  };

  const handleUpdateMaskMode = (layerId: string, mode: 'normal' | 'mix') => {
    const updated = layers.map(layer => layer.id === layerId && layer.layerRole === 'mask' ? { ...layer, maskMode: mode } : layer);
    setLayers(updated);
    undoBuffer.pushState(mode === 'mix' ? 'Set Mask Mode to Mix' : 'Set Mask Mode to Normal', updated);
    notifyTextureUpdated();
  };

  const handleSetLayerUV = (layerId: string, channelId: string) => {
    setLayers(prev => prev.map(l => (l.id === layerId ? { ...l, uvChannel: channelId } : l)));
    if (layerId === activeLayerId && activeGeometry && UVChannelManager.setActiveChannel(activeGeometry, channelId)) {
      setActiveUVChannel(channelId);
      setUvGeometryVersion(v => v + 1);
      notifyTextureUpdated();
    }
  };

  // Bake procedural node tree to active layer
  const handleBakeNodeTree = (bakeCanvas: HTMLCanvasElement) => {
    const targetLayer = layers.find(l => l.id === activeLayerId);
    if (targetLayer) {
      targetLayer.ctx.clearRect(0, 0, targetLayer.canvas.width, targetLayer.canvas.height);
      targetLayer.ctx.drawImage(bakeCanvas, 0, 0, targetLayer.canvas.width, targetLayer.canvas.height);
      undoBuffer.pushState('Bake Node Tree to Layer', layers);
      notifyTextureUpdated();
    }
  };

  // Invert Layer Color
  const handleInvertLayerColor = (layerId: string) => {
    const target = layers.find(l => l.id === layerId);
    if (target) {
      LayerConversions.invertLayerColor(target);
      undoBuffer.pushState('Invert Layer Color', layers);
      notifyTextureUpdated();
    }
  };

  // Layer PBR Settings Save
  const handleSaveLayerPBR = (layerId: string, pbr: LayerPBRSettings) => {
    setLayers(prev => prev.map(l => {
      if (l.id === layerId) {
        return {
          ...l,
          pbrSettings: { ...pbr, heightLevels: pbr.heightLevels ?? l.pbrSettings?.heightLevels },
          opacity: Math.round(pbr.opacity * 100),
        };
      }
      return l;
    }));
    undoBuffer.pushState('Update Layer Material & PBR', layers);
    notifyTextureUpdated();
  };

  const handleApplyMaskImage = (layerId: string, dataUrl: string) => {
    const target = layers.find(layer => layer.id === layerId && (layer.layerRole === 'mask' || layer.layerRole === 'tear'));
    if (!target) return;
    const image = new Image();
    image.onload = () => {
      target.ctx.clearRect(0, 0, target.canvas.width, target.canvas.height);
      target.ctx.drawImage(image, 0, 0, target.canvas.width, target.canvas.height);
      setLayers([...layers]);
      undoBuffer.pushState(target.layerRole === 'tear' ? 'Apply Tear Image' : 'Apply Mask Image', layers);
      notifyTextureUpdated();
    };
    image.onerror = () => console.warn('Could not decode the selected mask gallery image.');
    image.src = dataUrl;
  };

  // Edge Wear & Cavity Ambient Occlusion Filter
  const handleApplyEdgeWear = (config: EdgeWearConfig) => {
    const target = layers.find(l => l.id === activeLayerId);
    if (target) {
      EdgeWearEngine.applyEdgeWear(target, config);
      undoBuffer.pushState('Edge Wear & Cavity AO Filter', layers);
      notifyTextureUpdated();
    }
  };

  // Pattern Stamp Decal at Center
  const handleStampDecalAtCenter = () => {
    const target = layers.find(l => l.id === activeLayerId);
    if (target) {
      PatternStampEngine.stampOnCanvas(target.ctx, 0.5, 0.5, patternStampConfig);
      undoBuffer.pushState('Stamp Decal on Surface', layers);
      notifyTextureUpdated();
    }
  };

  // Save / Load .xblend Project
  const handleSaveXBlend = async () => {
    const modelAsset: MeshModelAsset = {
      id: modelKey,
      name: modelKey.toUpperCase(),
      source: customOBJText ? 'file' : 'primitive',
      linked: !embed3DAssets,
      filePath: `/models/${modelKey}.obj`,
      fileSizeEstimate: embed3DAssets ? '2.45 MB' : '14.2 KB',
      vertexCount: 1240,
      triangleCount: 2480,
      embeddedGeometryData: embed3DAssets ? (customOBJText || 'embedded_geometry') : undefined,
    };

    const xblendJson = await XBlendManager.exportProject(
      projectName,
      embed3DAssets,
      modelAsset,
      layers,
      undoBuffer,
      materialProps
    );

    XBlendManager.downloadFile(xblendJson, `${projectName}.xblend`, 'application/json');
  };

  const handleLoadXBlend = (jsonString: string) => {
    try {
      const project = XBlendManager.parseProject(jsonString);
      setProjectName(project.projectName);
      setEmbed3DAssets(project.embed3DAssets);

      // Reconstruct layers
      const loadedLayers: Layer[] = project.layers.map(l => {
        const cvs = document.createElement('canvas');
        cvs.width = 1024;
        cvs.height = 1024;
        const ctx = cvs.getContext('2d')!;
        const img = new Image();
        img.onload = () => {
          if (img.naturalWidth > 0 && img.naturalHeight > 0) {
            if (cvs.width !== img.naturalWidth) cvs.width = img.naturalWidth;
            if (cvs.height !== img.naturalHeight) cvs.height = img.naturalHeight;
          }
          ctx.drawImage(img, 0, 0, cvs.width, cvs.height);
          syncCompositeCanvas(loadedLayers);
          setTextureVersion(v => v + 1);
        };
        img.src = l.dataUrl;

        return {
          id: l.id,
          name: l.name,
          visible: l.visible,
          opacity: l.opacity,
          blendMode: l.blendMode,
          locked: l.locked,
          canvas: cvs,
          ctx,
          channel: l.channel as any,
          layerRole: l.layerRole,
          maskTargetLayerId: l.maskTargetLayerId,
          maskMode: l.maskMode ?? 'normal',
          tearStackDepth: l.tearStackDepth,
          isTextureFill: l.isTextureFill,
          textureFillConfig: l.textureFillConfig,
          uvChannel: l.uvChannel,
          pbrSettings: l.pbrSettings || {
            roughness: project.materialProperties?.roughness ?? 0.5,
            metallic: project.materialProperties?.metallic ?? 0,
            bumpHeight: 1,
            normalStrength: project.materialProperties?.normalStrength ?? 1,
            emissionStrength: 1,
            emissionColor: '#ffffff',
            opacity: (l.opacity ?? 100) / 100,
            enableColor: true,
            enableBump: l.channel === 'height',
            reflectionSource: 'hdri',
            reflectionIntensity: 0.8,
            colorOn: l.colorOn ?? !['height', 'normal', 'emission', 'roughness'].includes(l.channel),
            colorInfluence: l.colorInfluence ?? 1,
            reflectionOn: l.reflectionOn ?? l.channel === 'roughness',
            reflectionInfluence: l.reflectionInfluence ?? (l.channel === 'roughness' ? 1 : 0),
            emissionOn: l.emissionOn ?? l.channel === 'emission',
            emissionInfluence: l.emissionInfluence ?? (l.channel === 'emission' ? 1 : 0),
            bumpOn: l.bumpOn ?? l.channel === 'height',
            bumpInfluence: l.bumpInfluence ?? (l.channel === 'height' ? 1 : 0),
            bumpRamp: l.bumpRamp || [{ position: 0, height: 0 }, { position: 1, height: 1 }],
            heightLevels: DEFAULT_HEIGHT_LEVELS,
            normalLock: l.normalLock ?? l.channel === 'normal',
          },
        };
      });

      // Every project keeps one protected fallback layer at the bottom of the stack.
      // Legacy projects without it receive a neutral base coat; an existing base is normalised.
      let baseLayer = loadedLayers.find(layer => layer.isBaseLayer || layer.id === 'layer_base');
      if (!baseLayer) {
        const baseCanvas = document.createElement('canvas');
        const baseSize = loadedLayers[0]?.canvas.width || 1024;
        baseCanvas.width = baseSize;
        baseCanvas.height = loadedLayers[0]?.canvas.height || baseSize;
        const baseContext = baseCanvas.getContext('2d')!;
        baseContext.fillStyle = '#9c9c9c';
        baseContext.fillRect(0, 0, baseCanvas.width, baseCanvas.height);
        baseLayer = {
          id: 'layer_base',
          name: 'Base Color Layer',
          visible: true,
          opacity: 100,
          blendMode: 'normal',
          locked: true,
          canvas: baseCanvas,
          ctx: baseContext,
          channel: 'color',
          isBaseLayer: true,
        };
      } else {
        baseLayer = { ...baseLayer, name: 'Base Color Layer', visible: true, opacity: 100, blendMode: 'normal', locked: true, isBaseLayer: true, groupId: undefined };
      }
      const normalizedLayers = [baseLayer, ...loadedLayers.filter(layer => layer !== baseLayer && layer.id !== 'layer_base' && !layer.isBaseLayer)];
      setBaseLayerSettings(current => ({ ...current, colorAOpacity: 100, colorBOpacity: 100, layerOpacity: 100 }));
      setLayers(normalizedLayers);
      if (normalizedLayers.length > 1) setActiveLayerId(normalizedLayers[normalizedLayers.length - 1].id);
      else setActiveLayerId(baseLayer.id);

      if (project.materialProperties) {
        setMaterialProps(project.materialProperties);
      }

      notifyTextureUpdated();
    } catch (err: any) {
      console.error(err);
    }
  };

  // Export the actual active mesh, including its vertex, UV and normal data.
  const handleExportOBJ = () => {
    const uvChannels = activeGeometry.userData?.uvChannels as Record<string, ArrayLike<number>> | undefined;
    const objData = geometryToOBJ(activeGeometry, projectName, uvChannels?.[activeUVChannel]);
    XBlendManager.downloadFile(objData, `${projectName}.obj`, 'text/plain');
  };

  // Export .xblend + ZIP Bundle (Master Spec Requirements)
  const handleExportBundleZip = async () => {
    const modelAsset: MeshModelAsset = {
      id: modelKey,
      name: modelKey.toUpperCase(),
      source: customOBJText ? 'file' : 'primitive',
      linked: !embed3DAssets,
      filePath: `/models/${modelKey}.obj`,
      fileSizeEstimate: embed3DAssets ? '2.45 MB' : '14.2 KB',
      vertexCount: 1240,
      triangleCount: 2480,
      embeddedGeometryData: embed3DAssets ? (customOBJText || 'embedded_geometry') : undefined,
    };

    await XBlendManager.exportProjectBundleZip(
      projectName,
      embed3DAssets,
      modelAsset,
      layers,
      undoBuffer,
      materialProps
    );
  };

  // Direct Alpha Mask Export for a layer
  const handleExportAlphaMaskDirect = (layerId: string) => {
    const layer = layers.find(l => l.id === layerId);
    if (!layer) return;

    const alphaCanvas = document.createElement('canvas');
    alphaCanvas.width = layer.canvas.width;
    alphaCanvas.height = layer.canvas.height;
    const actx = alphaCanvas.getContext('2d')!;
    actx.drawImage(layer.canvas, 0, 0);

    const imgData = actx.getImageData(0, 0, alphaCanvas.width, alphaCanvas.height);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      data[i] = a;     // R
      data[i + 1] = a; // G
      data[i + 2] = a; // B
      data[i + 3] = 255;
    }
    actx.putImageData(imgData, 0, 0);

    const cleanName = layer.name.replace(/[^a-zA-Z0-9_-]/g, '_');
    const link = document.createElement('a');
    link.download = `${cleanName}_AlphaMask.png`;
    link.href = alphaCanvas.toDataURL('image/png');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportCustomModel = (fileName: string, content: string, mtlContent?: string) => {
    setCustomOBJText(content);
    setModelKey('custom_obj');
  };

  const handleAutoTextureModel = async (textureMaps: MatchedTextureMap[]) => {
    if (!textureMaps || textureMaps.length === 0) return;
    const memory = WasmMemoryEngine.getInstance();
    const loadedLayers: Layer[] = [];
    const normalMapIndex = textureMaps.findIndex(map => map.role === 'normal');

    for (let i = 0; i < textureMaps.length; i++) {
      const map = textureMaps[i];
      const cvs = document.createElement('canvas');
      cvs.width = 1024;
      cvs.height = 1024;
      const ctx = cvs.getContext('2d')!;
      memory.registerBuffer(1024 * 1024 * 4);

      await new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => { ctx.drawImage(img, 0, 0, 1024, 1024); resolve(); };
        img.onerror = () => resolve();
        img.src = map.dataUrl;
      });

      const isColor = map.role === 'color';
      const isHeight = map.role === 'height';
      const isReflection = map.role === 'reflection';
      const isEmission = map.role === 'emission';
      const isNormal = map.role === 'normal' && i === normalMapIndex;
      const layer: Layer = {
        id: `layer_${Date.now()}_${i}`,
        name: map.layerName,
        visible: true,
        opacity: 100,
        blendMode: 'normal',
        locked: false,
        canvas: cvs,
        ctx,
        channel: (isReflection ? 'roughness' : map.role) as Layer['channel'],
        pbrSettings: {
          roughness: 0.5,
          metallic: 0,
          bumpHeight: 1,
          normalStrength: 1,
          emissionStrength: isEmission ? 1 : 0,
          emissionColor: '#ffffff',
          opacity: 1,
          enableColor: isColor,
          enableBump: isHeight,
          reflectionSource: 'hdri',
          reflectionIntensity: 0.8,
          colorOn: isColor,
          colorInfluence: isColor ? 1 : 0,
          reflectionOn: isReflection,
          reflectionInfluence: isReflection ? 1 : 0,
          emissionOn: isEmission,
          emissionInfluence: isEmission ? 1 : 0,
          bumpOn: isHeight,
          bumpInfluence: isHeight ? 1 : 0,
          bumpRamp: [{ position: 0, height: 0 }, { position: 1, height: 1 }],
          normalLock: isNormal,
        },
      };
      loadedLayers.push(layer);
    }

    if (loadedLayers.length > 0) {
      setLayers(loadedLayers);
      setActiveLayerId(loadedLayers[0].id);
      undoBuffer.pushState(`Auto-Texture from Folder (${loadedLayers.length} maps)`, loadedLayers);
      notifyTextureUpdated();
    }
  };

  const handleReimportUVs = useCallback(() => {
    if (!activeGeometry) return;
    if (customOBJText) {
      reimportUVsFromOBJ(activeGeometry, customOBJText);
    } else {
      UVChannelManager.ensureBaseChannels(activeGeometry);
    }
    setActiveUVChannel('uv_original');
    notifyTextureUpdated();
  }, [activeGeometry, customOBJText, notifyTextureUpdated]);

  const handleRepairArchitecturalMesh = useCallback(() => {
    if (!activeGeometry) return;
    repairArchitecturalMesh(activeGeometry);
    notifyTextureUpdated();
  }, [activeGeometry, notifyTextureUpdated]);

  const handleTextureFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const dataUrl = evt.target?.result as string;
      if (dataUrl) {
        setStagedTextureUrl(dataUrl);
        setStagedTextureName(file.name);
        setIsTextureAutoNodeOpen(true);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleApplyTextureAutoNode = async (result: {
    role: string;
    isTextureFill: boolean;
    fillConfig?: TextureFillConfig;
    layerName: string;
  }) => {
    const role = result.role === 'roughness' ? 'reflection' : result.role;
    const isColor = role === 'color' || role === 'texture_fill';
    const isHeight = role === 'height';
    const isReflection = role === 'reflection';
    const isEmission = role === 'emission';
    const isNormal = role === 'normal';

    const cvs = document.createElement('canvas');
    cvs.width = 1024;
    cvs.height = 1024;
    const ctx = cvs.getContext('2d')!;
    const newLayer: Layer = {
      id: `layer_${Date.now()}`,
      name: result.layerName,
      visible: true,
      opacity: 100,
      blendMode: 'normal',
      locked: false,
      canvas: cvs,
      ctx,
      channel: (isReflection ? 'roughness' : role === 'texture_fill' ? 'color' : role) as Layer['channel'],
      isTextureFill: result.isTextureFill,
      textureFillConfig: result.fillConfig,
      pbrSettings: {
        roughness: 0.5,
        metallic: 0,
        bumpHeight: 1,
        normalStrength: 1,
        emissionStrength: isEmission ? 1 : 0,
        emissionColor: '#ffffff',
        opacity: 1,
        enableColor: isColor,
        enableBump: isHeight,
        reflectionSource: 'hdri',
        reflectionIntensity: 0.8,
        colorOn: isColor,
        colorInfluence: isColor ? 1 : 0,
        reflectionOn: isReflection,
        reflectionInfluence: isReflection ? 1 : 0,
        emissionOn: isEmission,
        emissionInfluence: isEmission ? 1 : 0,
        bumpOn: isHeight,
        bumpInfluence: isHeight ? 1 : 0,
        bumpRamp: [{ position: 0, height: 0 }, { position: 1, height: 1 }],
        normalLock: isNormal,
      },
    };

    if (result.isTextureFill && result.fillConfig) {
      await FillSuite.applyMaterialTextureFill(ctx, result.fillConfig, 100, activeGeometry, activeGeometry.userData?.uvChannels?.[activeUVChannel] as Float32Array | undefined);
    } else {
      // The modal closes immediately; decode and rasterize the full image afterward.
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        img.onload = () => { ctx.drawImage(img, 0, 0, 1024, 1024); resolve(); };
        img.onerror = () => resolve();
        img.src = stagedTextureUrl;
      });
    }

    const updatedLayers = [...layers, newLayer];
    setLayers(updatedLayers);
    setActiveLayerId(newLayer.id);
    undoBuffer.pushState(`Import Texture (${result.layerName})`, updatedLayers);
    notifyTextureUpdated();
  };

  const handleBakeTextureFill = async (layerId: string) => {
    const layer = layers.find(item => item.id === layerId);
    if (!layer || !layer.isTextureFill || !layer.textureFillConfig) return;
    const uvChannel = layer.uvChannel || activeUVChannel;
    const uvArray = activeGeometry.userData?.uvChannels?.[uvChannel] as Float32Array | undefined;
    await FillSuite.applyMaterialTextureFill(layer.ctx, layer.textureFillConfig, layer.opacity, activeGeometry, uvArray);
    layer.isTextureFill = false;
    layer.textureFillConfig = undefined;
    layer.opacity = 100;
    layer.pbrSettings = { ...(layer.pbrSettings || {} as any), colorOn: true, colorInfluence: 1 };
    setLayers([...layers]);
    undoBuffer.pushState(`Bake Texture Fill (${layer.name})`, layers);
    notifyTextureUpdated();
  };

  const handleRasterizeLayer = async (layerId: string) => {
    const layer = layers.find(item => item.id === layerId);
    if (!layer || layer.isBaseLayer) return;
    const linkedTargetId = layer.maskTargetLayerId;

    if (layer.isTextureFill && layer.textureFillConfig) {
      await handleBakeTextureFill(layerId);
      return;
    }

    if (layer.layerRole === 'mask') {
      const maskIndex = layers.findIndex(item => item.id === layer.id);
      const lower = layers[maskIndex - 1];
      if (!lower || lower.id !== layer.maskTargetLayerId || lower.isGroup || lower.isBaseLayer) {
        console.warn('Rasterize Mask requires its linked paint layer directly below it.');
        return;
      }
      const isVisible = (item: Layer) => item.visible && (!item.groupId || layers.find(parent => parent.id === item.groupId)?.visible !== false);
      if (!isVisible(layer)) { console.warn('Rasterize Mask requires the mask to be visible.'); return; }
      if ((layer.maskMode ?? 'normal') === 'mix') {
        const upper = layers[maskIndex + 1];
        const isPaintLayer = (item?: Layer) => !!item && !item.isGroup && !item.isBaseLayer && item.layerRole !== 'mask' && item.layerRole !== 'tear' && item.channel === 'color';
        const hasUnsupportedMaps = (item: Layer) => {
          const pbr = item.pbrSettings || ({} as any);
          return item.channel !== 'color' || !!pbr.bumpOn || !!pbr.normalLock || !!pbr.emissionOn || !!pbr.reflectionOn;
        };
        if (!isPaintLayer(lower) || !isPaintLayer(upper) || hasUnsupportedMaps(lower) || hasUnsupportedMaps(upper)) {
          console.warn('Rasterize Mask Mix requires two adjacent colour-only paint layers; the mask and inputs were preserved.');
          return;
        }
        const size = Math.max(lower.canvas.width, lower.canvas.height, upper.canvas.width, upper.canvas.height, layer.canvas.width, layer.canvas.height);
        const maskCanvas = document.createElement('canvas');
        const lowerCanvas = document.createElement('canvas');
        const upperCanvas = document.createElement('canvas');
        for (const canvas of [maskCanvas, lowerCanvas, upperCanvas]) { canvas.width = size; canvas.height = size; }
        const maskCtx = maskCanvas.getContext('2d')!;
        const lowerCtx = lowerCanvas.getContext('2d')!;
        const upperCtx = upperCanvas.getContext('2d')!;
        maskCtx.drawImage(layer.canvas, 0, 0, size, size);
        lowerCtx.drawImage(lower.canvas, 0, 0, size, size);
        upperCtx.drawImage(upper.canvas, 0, 0, size, size);
        const mp = maskCtx.getImageData(0, 0, size, size).data;
        const lp = lowerCtx.getImageData(0, 0, size, size).data;
        const up = upperCtx.getImageData(0, 0, size, size).data;
        const outputCanvas = document.createElement('canvas');
        outputCanvas.width = size; outputCanvas.height = size;
        const outputCtx = outputCanvas.getContext('2d')!;
        const output = outputCtx.createImageData(size, size);
        const maskOpacity = isVisible(layer) ? Math.max(0, Math.min(1, layer.opacity / 100)) : 0;
        const sourceAlpha = (item: Layer) => isVisible(item) ? Math.max(0, Math.min(1, item.opacity / 100)) * Math.max(0, Math.min(1, item.pbrSettings?.colorInfluence ?? 1)) : 0;
        const lowerOpacity = sourceAlpha(lower);
        const upperOpacity = sourceAlpha(upper);
        for (let i = 0; i < output.data.length; i += 4) {
          const influence = (mp[i + 3] / 255) * maskOpacity;
          const luma = (0.299 * mp[i] + 0.587 * mp[i + 1] + 0.114 * mp[i + 2]) / 255;
          const upperWeight = 1 - (1 - luma) * influence;
          const la = (lp[i + 3] / 255) * lowerOpacity;
          const ua = (up[i + 3] / 255) * upperOpacity;
          const alpha = la * (1 - upperWeight) + ua * upperWeight;
          const red = lp[i] * la * (1 - upperWeight) + up[i] * ua * upperWeight;
          const green = lp[i + 1] * la * (1 - upperWeight) + up[i + 1] * ua * upperWeight;
          const blue = lp[i + 2] * la * (1 - upperWeight) + up[i + 2] * ua * upperWeight;
          output.data[i] = alpha > 0 ? Math.round(red / alpha) : 0;
          output.data[i + 1] = alpha > 0 ? Math.round(green / alpha) : 0;
          output.data[i + 2] = alpha > 0 ? Math.round(blue / alpha) : 0;
          output.data[i + 3] = Math.round(alpha * 255);
        }
        outputCtx.putImageData(output, 0, 0);
        layer.canvas.width = size; layer.canvas.height = size;
        layer.ctx = layer.canvas.getContext('2d')!;
        layer.ctx.clearRect(0, 0, size, size);
        layer.ctx.drawImage(outputCanvas, 0, 0);
        layer.name = `${lower.name} + ${upper.name} (Rasterized Mix)`;
        layer.channel = 'color';
        layer.layerRole = undefined;
        layer.maskTargetLayerId = undefined;
        layer.maskMode = undefined;
        layer.tearStackDepth = undefined;
        layer.isTextureFill = false;
        layer.textureFillConfig = undefined;
        layer.opacity = 100;
        layer.blendMode = 'normal';
        layer.groupId = lower.groupId;
        layer.pbrSettings = { ...(lower.pbrSettings || {} as any), colorOn: true, colorInfluence: 1, bumpOn: false, normalLock: false, emissionOn: false, reflectionOn: false };
        lower.visible = false;
        upper.visible = false;
      } else {
        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = lower.canvas.width;
        maskCanvas.height = lower.canvas.height;
        const maskCtx = maskCanvas.getContext('2d')!;
        maskCtx.drawImage(layer.canvas, 0, 0, maskCanvas.width, maskCanvas.height);
        const maskPixels = maskCtx.getImageData(0, 0, maskCanvas.width, maskCanvas.height).data;
        const targetImage = lower.ctx.getImageData(0, 0, lower.canvas.width, lower.canvas.height);
        const influence = isVisible(layer) ? Math.max(0, Math.min(1, layer.opacity / 100)) : 0;
        for (let y = 0; y < lower.canvas.height; y++) {
          const my = Math.min(maskCanvas.height - 1, Math.floor(y * maskCanvas.height / lower.canvas.height));
          for (let x = 0; x < lower.canvas.width; x++) {
            const mi = (my * maskCanvas.width + Math.min(maskCanvas.width - 1, Math.floor(x * maskCanvas.width / lower.canvas.width))) * 4;
            const ti = (y * lower.canvas.width + x) * 4;
            const luma = (0.299 * maskPixels[mi] + 0.587 * maskPixels[mi + 1] + 0.114 * maskPixels[mi + 2]) / 255;
            const coverage = 1 - (1 - luma) * (maskPixels[mi + 3] / 255) * influence;
            targetImage.data[ti + 3] = Math.round(targetImage.data[ti + 3] * coverage);
          }
        }
        const bakedCanvas = document.createElement('canvas');
        bakedCanvas.width = lower.canvas.width; bakedCanvas.height = lower.canvas.height;
        bakedCanvas.getContext('2d')!.putImageData(targetImage, 0, 0);
        layer.canvas.width = bakedCanvas.width; layer.canvas.height = bakedCanvas.height;
        layer.ctx = layer.canvas.getContext('2d')!;
        layer.ctx.clearRect(0, 0, layer.canvas.width, layer.canvas.height);
        layer.ctx.drawImage(bakedCanvas, 0, 0);
        layer.name = `${lower.name} (Rasterized Mask)`;
        layer.channel = lower.channel;
        layer.layerRole = undefined;
        layer.maskTargetLayerId = undefined;
        layer.maskMode = undefined;
        layer.tearStackDepth = undefined;
        layer.isTextureFill = false;
        layer.textureFillConfig = undefined;
        layer.opacity = lower.opacity;
        layer.blendMode = lower.blendMode;
        layer.groupId = lower.groupId;
        layer.pbrSettings = lower.pbrSettings ? { ...lower.pbrSettings } : undefined;
        layer.visible = lower.visible && layer.visible;
        lower.visible = false;
      }
    } else if (layer.layerRole === 'tear') {
      const targetIndex = layers.findIndex(item => item.id === layer.maskTargetLayerId);
      const target = layers[targetIndex];
      if (!target || target.isGroup || target.isBaseLayer || !layer.visible) {
        console.warn('Rasterize Tear requires a visible Tear Layer and its linked paint target.');
        return;
      }
      const width = target.canvas.width, height = target.canvas.height;
      const tearCanvas = document.createElement('canvas');
      tearCanvas.width = width; tearCanvas.height = height;
      const tearCtx = tearCanvas.getContext('2d')!;
      tearCtx.drawImage(layer.canvas, 0, 0, width, height);
      const pixels = tearCtx.getImageData(0, 0, width, height).data;
      const targetAlpha = new Uint8ClampedArray(width * height).fill(255);
      const stackAlpha = new Map<string, Uint8ClampedArray>();
      const tearOpacity = Math.max(0, Math.min(1, layer.opacity / 100));
      const isHole = (pixel: number) => {
        const i = pixel * 4;
        if (pixels[i + 3] < 8) return true;
        const red = pixels[i], green = pixels[i + 1], blue = pixels[i + 2];
        const greenStack = green > 80 && green > red * 1.25 && green > blue * 1.25;
        const luma = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;
        return greenStack || luma < 0.22;
      };
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const pixel = y * width + x, i = pixel * 4;
        const red = pixels[i], green = pixels[i + 1], blue = pixels[i + 2], alpha = pixels[i + 3] / 255;
        const greenStack = green > 80 && green > red * 1.25 && green > blue * 1.25;
        let coverage = (red / 255) * alpha;
        if (red > 180 && !greenStack) {
          const neighbours = [x > 0 ? pixel - 1 : -1, x + 1 < width ? pixel + 1 : -1, y > 0 ? pixel - width : -1, y + 1 < height ? pixel + width : -1];
          if (neighbours.some(neighbour => neighbour >= 0 && isHole(neighbour))) {
            const grain = Math.sin(x * 12.9898 + y * 78.233 + 19.19) * 43758.5453;
            const random = grain - Math.floor(grain);
            coverage *= 0.72 + random * 0.28;
          }
        }
        targetAlpha[pixel] = Math.round(255 * (1 - tearOpacity + coverage * tearOpacity));
        if (greenStack && tearOpacity > 0) {
          const depth = Math.max(1, Math.min(8, Math.round(layer.tearStackDepth ?? 2)));
          const stackCoverage = 1 - (green / 255) * tearOpacity;
          for (let d = 1; d <= depth; d++) {
            const below = layers[targetIndex - d];
            if (!below || below.isGroup || below.isBaseLayer || below.layerRole === 'mask' || below.layerRole === 'tear') continue;
            const values = stackAlpha.get(below.id) || new Uint8ClampedArray(width * height).fill(255);
            values[pixel] = Math.round(values[pixel] * stackCoverage);
            stackAlpha.set(below.id, values);
          }
        }
      }
      const baked = target.ctx.getImageData(0, 0, width, height);
      for (let pixel = 0; pixel < width * height; pixel++) baked.data[pixel * 4 + 3] = Math.round(baked.data[pixel * 4 + 3] * targetAlpha[pixel] / 255);
      layer.canvas.width = width; layer.canvas.height = height;
      layer.ctx = layer.canvas.getContext('2d')!;
      layer.ctx.putImageData(baked, 0, 0);
      layer.name = `${target.name} (Rasterized Tear)`;
      layer.channel = target.channel;
      layer.layerRole = undefined;
      layer.maskTargetLayerId = undefined;
      layer.maskMode = undefined;
      layer.tearStackDepth = undefined;
      layer.opacity = target.opacity;
      layer.blendMode = target.blendMode;
      layer.groupId = target.groupId;
      layer.pbrSettings = target.pbrSettings ? { ...target.pbrSettings } : undefined;
      layer.visible = target.visible;
      target.visible = false;
      for (const [id, alpha] of stackAlpha) {
        const below = layers.find(item => item.id === id);
        if (!below) continue;
        const image = below.ctx.getImageData(0, 0, below.canvas.width, below.canvas.height);
        for (let pixel = 0; pixel < below.canvas.width * below.canvas.height; pixel++) image.data[pixel * 4 + 3] = Math.round(image.data[pixel * 4 + 3] * alpha[Math.min(alpha.length - 1, pixel)] / 255);
        below.ctx.putImageData(image, 0, 0);
      }
      const withoutTear = layers.filter(item => item.id !== layer.id);
      const targetPosition = withoutTear.findIndex(item => item.id === target.id);
      withoutTear.splice(targetPosition + 1, 0, layer);
      layers.splice(0, layers.length, ...withoutTear);
    } else if (layer.layerRole === 'matcap') {
      const image = layer.ctx.getImageData(0, 0, layer.canvas.width, layer.canvas.height);
      let count = 0, redSum = 0, greenSum = 0, blueSum = 0;
      for (let i = 0; i < image.data.length; i += 4) if (image.data[i + 3] > 0) {
        count++; redSum += image.data[i]; greenSum += image.data[i + 1]; blueSum += image.data[i + 2];
      }
      if (!count) {
        console.warn('Matcap layer has no painted cookie pixels to rasterize.');
        return;
      }
      const average = [redSum / count, greenSum / count, blueSum / count];
      const averageLuma = (average[0] + average[1] + average[2]) / 3;
      for (let i = 0; i < image.data.length; i += 4) if (image.data[i + 3] > 0) {
        const luma = (image.data[i] + image.data[i + 1] + image.data[i + 2]) / 3;
        const pull = Math.max(0, (luma - averageLuma) / 255) * 0.2;
        image.data[i] = Math.round(image.data[i] * (1 - pull) + average[0] * pull);
        image.data[i + 1] = Math.round(image.data[i + 1] * (1 - pull) + average[1] * pull);
        image.data[i + 2] = Math.round(image.data[i + 2] * (1 - pull) + average[2] * pull);
      }
      const midY = Math.floor(layer.canvas.height / 2);
      for (let x = 0; x < layer.canvas.width; x++) {
        const i = (midY * layer.canvas.width + x) * 4;
        if (image.data[i + 3] > 0) {
          image.data[i] = Math.round(image.data[i] * 0.8 + average[0] * 0.2);
          image.data[i + 1] = Math.round(image.data[i + 1] * 0.8 + average[1] * 0.2);
          image.data[i + 2] = Math.round(image.data[i + 2] * 0.8 + average[2] * 0.2);
        }
      }
      layer.ctx.putImageData(image, 0, 0);
      layer.layerRole = undefined;
      layer.maskTargetLayerId = undefined;
      layer.maskMode = undefined;
      layer.channel = 'color';
      layer.pbrSettings = { ...(layer.pbrSettings || {} as any), colorOn: true, colorInfluence: 1, reflectionOn: false, reflectionInfluence: 0 };
      layer.name = `${layer.name.replace(/\s*\(Rasterized\)$/, '')} (Rasterized)`;
    } else {
      return;
    }

    setLayers([...layers]);
    if (maskEditLayerId === layerId) setMaskEditLayerId(null);
    if (maskDiagnosticLayerId === layerId) setMaskDiagnosticLayerId(null);
    if (activeLayerId === layerId && linkedTargetId) setActiveLayerId(linkedTargetId);
    undoBuffer.pushState(`Rasterize Layer (${layer.name})`, layers);
    notifyTextureUpdated();
  };

  const togglePanel = (panelName: string) => {
    setActivePanels(prev => ({ ...prev, [panelName]: !prev[panelName] }));
  };

  const togglePanelFloat = (panelName: string) => {
    setPanelFloating(prev => ({ ...prev, [panelName]: !prev[panelName] }));
  };

  // Scale the visual workspace without changing its viewport-sized layout box.
  // Inverse CSS dimensions keep dockers/floating windows anchored to the same extremes.
  const uiScale = Math.max(0.75, Math.min(1.25, (preferences.uiScalePercent ?? 100) / 100));

  return (
    <div 
      className={`h-[100dvh] min-h-0 w-screen flex flex-col bg-[#333333] text-[#c8c8c8] overflow-hidden select-none font-sans theme-container theme-${currentTheme} ${currentTheme === 'bw78' ? 'theme-bw78-viewport-shadow' : ''}`}
      data-theme={currentTheme}
      style={{
        transform: `scale(${uiScale})`,
        transformOrigin: 'top left',
        width: `${100 / uiScale}vw`,
        height: `${100 / uiScale}dvh`,
      } as React.CSSProperties}
    >
      {/* 1. Authentic Photoshop CS5 Top Menu Bar */}
      <PhotoshopMenuBar
        onNewProject={() => {
          setLayers(l => l.map(layer => {
            layer.ctx.clearRect(0, 0, 1024, 1024);
            if (layer.id === 'layer_base') {
              layer.ctx.fillStyle = '#9c9c9c';
              layer.ctx.fillRect(0, 0, 1024, 1024);
            }
            return layer;
          }));
          notifyTextureUpdated();
        }}
        onOpenProject={() => setIsProjectSettingsOpen(true)}
        onSaveProject={handleSaveXBlend}
        onOpenProjectSettings={() => setIsProjectSettingsOpen(true)}
        onExportOBJ={handleExportOBJ}
        onExportBundleZip={handleExportBundleZip}
        onTriggerProjectionScreenshot={triggerProjectionScreenshot}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={undoBuffer.canUndo()}
        canRedo={undoBuffer.canRedo()}
        onOpenAbout={() => setIsAboutOpen(true)}
        onOpenTriplanarDialog={() => setIsTriplanarOpen(true)}
        onOpenGaussianBlur={() => setIsGaussianBlurOpen(true)}
        onOpenStochasticScatter={() => setIsStochasticScatterOpen(true)}
        onOpenStitchStudio={() => setIsStitchStudioOpen(true)}
        onConvertToBump={() => handleConvertToBump(activeLayerId)}
        onConvertToNormal={() => handleConvertToNormal(activeLayerId)}
        onConvertToClipMask={() => handleConvertToClipMask(activeLayerId)}
        onConvertToEmissive={() => handleConvertToEmissive(activeLayerId)}
        onOpenUndoSettings={() => setIsUndoSettingsOpen(true)}
        onOpenHelpPDF={handleOpenHelpPDF}
        onOpenTutorialPDF={handleOpenTutorialPDF}
        onDownloadHelpDocx={handleDownloadHelpDocx}
        onTogglePanel={togglePanel}
        activePanels={activePanels}
        onNumpadKey={handleNumpadKey}
        onOpenEdgeWearFilter={() => setIsEdgeWearDialogOpen(true)}
        onOpenTextureFilters={() => { setTextureFilterInitialKind(undefined); setIsTextureFilterOpen(true); }}
        onOpenPatternCraftFilter={() => { setTextureFilterInitialKind('pattern-craft'); setIsTextureFilterOpen(true); }}
        onOpenPatternStampDialog={() => {
          setActiveTool('pattern_stamp');
          setIsPatternStampDialogOpen(true);
        }}
        onExportMultiChannelModel={() => setIsExportModelDialogOpen(true)}
        selectedModelKey={modelKey}
        onSelectModelKey={setModelKey}
        meshComponentVisibility={meshComponentVisibility}
        onSelectMeshComponentVisibility={setMeshComponentVisibility}
        meshPartOptions={meshPartOptions}
        isolateSelectedGroupOnly={isolateSelectedGroupOnly}
        onToggleIsolateSelectedGroupOnly={(checked) => setIsolateSelectedGroupOnly(checked)}
        currentTheme={currentTheme}
        onChangeTheme={setCurrentTheme}
        onOpenGpuDiagnostics={() => setIsGpuDiagnosticsOpen(true)}
        onOpenPreferences={() => setIsPreferencesOpen(true)}
        shadingMode={shadingMode}
        onSelectShadingMode={setShadingMode}
        surfaceMode={surfaceMode}
        onSelectSurfaceMode={setSurfaceMode}
        viewMode={viewMode}
        onSelectViewMode={setViewMode}
        viewLayout={viewLayout}
        onSelectViewLayout={setViewLayout}
        isSymmetryX={symmetryConfig.activeRealtimeMirror}
        onToggleSymmetryX={() => setSymmetryConfig(c => ({ ...c, activeRealtimeMirror: !c.activeRealtimeMirror }))}
        isLagoonActive={isLagoonActive}
        onToggleLagoon={() => setIsLagoonActive(v => !v)}
      />

      {/* 2. Tool Options Sub-Toolbar (Standard or Tablet Carousel) - Collapsed in Lagoon Mode */}
      {!isLagoonActive && (!preferences.tabletMode ? (
        <ToolOptionsBar
          activeTool={activeTool}
          brush={activeBrush}
          onUpdateBrush={(patch) => setActiveBrush(b => ({ ...b, ...patch }))}
          optionsBarLayout={preferences.optionsBarLayout}
          selectedModelKey={modelKey}
          onSelectModelKey={setModelKey}
          shadingMode={shadingMode}
          onSelectShadingMode={setShadingMode}
          surfaceMode={surfaceMode}
          onSelectSurfaceMode={setSurfaceMode}
          viewMode={viewMode}
          onSelectViewMode={setViewMode}
          onOpenCarousel={() => setIsCarouselOpen(true)}
          onTriggerProjection={triggerProjectionScreenshot}
          isNavLocked={isNavLocked}
          touchNavEnabled={touchNavEnabled}
          onToggleTouchNav={() => setTouchNavEnabled(t => !t)}
          viewLayout={viewLayout}
          onSelectViewLayout={setViewLayout}
          isSymmetryX={symmetryConfig.activeRealtimeMirror}
          onToggleSymmetryX={() => setSymmetryConfig(c => ({ ...c, activeRealtimeMirror: !c.activeRealtimeMirror }))}
          onOpenSymmetryPanel={() => {
            setDockerGroup2Tab('symmetry');
            setActivePanels(p => ({ ...p, symmetry: true }));
          }}
          onOpenPatternStampDialog={() => {
            setActiveTool('pattern_stamp');
            setIsPatternStampDialogOpen(true);
          }}
        />
      ) : (
        /* Tablet Mode: Top-Left Quick Parameter Radial/HUD Carousel + Top-Right Collapsible Options */
        <>
          <div className="absolute top-9 left-4 z-40">
            <TabletBrushCarousel
              brush={activeBrush}
              onUpdateBrush={(patch) => setActiveBrush(b => ({ ...b, ...patch }))}
              subOperatorStyle={preferences.tabletSubOperator}
            />
          </div>

          <div className="absolute top-9 right-4 z-40">
            <button
              onClick={() => setIsTabletOptionsOpen(o => !o)}
              className="px-3 py-1 bg-[#252525]/95 hover:bg-[#333] text-[#eee] rounded-full border border-[#555] shadow-xl backdrop-blur-md text-[11px] font-mono flex items-center gap-2 cursor-pointer cs5-outset"
              title="Expand Brush Controls Carousel"
            >
            <Sliders className="w-3.5 h-3.5 text-[#3d7fb8]" />
            <span className="text-[#38bdf8] font-bold">{activeBrush.size}px</span>
            <span className="text-[#666]">·</span>
            <span className="text-[#a6e3a1]">{activeBrush.opacity}%</span>
          </button>

          {isTabletOptionsOpen && (
            <div className="absolute top-10 right-0 w-64 bg-[#2b2b2b]/95 border-2 border-[#555] rounded-xl p-3 shadow-2xl backdrop-blur-md cs5-outset space-y-2.5 text-xs animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-1 border-b border-[#444] font-bold text-[#eee]">
                <span className="flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#3d7fb8]" />
                  Brush Options
                </span>
                <button onClick={() => setIsTabletOptionsOpen(false)} className="text-[#888] hover:text-white">✕</button>
              </div>

              {/* Size Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px]">
                  <span className="text-[#aaa]">Size:</span>
                  <span className="font-mono text-[#38bdf8] font-bold">{activeBrush.size}px</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="200"
                  value={activeBrush.size}
                  onChange={(e) => setActiveBrush(b => ({ ...b, size: Number(e.target.value) }))}
                  className="w-full accent-[#3d7fb8] h-1.5 cursor-pointer"
                />
              </div>

              {/* Opacity Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px]">
                  <span className="text-[#aaa]">Opacity:</span>
                  <span className="font-mono text-[#a6e3a1] font-bold">{activeBrush.opacity}%</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={activeBrush.opacity}
                  onChange={(e) => setActiveBrush(b => ({ ...b, opacity: Number(e.target.value) }))}
                  className="w-full accent-[#a6e3a1] h-1.5 cursor-pointer"
                />
              </div>

              {/* Hardness Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px]">
                  <span className="text-[#aaa]">Hardness:</span>
                  <span className="font-mono text-[#f38ba8] font-bold">{activeBrush.hardness ?? 50}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={activeBrush.hardness ?? 50}
                  onChange={(e) => setActiveBrush(b => ({ ...b, hardness: Number(e.target.value) }))}
                  className="w-full accent-[#f38ba8] h-1.5 cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>
      </>
    ))}

      {/* 3. Main Workspace Area: Left ToolBox + Center Viewport(s) + Right Dockable Panels */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Tool Palette: Desktop Column vs Tablet Bottom-Left Circular Carousel (Hidden in Lagoon Mode) */}
        {!isLagoonActive && (!preferences.tabletMode ? (
          <ToolBox
            activeTool={activeTool}
            onSelectTool={setActiveTool}
            primaryColor={primaryColor}
            secondaryColor={secondaryColor}
            onSwapColors={swapColors}
            onResetColors={resetColors}
            onChangePrimaryColor={setPrimaryColor}
            onChangeSecondaryColor={setSecondaryColor}
            surfaceMode={surfaceMode}
            onSelectSurfaceMode={setSurfaceMode}
            onOpenPatternStampDialog={() => {
              setActiveTool('pattern_stamp');
              setIsPatternStampDialogOpen(true);
            }}
          />
        ) : (
          /* Tablet Mode: Bottom-Left Circular Carousel Hub */
          <div className="absolute bottom-5 left-5 z-40">
            {isTabletToolsOpen && (
              <div className="absolute bottom-16 left-0 bg-[#2b2b2b]/95 border-2 border-[#555] rounded-2xl p-3 shadow-2xl backdrop-blur-md cs5-outset w-72 flex flex-col gap-2 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-1 border-b border-[#444] text-[11px] font-bold text-[#89b4fa]">
                  <span className="flex items-center gap-1.5">
                    <Tablet className="w-3.5 h-3.5" />
                    Tablet Tool Palette
                  </span>
                  <button onClick={() => setIsTabletToolsOpen(false)} className="text-[#888] hover:text-white">✕</button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'brush', label: 'Brush (B)', icon: <Paintbrush className="w-3.5 h-3.5" /> },
                    { id: 'eraser', label: 'Eraser (E)', icon: <Eraser className="w-3.5 h-3.5" /> },
                    { id: 'blur', label: 'Blur (R)', icon: <Sparkles className="w-3.5 h-3.5" /> },
                    { id: 'smudge', label: 'Smudge (U)', icon: <Fingerprint className="w-3.5 h-3.5" /> },
                    { id: 'clone', label: 'Clone (S)', icon: <Stamp className="w-3.5 h-3.5" /> },
                    { id: 'pen', label: 'Pen (P)', icon: <PenTool className="w-3.5 h-3.5" /> },
                    { id: 'bucket', label: 'Bucket (G)', icon: <PaintBucket className="w-3.5 h-3.5" /> },
                    { id: 'eyedropper', label: 'Eyedropper (I)', icon: <Pipette className="w-3.5 h-3.5" /> },
                    { id: 'hand', label: 'Hand (H)', icon: <Hand className="w-3.5 h-3.5" /> },
                    { id: 'zoom', label: 'Zoom (Z)', icon: <ZoomIn className="w-3.5 h-3.5" /> },
                  ].map(t => (
                    <button
                      key={t.id}
                      onClick={() => { setActiveTool(t.id as any); setIsTabletToolsOpen(false); }}
                      className={`p-2 rounded flex items-center gap-2 text-[10px] font-medium border transition-colors ${
                        activeTool === t.id
                          ? 'bg-[#3d7fb8] text-white border-[#5ea1da] shadow-xs'
                          : 'bg-[#353535] hover:bg-[#454545] text-[#ccc] border-[#4a4a4a]'
                      }`}
                    >
                      {t.icon}
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>

                <div className="pt-2 border-t border-[#444] flex items-center justify-between">
                  <span className="text-[10px] text-[#aaa]">Color:</span>
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-8 h-8 rounded border border-[#555] cursor-pointer bg-transparent"
                  />
                </div>
              </div>
            )}

            <button
              onClick={() => setIsTabletToolsOpen(o => !o)}
              className="w-13 h-13 rounded-full bg-[#3d7fb8] hover:bg-[#4a8ec9] text-white border-2 border-white shadow-2xl flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              title="Open Tablet Tools Carousel Palette"
            >
              <Paintbrush className="w-6 h-6" />
            </button>
          </div>
        ))}

        {/* Center Viewport Area (3D, 2D, or Split) */}
        <div
          ref={splitContainerRef}
          onPointerMove={handleSplitPointerMove}
          onPointerUp={handleSplitPointerUp}
          onPointerCancel={handleSplitPointerUp}
          className={"flex-1 flex overflow-hidden relative bg-[#242424] " + (isSplitDragging ? "cursor-col-resize" : "")}
        >
          {/* 3D Viewport */}
          {(viewMode === '3d' || viewMode === 'split') && (
            <div
              className="relative h-full min-w-0 overflow-hidden"
              style={{ flex: viewMode === 'split' ? '0 0 calc((100% - 8px) * ' + splitRatio + ')' : '1 1 0%' }}
            >
              <Viewport3D
                layers={layers}
                baseLayerSettings={baseLayerSettings}
                activeLayerId={activeLayerId}
                activeTool={activeTool}
                brush={activeBrush}
                modelKey={modelKey}
                customOBJText={customOBJText}
                shadingMode={shadingMode}
                materialProps={materialProps}
                undoBuffer={undoBuffer}
                onTextureUpdated={notifyTextureUpdated}
                onColorSampled={setPrimaryColor}
                isOrtho={isOrtho}
                onToggleOrtho={() => setIsOrtho(!isOrtho)}
                zoomFactor={zoomFactor}
                touchNavEnabled={touchNavEnabled}
                onToggleTouchNav={() => setTouchNavEnabled(t => !t)}
                compositeCanvas={compositeCanvas}
                textureVersion={textureVersion}
                showGizmo={showGizmo}
                viewLayout={viewLayout}
                onSelectViewLayout={setViewLayout}
                surfaceMode={surfaceMode}
                isSymmetryX={symmetryConfig.activeRealtimeMirror}
                selectionMask={selectionMask}
                symmetryConfig={symmetryConfig}
                bloomSettings={bloomSettings}
                onUpdateBloomSettings={(patch) => setBloomSettings(b => ({ ...b, ...patch }))}
                patternStampConfig={patternStampConfig}
                meshComponentVisibility={meshComponentVisibility}
                hiddenMeshComponents={hiddenMeshComponents}
                isolateSelectedGroupOnly={isolateSelectedGroupOnly}
                frameMeshComponentTrigger={frameMeshComponentTrigger}
                geometry={subdivisionPreviewGeometry && hiddenMeshComponents.length === 0 && !isolateSelectedGroupOnly ? subdivisionPreviewGeometry : activeGeometry}
                onGeometryUpdated={notifyTextureUpdated}
                activeUVChannel={activeUVChannel}
                uvGeometryVersion={uvGeometryVersion}
                isXRayBrushActive={isXRayBrushActive}
                onToggleXRayBrush={() => setIsXRayBrushActive(v => !v)}
                selectedVertices={xrayVertexSelection}
                onUpdateSelectedVertices={setXrayVertexSelection}
                gizmoStyle={preferences.gizmoStyle}
                gizmoSizePercent={preferences.gizmoSizePercent ?? 100}
                constantRefresh={preferences.constantRefresh}
                refreshRateMode={preferences.refreshRateMode}
                customRefreshRate={preferences.customRefreshRate}
                navSensitivity={preferences.navSensitivity}
                viewSnapTrigger={viewSnapTrigger}
                maskDiagnosticLayerId={maskDiagnosticLayerId}
                selectionFeedback={preferences.selectionFeedback || 'lighten'}
                onToggleSelectionFeedback={() => handleUpdatePreferences({ selectionFeedback: (preferences.selectionFeedback || 'lighten') === 'darken' ? 'lighten' : 'darken' })}
              />
            </div>
          )}

          {/* 2D UV Texture Map Viewport */}
          {(viewMode === '2d' || viewMode === 'split') && (
            <>
          {viewMode === 'split' && (
            <div
              role="separator"
              aria-label="Resize 3D and 2D viewports"
              aria-orientation="vertical"
              aria-valuemin={25}
              aria-valuemax={75}
              aria-valuenow={Math.round(splitRatio * 100)}
              tabIndex={0}
              onPointerDown={handleSplitPointerDown}
              onPointerUp={handleSplitPointerUp}
              onPointerCancel={handleSplitPointerUp}
              onLostPointerCapture={() => setIsSplitDragging(false)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowLeft') { event.preventDefault(); setSplitRatio(value => Math.max(0.25, value - 0.02)); }
                if (event.key === 'ArrowRight') { event.preventDefault(); setSplitRatio(value => Math.min(0.75, value + 0.02)); }
              }}
              className="relative z-30 h-full w-2 shrink-0 cursor-col-resize touch-none bg-[#383838] hover:bg-[#3d7fb8] focus:outline-none focus:ring-1 focus:ring-inset focus:ring-[#7dd3fc]"
              title="Drag to resize 3D / 2D viewports"
            >
              <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[#777]" />
            </div>
          )}
<div
              className="relative h-full min-w-0 overflow-hidden"
              style={{ flex: viewMode === 'split' ? '0 0 calc((100% - 8px) * ' + (1 - splitRatio) + ')' : '1 1 0%' }}
            >
              <Viewport2D
                layers={layers}
                activeLayerId={activeLayerId}
                activeTool={activeTool}
                brush={activeBrush}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                selectionMask={selectionMask}
                onUpdateSelectionMask={setSelectionMask}
                undoBuffer={undoBuffer}
                onTextureUpdated={notifyTextureUpdated}
                onColorSampled={setPrimaryColor}
                modelKey={modelKey}
                customOBJText={customOBJText}
                touchNavEnabled={touchNavEnabled}
                onToggleTouchNav={() => setTouchNavEnabled(t => !t)}
                patternStampConfig={patternStampConfig}
                geometry={activeGeometry}
                onGeometryUpdated={notifyUVGeometryUpdated}
                activeUVChannel={activeUVChannel}
                uvGeometryVersion={uvGeometryVersion}
                textureVersion={textureVersion}
                onSelectUVChannel={(channelId) => { setActiveUVChannel(channelId); setLayers(prev => prev.map(layer => layer.id === activeLayerId ? { ...layer, uvChannel: channelId } : layer)); setUvGeometryVersion(v => v + 1); notifyTextureUpdated(); }}
                selectedVertices={xrayVertexSelection}
                onRebakeTexture={handleRebakeTexture}
                onSeamlessUV={handleSeamlessUV}
              isSplitView={viewMode === 'split'}
                />
            </div>
            </>
          )}

          {/* Autodesk Sketchbook Pro & Maya Lagoon Radial Interface */}
          {isLagoonActive && (
            <LagoonMenu
              activeTool={activeTool}
              onSelectTool={setActiveTool}
              brush={activeBrush}
              onUpdateBrush={(patch) => setActiveBrush(b => ({ ...b, ...patch }))}
              primaryColor={primaryColor}
              secondaryColor={secondaryColor}
              onSelectPrimaryColor={setPrimaryColor}
              onSwapColors={swapColors}
              layers={layers}
              activeLayerId={activeLayerId}
              onSelectLayer={handleSelectLayer}
              onAddLayer={handleAddLayer}
              onToggleLayerVisibility={handleToggleVisibility}
              onNumpadKey={handleNumpadKey}
              onUndo={handleUndo}
              onRedo={handleRedo}
              canUndo={undoBuffer.canUndo()}
              canRedo={undoBuffer.canRedo()}
              onSaveProject={handleSaveXBlend}
              onExportOBJ={handleExportOBJ}
              onTriggerProjection={triggerProjectionScreenshot}
              onCloseLagoon={() => setIsLagoonActive(false)}
            />
          )}
        </div>

        {/* Tablet Mode Edge Trigger Button */}
        {preferences.tabletMode && !tabletDrawerOpen && (
          <button
            onClick={() => setTabletDrawerOpen(true)}
            className="fixed right-0 top-1/2 -translate-y-1/2 z-40 bg-[#2b2b2b] text-[#e0e0e0] border border-r-0 border-[#555] rounded-l px-1.5 py-4 shadow-xl flex flex-col items-center gap-1 hover:bg-[#383838] cursor-pointer text-[10px] font-mono tracking-widest transition-transform hover:-translate-x-0.5"
            title="Open N-Panel Dockers (Press N)"
          >
            <span className="text-[#3d7fb8] font-bold text-xs">◀</span>
            <span>P</span>
            <span>A</span>
            <span>N</span>
            <span>E</span>
            <span>L</span>
            <span>S</span>
          </button>
        )}

        {/* Right Dockable Workspace Panels (Autodesk Sketchbook / CS5 Fusion / Docker System) */}
        <div
          className={
            preferences.tabletMode
              ? `fixed right-0 top-9 bottom-6 w-80 bg-[#383838] border-l border-[#242424] flex flex-col overflow-y-auto z-50 shadow-2xl cs5-outset transition-transform duration-200 ${
                  tabletDrawerOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
                }`
              : 'w-72 bg-[#383838] border-l border-[#242424] flex flex-col overflow-y-auto shrink-0 z-30 cs5-outset'
          }
        >
          {preferences.tabletMode && (
            <div className="p-1.5 bg-[#252525] border-b border-[#444] flex items-center justify-between text-xs shrink-0">
              <span className="font-mono text-[#888] uppercase tracking-wider flex items-center gap-1.5 text-[11px]">
                <LayersIcon className="w-3.5 h-3.5 text-[#3d7fb8]" />
                <strong className="text-white">N-Panel Dockers</strong>
              </span>
              <button
                onClick={() => setTabletDrawerOpen(false)}
                className="px-2 py-0.5 bg-[#444] hover:bg-[#555] text-white rounded text-[10px] font-mono cursor-pointer flex items-center gap-1"
                title="Close N-Panel (N)"
              >
                <span>Close</span>
                <span className="text-[#aaa]">(N) ▶</span>
              </button>
            </div>
          )}

          {/* Docker Header Switcher: Grouped Dockers (Tabs) vs Expanded Panels (Stack) */}
          <div className="p-1.5 bg-[#2c2c2c] border-b border-[#444] flex items-center justify-between text-[10px]">
            <span className="font-mono text-[#888] uppercase tracking-wider flex items-center gap-1">
              <LayersIcon className="w-3 h-3 text-[#3d7fb8]" />
              Docker System
            </span>
            <button
              onClick={() => setUseDockerTabs(!useDockerTabs)}
              className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition-colors cursor-pointer ${
                useDockerTabs
                  ? 'bg-[#3d7fb8] text-white border-[#5ca2db]'
                  : 'bg-[#3a3a3a] text-[#bbb] border-[#555] hover:text-white'
              }`}
              title="Toggle Grouped Docker Tabs vs Expanded Stack"
            >
              {useDockerTabs ? 'Grouped Dockers (Tabs)' : 'Expanded Stack'}
            </button>
          </div>

          {useDockerTabs ? (
            <div className="flex flex-col gap-2 p-1">
              {/* Docker Group 1: Layers / Color / History */}
              <div className="border border-[#444] rounded overflow-hidden">
                <DockerGroup
                  id="docker_group_1"
                  tabs={[
                    {
                      id: 'layers',
                      title: 'Layers',
                      icon: <LayersIcon className="w-3 h-3 text-[#3d7fb8]" />,
                      content: (
                        <div className="h-64">
                          <LayersPanel
                            layers={layers}
                            onOpenBaseLayerSettings={() => setIsBaseLayerSettingsOpen(true)}
                            onResetBaseLayerSettings={resetBaseLayerSettings}
                            activeLayerId={activeLayerId}
                            onSelectLayer={handleSelectLayer}
                            onAddLayer={handleAddLayer}
                            onAddMatcapLayer={handleAddMatcapLayer}
                            onAddMaskLayer={handleAddMaskLayer}
                            onAddTearLayer={handleAddTearLayer}
                            onUpdateTearStackDepth={handleUpdateTearStackDepth}
                            onAddGroup={handleAddGroup}
                            onGroupSelectedLayers={handleGroupSelectedLayers}
                            groups={layers.filter(layer => layer.isGroup)}
                            onMoveSelectedLayersToGroup={handleMoveSelectedLayersToGroup}
                            onMergeSelectedLayers={handleMergeSelectedLayers}
                            onDeleteSelectedLayers={handleDeleteSelectedLayers}
                            onRenameGroup={handleRenameGroup}
                            onToggleGroupCollapse={handleToggleGroupCollapse}
                            maskEditLayerId={maskEditLayerId}
                            maskDiagnosticLayerId={maskDiagnosticLayerId}
                            onToggleMaskEdit={handleToggleMaskEdit}
                            onToggleMaskDiagnostic={handleToggleMaskDiagnostic}
                            onUpdateMaskMode={handleUpdateMaskMode}
                            maskEditLayerId={maskEditLayerId}
                      maskDiagnosticLayerId={maskDiagnosticLayerId}
                      onToggleMaskEdit={handleToggleMaskEdit}
                      onToggleMaskDiagnostic={handleToggleMaskDiagnostic}
                      onUpdateMaskMode={handleUpdateMaskMode}
                      onDeleteLayer={handleDeleteLayer}
                            onDuplicateLayer={handleDuplicateLayer}
                            onToggleVisibility={handleToggleVisibility}
                            onToggleLock={handleToggleLock}
                            onUpdateOpacity={handleUpdateOpacity}
                            onUpdateBlendMode={handleUpdateBlendMode}
                            onMoveLayer={handleMoveLayer}
                            onOpenExportDialog={handleOpenExportDialog}
                            onExportAlphaMaskDirect={handleExportAlphaMaskDirect}
                            onOpenGaussianBlur={() => setIsGaussianBlurOpen(true)}
                            onOpenStochasticScatter={() => setIsStochasticScatterOpen(true)}
                            onOpenStitchStudio={() => setIsStitchStudioOpen(true)}
                            onConvertToBump={handleConvertToBump}
                            onConvertToDisplacement={handleConvertToDisplacement}
                            onConvertToReflection={handleConvertToReflection}
                            onConvertToNormal={handleConvertToNormal}
                            onConvertToClipMask={handleConvertToClipMask}
                            onConvertToEmissive={handleConvertToEmissive}
                            onInvertLayerColor={handleInvertLayerColor}
                            onImportTexture={() => textureFileInputRef.current?.click()}
                            onBakeTextureFill={handleBakeTextureFill}
                      onRasterizeLayer={handleRasterizeLayer}
                            onRasterizeLayer={handleRasterizeLayer}
                            onOpenLayerSettings={(id) => {
                              setLayerSettingsTargetId(id);
                              setIsLayerSettingsOpen(true);
                            }}
                          />
                        </div>
                      ),
                    },
                    {
                      id: 'colorWheel',
                      title: 'Color',
                      icon: <Palette className="w-3 h-3 text-[#e5a038]" />,
                      content: (
                        <ColorWheelPanel
                          currentColor={primaryColor}
                          onChangeColor={setPrimaryColor}
                        />
                      ),
                    },
                    {
                      id: 'subdivision',
                      title: 'Subdivision',
                      icon: <LayersIcon className="w-3 h-3 text-[#3d7fb8]" />,
                      content: (
                        <SubdivisionPanel
                          settings={subdivisionSettings}
                          onChange={(patch) => setSubdivisionSettings(current => ({ ...current, ...patch }))}
                        />
                      ),
                    },
                  ].filter(tab => activePanels[tab.id])}
                  activeTabId={dockerGroup1Tab}
                  onSelectTab={setDockerGroup1Tab}
                  width={280}
                />
              </div>

              {/* Docker Group 2: Supervisor 3D Viewport Clone / Brushes / Numpad */}
              <div className="border border-[#444] rounded overflow-hidden">
                <DockerGroup
                  id="docker_group_2"
                  tabs={[
                    {
                      id: 'navigator',
                      title: '3D Viewport',
                      icon: <Compass className="w-3 h-3 text-[#f38ba8]" />,
                      content: (
                        <NavigatorPanel
                          modelKey={modelKey}
                          customOBJText={customOBJText}
                          compositeCanvas={compositeCanvas}
                          textureVersion={textureVersion}
                          materialProps={materialProps}
                          showGizmo={showGizmo}
                          onToggleGizmo={() => setShowGizmo(g => !g)}
                          surfaceMode={surfaceMode}
                          shadingMode={shadingMode}
                          meshComponentVisibility={meshComponentVisibility}
                          hiddenMeshComponents={hiddenMeshComponents}
                          isolateSelectedGroupOnly={isolateSelectedGroupOnly}
                        />
                      ),
                    },
                    {
                      id: 'meshParts',
                      title: 'Mesh Parts',
                      icon: <LayersIcon className="w-3 h-3 text-[#a6e3a1]" />,
                      content: (
                        <MeshPartsPanel parts={meshPartOptions} selectedPart={meshComponentVisibility} hiddenParts={hiddenMeshComponents} isolateSelected={isolateSelectedGroupOnly} onSelectPart={setMeshComponentVisibility} onTogglePartVisibility={toggleMeshPartVisibility} onToggleIsolate={setIsolateSelectedGroupOnly} onShowAll={showAllMeshParts} onFrameSelected={frameSelectedMeshPart} />
                      ),
                    },
                    {
                      id: 'brushes',
                      title: 'Brushes',
                      icon: <Paintbrush className="w-3 h-3 text-[#a6e3a1]" />,
                      content: (
                        <div className="h-72">
                          <BrushLibraryPanel
                            brushes={brushes}
                            activeBrush={activeBrush}
                            onSelectBrush={setActiveBrush}
                            onUpdateBrush={(patch) => setActiveBrush(b => ({ ...b, ...patch }))}
                            onOpenCarousel={() => setIsCarouselOpen(true)}
                          />
                        </div>
                      ),
                    },
                    {
                      id: 'assetGallery',
                      title: 'Asset Gallery',
                      icon: <ImageIcon className="w-3 h-3 text-[#89b4fa]" />,
                      content: (
                        <div className="h-72">
                          <AssetGalleryModule />
                        </div>
                      ),
                    },
                    {
                      id: 'symmetry',
                      title: 'Symmetry',
                      icon: <SplitSquareVertical className="w-3 h-3 text-[#3d7fb8]" />,
                      content: (
                        <div className="h-72">
                          <SymmetryPanel
                            config={symmetryConfig}
                            onChangeConfig={(patch) => setSymmetryConfig(c => ({ ...c, ...patch }))}
                            onSymmetrize={handleSymmetrize}
                            activeLayerName={layers.find(l => l.id === activeLayerId)?.name || 'Active Layer'}
                          />
                        </div>
                      ),
                    },
                    {
                      id: 'masking',
                      title: 'Mask',
                      icon: <SquareIcon className="w-3 h-3 text-[#f97316]" />,
                      content: (
                        <div className="h-72">
                          <MaskPanel
                            selectionMask={selectionMask}
                            onUpdateSelectionMask={setSelectionMask}
                            activeTool={activeTool}
                            onSelectTool={setActiveTool}
                            layers={layers}
                            activeLayerId={activeLayerId}
                            undoBuffer={undoBuffer}
                            onTextureUpdated={notifyTextureUpdated}
                            primaryColor={primaryColor}
                          />
                        </div>
                      ),
                    },
                  ].filter(tab => activePanels[tab.id])}
                  activeTabId={dockerGroup2Tab}
                  onSelectTab={setDockerGroup2Tab}
                  width={280}
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col">
              {/* Layers Panel */}
              {activePanels.layers && !panelFloating.layers && (
                <div className="border-b border-[#444] h-64 shrink-0">
                  <DockablePanelFrame
                    id="layers"
                    title="Layers"
                    icon={<LayersIcon className="w-3.5 h-3.5 text-[#3d7fb8]" />}
                    onClose={() => togglePanel('layers')}
                    onToggleFloat={() => togglePanelFloat('layers')}
                  >
                    <LayersPanel
                      layers={layers}
                      onOpenBaseLayerSettings={() => setIsBaseLayerSettingsOpen(true)}
                      onResetBaseLayerSettings={resetBaseLayerSettings}
                      activeLayerId={activeLayerId}
                      onSelectLayer={handleSelectLayer}
                      onAddLayer={handleAddLayer}
                      onAddGroup={handleAddGroup}
                      onGroupSelectedLayers={handleGroupSelectedLayers}
                      groups={layers.filter(layer => layer.isGroup)}
                      onMoveSelectedLayersToGroup={handleMoveSelectedLayersToGroup}
                      onMergeSelectedLayers={handleMergeSelectedLayers}
                            onDeleteSelectedLayers={handleDeleteSelectedLayers}
                            onRenameGroup={handleRenameGroup}
                      onToggleGroupCollapse={handleToggleGroupCollapse}
                      maskEditLayerId={maskEditLayerId}
                      maskDiagnosticLayerId={maskDiagnosticLayerId}
                      onToggleMaskEdit={handleToggleMaskEdit}
                      onToggleMaskDiagnostic={handleToggleMaskDiagnostic}
                      onUpdateMaskMode={handleUpdateMaskMode}
                      onDeleteLayer={handleDeleteLayer}
                      onDuplicateLayer={handleDuplicateLayer}
                      onToggleVisibility={handleToggleVisibility}
                      onToggleLock={handleToggleLock}
                      onUpdateOpacity={handleUpdateOpacity}
                      onUpdateBlendMode={handleUpdateBlendMode}
                      onMoveLayer={handleMoveLayer}
                      onOpenExportDialog={handleOpenExportDialog}
                      onExportAlphaMaskDirect={handleExportAlphaMaskDirect}
                      onOpenGaussianBlur={() => setIsGaussianBlurOpen(true)}
                      onOpenStochasticScatter={() => setIsStochasticScatterOpen(true)}
                      onOpenStitchStudio={() => setIsStitchStudioOpen(true)}
                      onConvertToBump={handleConvertToBump}
                      onConvertToDisplacement={handleConvertToDisplacement}
                      onConvertToReflection={handleConvertToReflection}
                      onConvertToNormal={handleConvertToNormal}
                      onConvertToClipMask={handleConvertToClipMask}
                      onConvertToEmissive={handleConvertToEmissive}
                      onInvertLayerColor={handleInvertLayerColor}
                      onImportTexture={() => textureFileInputRef.current?.click()}
                      onBakeTextureFill={handleBakeTextureFill}
                      onRasterizeLayer={handleRasterizeLayer}
                            onRasterizeLayer={handleRasterizeLayer}
                      onOpenLayerSettings={(id) => {
                        setLayerSettingsTargetId(id);
                        setIsLayerSettingsOpen(true);
                      }}
                    />
                  </DockablePanelFrame>
                </div>
              )}

              {/* Color Wheel Panel */}
              {activePanels.colorWheel && !panelFloating.colorWheel && (
                <div className="border-b border-[#444] shrink-0">
                  <DockablePanelFrame
                    id="colorWheel"
                    title="Color Wheel"
                    icon={<Palette className="w-3.5 h-3.5 text-[#e5a038]" />}
                    onClose={() => togglePanel('colorWheel')}
                    onToggleFloat={() => togglePanelFloat('colorWheel')}
                  >
                    <ColorWheelPanel
                      currentColor={primaryColor}
                      onChangeColor={setPrimaryColor}
                    />
                  </DockablePanelFrame>
                </div>
              )}

              {/* Dynamic Mesh Parts Inventory */}
              {activePanels.meshParts && (
                <div className="border-b border-[#444] shrink-0">
                  <DockablePanelFrame id="meshParts" title="Mesh Parts" icon={<LayersIcon className="w-3.5 h-3.5 text-[#a6e3a1]" />} onClose={() => togglePanel('meshParts')}>
                    <MeshPartsPanel parts={meshPartOptions} selectedPart={meshComponentVisibility} hiddenParts={hiddenMeshComponents} isolateSelected={isolateSelectedGroupOnly} onSelectPart={setMeshComponentVisibility} onTogglePartVisibility={toggleMeshPartVisibility} onToggleIsolate={setIsolateSelectedGroupOnly} onShowAll={showAllMeshParts} onFrameSelected={frameSelectedMeshPart} />
                  </DockablePanelFrame>
                </div>
              )}

              {/* Brush Library & Dynamics */}
              {activePanels.brushes && !panelFloating.brushes && (
                <div className="border-b border-[#444] h-72 shrink-0">
                  <DockablePanelFrame
                    id="brushes"
                    title="Brushes &amp; Dynamics"
                    icon={<Paintbrush className="w-3.5 h-3.5 text-[#a6e3a1]" />}
                    onClose={() => togglePanel('brushes')}
                    onToggleFloat={() => togglePanelFloat('brushes')}
                  >
                    <BrushLibraryPanel
                      brushes={brushes}
                      activeBrush={activeBrush}
                      onSelectBrush={setActiveBrush}
                      onUpdateBrush={(patch) => setActiveBrush(b => ({ ...b, ...patch }))}
                      onOpenCarousel={() => setIsCarouselOpen(true)}
                    />
                  </DockablePanelFrame>
                </div>
              )}

              {/* Supervisor 3D Viewport Clone Navigator */}
              {activePanels.navigator && !panelFloating.navigator && (
                <div className="border-b border-[#444] shrink-0">
                  <DockablePanelFrame
                    id="navigator"
                    title="3D Viewport"
                    icon={<Compass className="w-3.5 h-3.5 text-[#f38ba8]" />}
                    onClose={() => togglePanel('navigator')}
                    onToggleFloat={() => togglePanelFloat('navigator')}
                  >
                    <NavigatorPanel
                      modelKey={modelKey}
                      customOBJText={customOBJText}
                      compositeCanvas={compositeCanvas}
                      textureVersion={textureVersion}
                      materialProps={materialProps}
                      showGizmo={showGizmo}
                      onToggleGizmo={() => setShowGizmo(g => !g)}
                      surfaceMode={surfaceMode}
                      shadingMode={shadingMode}
                      meshComponentVisibility={meshComponentVisibility}
                      hiddenMeshComponents={hiddenMeshComponents}
                      isolateSelectedGroupOnly={isolateSelectedGroupOnly}
                    />
                  </DockablePanelFrame>
                </div>
              )}

              {/* Permanent Subdivision Docker — fixed beside the Colour docker */}
              {activePanels.subdivision && (
                <div className="border-b border-[#444] shrink-0">
                  <DockablePanelFrame
                    id="subdivision"
                    title="Subdivision Preview"
                    icon={<LayersIcon className="w-3.5 h-3.5 text-[#3d7fb8]" />}
                    onClose={() => togglePanel('subdivision')}
                  >
                    <SubdivisionPanel
                      settings={subdivisionSettings}
                      onChange={(patch) => setSubdivisionSettings(current => ({ ...current, ...patch }))}
                    />
                  </DockablePanelFrame>
                </div>
              )}

              {/* Symmetry & Symmetrize Panel */}
              {activePanels.symmetry && !panelFloating.symmetry && (
                <div className="border-b border-[#444] h-72 shrink-0">
                  <DockablePanelFrame
                    id="symmetry"
                    title="Symmetry &amp; Symmetrize Docker"
                    icon={<SplitSquareVertical className="w-3.5 h-3.5 text-[#3d7fb8]" />}
                    onClose={() => togglePanel('symmetry')}
                    onToggleFloat={() => togglePanelFloat('symmetry')}
                  >
                    <SymmetryPanel
                      config={symmetryConfig}
                      onChangeConfig={(patch) => setSymmetryConfig(c => ({ ...c, ...patch }))}
                      onSymmetrize={handleSymmetrize}
                      activeLayerName={layers.find(l => l.id === activeLayerId)?.name || 'Active Layer'}
                    />
                  </DockablePanelFrame>
                </div>
              )}

              {/* Mask Painting Panel */}
              {activePanels.masking && !panelFloating.masking && (
                <div className="border-b border-[#444] h-72 shrink-0">
                  <DockablePanelFrame
                    id="masking"
                    title="Mask Painting Docker"
                    icon={<SquareIcon className="w-3.5 h-3.5 text-[#f97316]" />}
                    onClose={() => togglePanel('masking')}
                    onToggleFloat={() => togglePanelFloat('masking')}
                  >
                    <MaskPanel
                      selectionMask={selectionMask}
                      onUpdateSelectionMask={setSelectionMask}
                      activeTool={activeTool}
                      onSelectTool={setActiveTool}
                      layers={layers}
                      activeLayerId={activeLayerId}
                      undoBuffer={undoBuffer}
                      onTextureUpdated={notifyTextureUpdated}
                      primaryColor={primaryColor}
                    />
                  </DockablePanelFrame>
                </div>
              )}
            </div>
                      )}
        </div>
      </div>

      {/* Floating Panels (Torn off into floating windows) */}
      {panelFloating.uvEditor && activePanels.uvEditor && (
        <DockablePanelFrame
          id="uvEditor"
          title="UV Editor"
          icon={<LayersIcon className="w-3.5 h-3.5 text-[#3d7fb8]" />}
          isFloating={true}
          initialPos={{ x: 140, y: 120 }}
          width={360}
          height={180}
          minWidth={280}
          minHeight={140}
          onClose={() => togglePanel('uvEditor')}
          onToggleFloat={() => togglePanelFloat('uvEditor')}
        >
          <div className="h-full bg-[#292929] text-[#c8c8c8] flex flex-col justify-center items-center gap-2 p-5 text-center">
            <strong className="text-sm text-[#eee]">Coming soon.</strong>
            <span className="text-xs text-[#999]">A full-screen UV desk for this mesh. Not in this build.</span>
          </div>
        </DockablePanelFrame>
      )}

      {panelFloating.symmetry && activePanels.symmetry && (
        <DockablePanelFrame
          id="symmetry"
          title="Symmetry &amp; Symmetrize Docker"
          icon={<SplitSquareVertical className="w-3.5 h-3.5 text-[#3d7fb8]" />}
          isFloating={true}
          initialPos={{ x: 260, y: 140 }}
          width={320}
          height={400}
          onClose={() => togglePanel('symmetry')}
          onToggleFloat={() => togglePanelFloat('symmetry')}
        >
          <SymmetryPanel
            config={symmetryConfig}
            onChangeConfig={(patch) => setSymmetryConfig(c => ({ ...c, ...patch }))}
            onSymmetrize={handleSymmetrize}
            activeLayerName={layers.find(l => l.id === activeLayerId)?.name || 'Active Layer'}
          />
        </DockablePanelFrame>
      )}

      {panelFloating.masking && activePanels.masking && (
        <DockablePanelFrame
          id="masking"
          title="Mask Painting Docker"
          icon={<SquareIcon className="w-3.5 h-3.5 text-[#f97316]" />}
          isFloating={true}
          initialPos={{ x: 300, y: 160 }}
          width={320}
          height={440}
          onClose={() => togglePanel('masking')}
          onToggleFloat={() => togglePanelFloat('masking')}
        >
          <MaskPanel
            selectionMask={selectionMask}
            onUpdateSelectionMask={setSelectionMask}
            activeTool={activeTool}
            onSelectTool={setActiveTool}
            layers={layers}
            activeLayerId={activeLayerId}
            undoBuffer={undoBuffer}
            onTextureUpdated={notifyTextureUpdated}
            primaryColor={primaryColor}
          />
        </DockablePanelFrame>
      )}

      {/* 4. Bottom Hardware & Deterministic Memory Status Bar */}
      <div className="h-6 bg-[#262626] border-t border-[#383838] px-3 flex items-center justify-between text-[10px] text-[#888] font-mono select-none z-40">
        <div className="flex items-center gap-3">
          <span className="text-[#a6e3a1]">● WEBGL VIEWPORT</span>
          <span className="text-[#89b4fa] font-bold">● WEBGL RENDERER ACTIVE</span>
          <span className="text-[#3d7fb8]">.XBLEND FORMAT (LINKED ASSETS DEFAULT)</span>
          <span className="text-[#4ade80] font-semibold">● STANDALONE OFFLINE</span>
          <button
            onClick={() => setTouchNavEnabled(t => !t)}
            className={`px-1.5 py-0.5 rounded text-[9px] font-mono border transition-colors cursor-pointer ${
              touchNavEnabled
                ? 'bg-[#3d7fb8] text-white border-[#5ca2db]'
                : 'bg-[#333] text-[#aaa] border-[#444] hover:text-white'
            }`}
            title="Toggle Android / Tablet Touch Navigation"
          >
            TOUCH NAV (ANDROID): {touchNavEnabled ? 'ENABLED' : 'DISABLED'}
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span>VICTORY UKPONG · OPEN SOURCE</span>
        </div>
      </div>

      {/* 5. Autodesk Sketchbook / Medibang Circular Carousel Widget */}
      <CircularCarousel
        isOpen={isCarouselOpen}
        onClose={() => setIsCarouselOpen(false)}
        brushes={brushes}
        activeBrush={activeBrush}
        onSelectBrush={setActiveBrush}
      />

      {/* Bump conversion dialog: grayscale image and editable Levels before conversion. */}
      <BumpLevelsDialog
        isOpen={bumpLevelsTargetId !== null}
        layer={layers.find(layer => layer.id === bumpLevelsTargetId)}
        mode={bumpLevelsMode}
        onClose={() => setBumpLevelsTargetId(null)}
        onApply={handleApplyBumpLevels}
      />

      {/* Selected-layer image filter dialog — destructive image operation, not brush pattern. */}
      <TextureFilterDialog
        isOpen={isTextureFilterOpen}
        activeLayer={layers.find(layer => layer.id === activeLayerId)}
        geometry={activeGeometry}
        activeUVChannel={activeUVChannel}
        uvGeometryVersion={uvGeometryVersion}
        meshParts={meshPartOptions}
        selectedMeshPart={meshComponentVisibility}
        defaultColor={primaryColor}
        initialKind={textureFilterInitialKind}
        autoHideOnBlur={preferences.autoHideFloatingDialogs !== false}
        onClose={() => setIsTextureFilterOpen(false)}
        onApply={handleApplyTextureFilter}
      />

      {/* 6. Triplanar Box Mapping Confirmation Dialog */}
      <TriplanarDialog
        isOpen={isTriplanarOpen}
        onClose={() => setIsTriplanarOpen(false)}
        onConfirm={handleConfirmTriplanar}
        defaultColor={primaryColor}
        externalTextures={externalAssets.filter(asset => asset.kind === 'texture')}
        onScanTextureFolder={handleScanExternalAssetFolder}
        isScanningTextures={isScanningExternalAssets}
      />

      {/* 6b. Gaussian Blur (Selected Layer Only) */}
      <GaussianBlurDialog
        isOpen={isGaussianBlurOpen}
        onClose={() => setIsGaussianBlurOpen(false)}
        activeLayer={layers.find(l => l.id === activeLayerId)}
        onApply={handleApplyGaussianBlur}
        onPreviewUpdate={notifyTextureUpdated}
      />

      {/* 6c. Stochastic Layer Scattering */}
      <StochasticScatterDialog
        isOpen={isStochasticScatterOpen}
        onClose={() => setIsStochasticScatterOpen(false)}
        activeLayer={layers.find(l => l.id === activeLayerId)}
        defaultColor={primaryColor}
        onApply={handleApplyStochasticScatter}
        onPreviewUpdate={notifyTextureUpdated}
      />

      {/* 6d. Jenny Stitch Studio (Topology Edge Stitching) */}
      <StitchStudioDialog
        isOpen={isStitchStudioOpen}
        onClose={() => setIsStitchStudioOpen(false)}
        activeLayer={layers.find(l => l.id === activeLayerId)}
        modelKey={modelKey}
        customOBJText={customOBJText}
        onApply={handleApplyStitchStudio}
        onPreviewUpdate={notifyTextureUpdated}
      />

      {/* 7. Screenshot Projection & External Editor Bridge Modal (Strict Nav Lock) */}
      <ProjectionModal
        isOpen={isProjectionModalOpen}
        screenshotUrl={projectionScreenshotUrl}
        onApplyReprojection={handleApplyReprojection}
        onCancel={handleCancelProjection}
      />

      {/* 8. About VUE 3D Canvas Modal with Victory Ukpong Signature */}
      <AboutModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
      />

      {/* 9. .xblend Project Settings & Asset Linking Modal */}
      <ProjectSettingsModal
        isOpen={isProjectSettingsOpen}
        onClose={() => setIsProjectSettingsOpen(false)}
        projectName={projectName}
        setProjectName={setProjectName}
        embed3DAssets={embed3DAssets}
        setEmbed3DAssets={setEmbed3DAssets}
        currentModel={{
          id: modelKey,
          name: modelKey.toUpperCase(),
          source: customOBJText ? 'file' : 'primitive',
          linked: !embed3DAssets,
          filePath: `/models/${modelKey}.obj`,
          fileSizeEstimate: embed3DAssets ? '2.45 MB' : '14.2 KB',
          vertexCount: 1240,
          triangleCount: 2480,
        }}
        onSaveXBlend={handleSaveXBlend}
        onLoadXBlend={handleLoadXBlend}
        onExportOBJ={handleExportOBJ}
        onImportCustomModel={handleImportCustomModel}
        onExportBundleZip={handleExportBundleZip}
        onAutoTextureModel={handleAutoTextureModel}
        onReimportUVs={handleReimportUVs}
        onRepairMesh={handleRepairArchitecturalMesh}
      />

      {/* 10. CorelDraw-Style Texture & Alpha Mask Export Dialog */}
      <ExportTextureDialog
        isOpen={exportDialogOpen}
        onClose={() => setExportDialogOpen(false)}
        layers={layers}
        selectedLayerId={exportDialogLayerId}
        defaultMode={exportDialogMode}
        activeUVChannel={activeUVChannel}
      />

      {/* 11. Undo & Redo Preferences Settings Modal */}
      <UndoSettingsDialog
        isOpen={isUndoSettingsOpen}
        onClose={() => setIsUndoSettingsOpen(false)}
        undoBuffer={undoBuffer}
        layerCount={layers.length}
      />

      {/* 12. Layer Material & PBR Settings Modal */}
      <BaseLayerSettingsDialog
        isOpen={isBaseLayerSettingsOpen}
        settings={baseLayerSettings}
        onChange={updateBaseLayerSettings}
        onSave={saveBaseLayerSettings}
        onReset={resetBaseLayerSettings}
        onClose={() => setIsBaseLayerSettingsOpen(false)}
      />

      <LayerSettingsModal
        isOpen={isLayerSettingsOpen}
        onClose={() => setIsLayerSettingsOpen(false)}
        layer={layers.find(l => l.id === (layerSettingsTargetId || activeLayerId)) || null}
        onSavePBR={handleSaveLayerPBR}
        onApplyMaskImage={handleApplyMaskImage}
        uvChannels={activeGeometry ? UVChannelManager.getChannels(activeGeometry) : []}
        onSetUVChannel={handleSetLayerUV}
        externalTextureAssets={externalAssets.filter(asset => asset.kind === 'texture')}
        onBrowseTextureLibrary={handleScanExternalAssetFolder}
        isScanningTextureLibrary={isScanningExternalAssets}
      />

      {/* 13. Pattern Stamp Tool Configuration Dialog */}
      <PatternStampDialog
        isOpen={isPatternStampDialogOpen}
        onClose={() => setIsPatternStampDialogOpen(false)}
        config={patternStampConfig}
        onChangeConfig={setPatternStampConfig}
        onStampAtCenter={handleStampDecalAtCenter}
      />

      {/* 14. Edge Wear & Cavity Ambient Occlusion Filter Dialog */}
      <EdgeWearDialog
        isOpen={isEdgeWearDialogOpen}
        onClose={() => setIsEdgeWearDialogOpen(false)}
        activeLayer={layers.find(l => l.id === activeLayerId)}
        onApply={handleApplyEdgeWear}
        onPreviewUpdate={notifyTextureUpdated}
      />

      {/* 15. FBX & glTF Multi-Channel Model Exporter Dialog */}
      <ExportModelDialog
        isOpen={isExportModelDialogOpen}
        onClose={() => setIsExportModelDialogOpen(false)}
        layers={layers}
        currentMesh={exportMesh}
        activeModelName={modelKey}
        activeUVChannel={activeUVChannel}
      />

      {/* 16. GPU Hardware & Diagnostics Modal */}
      <GpuDiagnosticsModal
        isOpen={isGpuDiagnosticsOpen}
        onClose={() => setIsGpuDiagnosticsOpen(false)}
      />

      {/* 17. Application Preferences & Hardware Diagnostics Modal */}
      <PreferencesModal
        isOpen={isPreferencesOpen}
        onClose={() => setIsPreferencesOpen(false)}
        preferences={preferences}
        onUpdatePreferences={handleUpdatePreferences}
      />

      {/* 18. Texture Import Modal */}
      <TextureAutoNodeModal
        isOpen={isTextureAutoNodeOpen}
        onClose={() => setIsTextureAutoNodeOpen(false)}
        imageDataUrl={stagedTextureUrl}
        imageFileName={stagedTextureName}
        onApply={handleApplyTextureAutoNode}
      />

      {/* Hidden file input for texture import */}
      <input
        ref={textureFileInputRef}
        type="file"
        accept="image/*"
        onChange={handleTextureFileSelected}
        className="hidden"
      />

    </div>
  );
}
