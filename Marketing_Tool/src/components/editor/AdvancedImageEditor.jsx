import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignHorizontalJustifyCenter,
  AlignLeft,
  AlignRight,
  AlignVerticalJustifyCenter,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bold,
  Circle as CircleIcon,
  Copy,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal,
  FlipVertical,
  Frame,
  Image as ImageIcon,
  Italic,
  Layers,
  LayoutGrid,
  Lock,
  Minus,
  Redo2,
  RotateCcw,
  Save,
  Settings,
  Share2,
  Square,
  Trash2,
  Triangle as TriangleIcon,
  Type,
  Underline,
  Undo2,
  Unlock,
  Upload,
  Wrench,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  Canvas,
  Circle,
  FabricImage,
  Gradient,
  IText,
  Line,
  Rect,
  Shadow,
  Triangle,
  cache,
  filters,
} from 'fabric';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import { FONT_GROUPS } from './fontOptions';

const CANVAS_PRESETS = [
  { label: '540 × 540 (1:1)', width: 540, height: 540 },
  { label: '540 × 675 (4:5)', width: 540, height: 675 },
  { label: '680 × 380 (Banner)', width: 680, height: 380 },
];

export default function AdvancedImageEditor({
  initialTemplate,
  templates = [],
  onBack,
  onSaveToLibrary,
  saving = false,
}) {
  const { user } = useAuth();
  const canvasElRef = useRef(null);
  const fabricRef = useRef(null);
  const historyRef = useRef([]);
  const historyIndexRef = useRef(-1);
  const isRestoringRef = useRef(false);

  const [railTab, setRailTab] = useState('templates');
  const [savedTitle, setSavedTitle] = useState(`${initialTemplate?.title || 'New Design'} (Custom)`);
  const [canvasSize, setCanvasSize] = useState(CANVAS_PRESETS[0]);
  const [zoom, setZoom] = useState(1);
  const [bgColor, setBgColor] = useState('#ffffff');

  const [selectedObj, setSelectedObj] = useState(null);
  const [layers, setLayers] = useState([]);
  const [objColor, setObjColor] = useState('#111827');
  const [objOpacity, setObjOpacity] = useState(1);
  const [fontSize, setFontSize] = useState(28);
  const [fontFamily, setFontFamily] = useState('Inter');

  const [libraryItems, setLibraryItems] = useState([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaNotice, setMediaNotice] = useState('');
  const [isDragOverCanvas, setIsDragOverCanvas] = useState(false);
  const [brokenThumbs, setBrokenThumbs] = useState({});
  const stageRef = useRef(null);

  // Advanced Frame Controls
  const [frameColor, setFrameColor] = useState('#5b6be1');
  const [frameWidth, setFrameWidth] = useState(14);
  const [frameRadius, setFrameRadius] = useState(0);
  const [frameStyle, setFrameStyle] = useState('solid'); // solid | dashed | double
  const [activeFramePreset, setActiveFramePreset] = useState('none');

  // Advanced Object Effects
  const [objShadow, setObjShadow] = useState('none'); // none | soft | hard | glow
  const [objRadius, setObjRadius] = useState(0);

  const [bizName, setBizName] = useState(user?.business_name || '');
  const [contactPerson, setContactPerson] = useState(user?.name || '');
  const [mobileNum, setMobileNum] = useState(user?.phone || '');

  const syncLayers = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const objs = canvas.getObjects().filter((o) => !o.customFrame);
    setLayers([...objs].reverse());
  }, []);

  const pushHistory = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas || isRestoringRef.current) return;
    const json = JSON.stringify(canvas.toJSON());
    const sliced = historyRef.current.slice(0, historyIndexRef.current + 1);
    sliced.push(json);
    if (sliced.length > 30) sliced.shift();
    historyRef.current = sliced;
    historyIndexRef.current = sliced.length - 1;
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(false);
    syncLayers();
  }, [syncLayers]);

  const loadTemplateOntoCanvas = useCallback(
    async (tpl) => {
      const canvas = fabricRef.current;
      if (!canvas || !tpl?.image_path) return;

      try {
        const img = await FabricImage.fromURL(tpl.image_path, { crossOrigin: 'anonymous' });
        const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
        img.set({
          left: canvas.width / 2,
          top: canvas.height / 2,
          originX: 'center',
          originY: 'center',
          scaleX: scale,
          scaleY: scale,
        });
        canvas.add(img);
        canvas.sendObjectToBack(img);
        canvas.setActiveObject(img);
        canvas.renderAll();
        pushHistory();
      } catch {
        // Ignore image load error
      }
    },
    [pushHistory]
  );

  useEffect(() => {
    const canvas = new Canvas(canvasElRef.current, {
      width: canvasSize.width,
      height: canvasSize.height,
      backgroundColor: '#ffffff',
      preserveObjectStacking: true,
    });
    fabricRef.current = canvas;

    const syncSelection = () => {
      const active = canvas.getActiveObject() || null;
      setSelectedObj(active);
      if (active) {
        setObjOpacity(active.opacity ?? 1);
        if (typeof active.fill === 'string') setObjColor(active.fill);
        if (active.type === 'i-text') {
          setFontSize(active.fontSize || 28);
          setFontFamily(active.fontFamily || 'Inter');
        }
      }
      syncLayers();
    };

    canvas.on('selection:created', syncSelection);
    canvas.on('selection:updated', syncSelection);
    canvas.on('selection:cleared', () => {
      setSelectedObj(null);
      syncLayers();
    });
    canvas.on('object:modified', pushHistory);
    canvas.on('object:added', () => {
      if (!isRestoringRef.current) pushHistory();
    });
    canvas.on('object:removed', () => {
      if (!isRestoringRef.current) pushHistory();
    });

    if (initialTemplate) {
      loadTemplateOntoCanvas(initialTemplate);
    } else {
      pushHistory();
    }

    return () => {
      canvas.dispose();
      fabricRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard shortcuts (Delete, Ctrl+Z, Ctrl+Y, Ctrl+D)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const canvas = fabricRef.current;
      const active = canvas?.getActiveObject();
      if (active?.isEditing) return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && active) {
        e.preventDefault();
        canvas.remove(active);
        canvas.discardActiveObject();
        canvas.renderAll();
        setSelectedObj(null);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && active) {
        e.preventDefault();
        handleDuplicate();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    apiRequest('/mt/library?content_type=image&include_media=1')
      .then((res) => setLibraryItems(res.items || []))
      .catch(() => {});
  }, []);

  const handleUndo = async () => {
    const canvas = fabricRef.current;
    if (!canvas || historyIndexRef.current <= 0) return;
    historyIndexRef.current -= 1;
    isRestoringRef.current = true;
    await canvas.loadFromJSON(JSON.parse(historyRef.current[historyIndexRef.current]));
    canvas.renderAll();
    isRestoringRef.current = false;
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
    syncLayers();
  };

  const handleRedo = async () => {
    const canvas = fabricRef.current;
    if (!canvas || historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current += 1;
    isRestoringRef.current = true;
    await canvas.loadFromJSON(JSON.parse(historyRef.current[historyIndexRef.current]));
    canvas.renderAll();
    isRestoringRef.current = false;
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
    syncLayers();
  };

  const handleResizeCanvas = (preset) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    setCanvasSize(preset);
    canvas.setDimensions({ width: preset.width, height: preset.height });
    if (activeFramePreset !== 'none' && frameWidth > 0) {
      renderFrameOnCanvas(canvas, frameColor, frameWidth, frameRadius, frameStyle);
    } else {
      canvas.clipPath = null;
    }
    canvas.renderAll();
    pushHistory();
  };

  const addText = (text, options = {}) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const obj = new IText(text, {
      left: canvas.width / 2,
      top: canvas.height / 2,
      originX: 'center',
      originY: 'center',
      fontFamily: options.fontFamily || 'Inter',
      fontSize: options.fontSize || 28,
      fontWeight: options.fontWeight || 'bold',
      fill: options.fill || '#111827',
    });
    canvas.add(obj);
    canvas.setActiveObject(obj);
    canvas.renderAll();
  };

  const addShape = (shapeType) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    let obj = null;
    if (shapeType === 'rect') {
      obj = new Rect({
        left: canvas.width / 2 - 70,
        top: canvas.height / 2 - 45,
        width: 140,
        height: 90,
        fill: '#5b6be1',
        rx: 8,
        ry: 8,
      });
    } else if (shapeType === 'circle') {
      obj = new Circle({
        left: canvas.width / 2 - 45,
        top: canvas.height / 2 - 45,
        radius: 45,
        fill: '#10b981',
      });
    } else if (shapeType === 'triangle') {
      obj = new Triangle({
        left: canvas.width / 2 - 45,
        top: canvas.height / 2 - 45,
        width: 90,
        height: 80,
        fill: '#f59e0b',
      });
    } else if (shapeType === 'line') {
      obj = new Line([60, canvas.height / 2, canvas.width - 60, canvas.height / 2], {
        stroke: '#111827',
        strokeWidth: 4,
      });
    }
    if (obj) {
      canvas.add(obj);
      canvas.setActiveObject(obj);
      canvas.renderAll();
    }
  };

  const addContactFooter = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const barHeight = 54;
    const rect = new Rect({
      left: 0,
      top: canvas.height - barHeight,
      width: canvas.width,
      height: barHeight,
      fill: '#141a23',
    });
    const label = [bizName, contactPerson, mobileNum].filter(Boolean).join('  |  ') || 'Your Business | Contact | +91 00000 00000';
    const txt = new IText(label, {
      left: canvas.width / 2,
      top: canvas.height - barHeight / 2,
      originX: 'center',
      originY: 'center',
      fontSize: 15,
      fontWeight: '600',
      fontFamily: 'Inter',
      fill: '#ffffff',
    });
    canvas.add(rect, txt);
    canvas.setActiveObject(txt);
    canvas.renderAll();
  };

  const renderFrameOnCanvas = (canvas, strokeColor, strokeWidth, radius = 0, style = 'solid') => {
    const existing = canvas.getObjects().filter((o) => o.customFrame);
    existing.forEach((o) => canvas.remove(o));

    if (!strokeWidth || strokeWidth <= 0 || strokeColor === 'transparent') {
      canvas.clipPath = null;
      return;
    }

    const w = Math.max(2, Math.min(36, Math.round(strokeWidth)));
    const r = Math.max(0, Math.min(48, Math.round(radius)));

    // Clip entire canvas smoothly when corner radius > 0 so corners never poke outside
    if (r > 0) {
      canvas.clipPath = new Rect({
        left: 0,
        top: 0,
        originX: 'left',
        originY: 'top',
        width: canvas.width,
        height: canvas.height,
        rx: r,
        ry: r,
        absolutePositioned: true,
      });
    } else {
      canvas.clipPath = null;
    }

    const baseProps = {
      fill: 'transparent',
      originX: 'left',
      originY: 'top',
      selectable: false,
      evented: false,
      strokeUniform: true,
      strokeLineJoin: 'round',
      customFrame: true,
    };

    if (style === 'double') {
      const outerW = Math.max(2, Math.round(w * 0.45));
      const gap = Math.max(4, Math.round(w * 0.4));
      const innerW = Math.max(2, Math.round(w * 0.28));

      const outerInset = outerW / 2;
      const outer = new Rect({
        ...baseProps,
        left: outerInset,
        top: outerInset,
        width: Math.max(10, canvas.width - outerW),
        height: Math.max(10, canvas.height - outerW),
        stroke: strokeColor,
        strokeWidth: outerW,
        rx: r > 0 ? Math.max(2, r - outerInset) : 0,
        ry: r > 0 ? Math.max(2, r - outerInset) : 0,
      });

      const innerOffset = outerW + gap + innerW / 2;
      const inner = new Rect({
        ...baseProps,
        left: innerOffset,
        top: innerOffset,
        width: Math.max(10, canvas.width - innerOffset * 2),
        height: Math.max(10, canvas.height - innerOffset * 2),
        stroke: strokeColor,
        strokeWidth: innerW,
        rx: r > 0 ? Math.max(0, r - innerOffset) : 0,
        ry: r > 0 ? Math.max(0, r - innerOffset) : 0,
      });

      canvas.add(outer, inner);
      canvas.bringObjectToFront(outer);
      canvas.bringObjectToFront(inner);
      return;
    }

    const dashedOffset = style === 'dashed' ? Math.max(6, Math.round(w * 0.8)) : 0;
    const inset = w / 2 + dashedOffset;
    const rect = new Rect({
      ...baseProps,
      left: inset,
      top: inset,
      width: Math.max(10, canvas.width - inset * 2),
      height: Math.max(10, canvas.height - inset * 2),
      stroke: strokeColor,
      strokeWidth: w,
      strokeDashArray: style === 'dashed' ? [w * 1.6, w * 1.1] : null,
      strokeLineCap: style === 'dashed' ? 'round' : 'butt',
      rx: r > 0 ? Math.max(0, r - inset) : 0,
      ry: r > 0 ? Math.max(0, r - inset) : 0,
    });

    canvas.add(rect);
    canvas.bringObjectToFront(rect);
  };

  const applyFrame = (strokeColor, strokeWidth, radius = 0, style = 'solid', presetKey = 'custom', skipHistory = false) => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    setActiveFramePreset(presetKey);
    if (strokeWidth > 0 && strokeColor !== 'transparent') {
      setFrameColor(strokeColor);
      setFrameWidth(strokeWidth);
      setFrameRadius(radius);
      setFrameStyle(style);
    }

    renderFrameOnCanvas(canvas, strokeColor, strokeWidth, radius, style);
    canvas.renderAll();
    if (!skipHistory) {
      pushHistory();
    }
  };

  const applyBgGradient = (c1, c2) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const grad = new Gradient({
      type: 'linear',
      coords: { x1: 0, y1: 0, x2: canvas.width, y2: canvas.height },
      colorStops: [
        { offset: 0, color: c1 },
        { offset: 1, color: c2 },
      ],
    });
    canvas.backgroundColor = grad;
    canvas.renderAll();
    pushHistory();
  };

  const applyObjectShadow = (preset) => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!active) return;
    setObjShadow(preset);
    if (preset === 'none') {
      active.set('shadow', null);
    } else if (preset === 'soft') {
      active.set('shadow', new Shadow({ color: 'rgba(15,23,42,0.32)', blur: 18, offsetX: 0, offsetY: 8 }));
    } else if (preset === 'hard') {
      active.set('shadow', new Shadow({ color: 'rgba(15,23,42,0.65)', blur: 0, offsetX: 5, offsetY: 5 }));
    } else if (preset === 'glow') {
      active.set('shadow', new Shadow({ color: active.fill || '#3b82f6', blur: 24, offsetX: 0, offsetY: 0 }));
    }
    canvas.renderAll();
    pushHistory();
  };

  const addPromoBadge = (label, bgHex, textHex = '#ffffff') => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const pill = new Rect({
      left: canvas.width / 2 - 58,
      top: canvas.height / 2 - 20,
      width: 116,
      height: 40,
      rx: 20,
      ry: 20,
      fill: bgHex,
      shadow: new Shadow({ color: 'rgba(15,23,42,0.22)', blur: 12, offsetY: 4 }),
    });
    const txt = new IText(label, {
      left: canvas.width / 2,
      top: canvas.height / 2,
      originX: 'center',
      originY: 'center',
      fontSize: 16,
      fontWeight: 'bold',
      fontFamily: 'Inter',
      fill: textHex,
    });
    canvas.add(pill, txt);
    canvas.setActiveObject(txt);
    canvas.renderAll();
    pushHistory();
  };

  const addImageUrlToCanvas = useCallback(async (url, dropX = null, dropY = null) => {
    const canvas = fabricRef.current;
    if (!canvas || !url) return;
    try {
      const img = await FabricImage.fromURL(url, { crossOrigin: 'anonymous' });
      const maxDim = Math.min(canvas.width, canvas.height) * 0.55;
      const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
      img.set({
        left: dropX !== null ? dropX : canvas.width / 2,
        top: dropY !== null ? dropY : canvas.height / 2,
        originX: 'center',
        originY: 'center',
        scaleX: scale,
        scaleY: scale,
      });
      canvas.add(img);
      canvas.setActiveObject(img);
      canvas.renderAll();
      pushHistory();
    } catch {
      // ignore unloadable cross-origin image
    }
  }, [pushHistory]);

  const handleUploadMedia = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploadingMedia(true);
    setMediaNotice('');

    const readAsDataUrl = (file) =>
      new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(file);
      });

    let addedCount = 0;
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue;
      const dataUrl = await readAsDataUrl(file);
      const baseTitle = file.name.replace(/\.[^.]+$/, '') || 'Uploaded Media';

      try {
        const res = await apiRequest('/mt/library', {
          method: 'POST',
          body: JSON.stringify({
            source_content_id: null,
            category_id: initialTemplate?.category_id ?? null,
            subcategory_id: initialTemplate?.subcategory_id ?? null,
            content_type: 'image',
            title: baseTitle,
            image_data: dataUrl,
            meta: { kind: 'media_asset' },
          }),
        });
        const savedItem = res.item || {
          id: `local-${Date.now()}-${Math.random()}`,
          title: baseTitle,
          image_path: dataUrl,
          isLocal: !res.item,
        };
        setLibraryItems((prev) => [savedItem, ...prev]);
        addedCount += 1;
      } catch {
        setLibraryItems((prev) => [
          {
            id: `local-${Date.now()}-${Math.random()}`,
            title: baseTitle,
            image_path: dataUrl,
            isLocal: true,
          },
          ...prev,
        ]);
        addedCount += 1;
      }
    }

    setUploadingMedia(false);
    if (addedCount > 0) {
      setRailTab('library');
      setMediaNotice(`${addedCount} image(s) added to Library! Click or drag onto canvas to use.`);
      setTimeout(() => setMediaNotice(''), 5000);
    }
  };

  const handleDeleteLibraryItem = async (item, e) => {
    e.stopPropagation();
    setLibraryItems((prev) => prev.filter((x) => x.id !== item.id));
    if (!item.isLocal && typeof item.id === 'number') {
      try {
        await apiRequest(`/mt/library/${item.id}`, { method: 'DELETE' });
      } catch {
        // ignore network error
      }
    }
  };

  const handleFitCanvas = () => {
    const stage = stageRef.current;
    if (!stage) return;
    const availW = Math.max(240, stage.clientWidth - 64);
    const availH = Math.max(240, stage.clientHeight - 108);
    const ratio = Math.min(availW / canvasSize.width, availH / canvasSize.height, 1);
    setZoom(Math.max(0.4, +ratio.toFixed(2)));
  };

  const handleCanvasDragOver = (e) => {
    e.preventDefault();
    if (!isDragOverCanvas) setIsDragOverCanvas(true);
  };

  const handleCanvasDragLeave = (e) => {
    if (e.currentTarget === e.target) {
      setIsDragOverCanvas(false);
    }
  };

  const handleCanvasDrop = async (e) => {
    e.preventDefault();
    setIsDragOverCanvas(false);
    const raw = e.dataTransfer.getData('application/x-studio-asset');
    if (!raw || !canvasElRef.current) return;
    try {
      const data = JSON.parse(raw);
      const rect = canvasElRef.current.getBoundingClientRect();
      const dropX = rect.width ? ((e.clientX - rect.left) / rect.width) * canvasSize.width : null;
      const dropY = rect.height ? ((e.clientY - rect.top) / rect.height) * canvasSize.height : null;
      if (data.url) {
        await addImageUrlToCanvas(data.url, dropX, dropY);
      }
    } catch {
      // ignore invalid drag payload
    }
  };

  const applyImageFilter = (type) => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!active || active.type !== 'image') return;
    active.filters = [];
    if (type === 'grayscale') active.filters.push(new filters.Grayscale());
    if (type === 'sepia') active.filters.push(new filters.Sepia());
    if (type === 'bright') active.filters.push(new filters.Brightness({ brightness: 0.16 }));
    if (type === 'contrast') active.filters.push(new filters.Contrast({ contrast: 0.24 }));
    if (type === 'invert') active.filters.push(new filters.Invert());
    if (type === 'blur') active.filters.push(new filters.Blur({ blur: 0.18 }));
    active.applyFilters();
    canvas.renderAll();
    pushHistory();
  };

  const ensureFontLoaded = useCallback((fontName, targetObj) => {
    if (!fontName || typeof document === 'undefined' || !document.fonts?.load) return;
    const size = targetObj?.fontSize || 28;
    const style = targetObj?.fontStyle === 'italic' ? 'italic ' : '';
    const weight = targetObj?.fontWeight || '400';

    Promise.allSettled([
      document.fonts.load(`${style}400 ${size}px "${fontName}"`),
      document.fonts.load(`${style}${weight} ${size}px "${fontName}"`),
    ]).then(() => {
      cache.clearFontCache(fontName);
      if (fabricRef.current && targetObj && targetObj.fontFamily === fontName) {
        targetObj.initDimensions();
        targetObj.setCoords();
        fabricRef.current.requestRenderAll();
      }
    });
  }, []);

  const updateSelectedProp = (prop, value) => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!active) return;
    active.set(prop, value);
    if (prop === 'fontFamily') {
      active.initDimensions();
      active.setCoords();
    }
    canvas.renderAll();
    pushHistory();
    if (prop === 'fontFamily') {
      ensureFontLoaded(value, active);
    }
  };

  const toggleTextStyle = (style) => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!active || active.type !== 'i-text') return;
    if (style === 'bold') {
      active.set('fontWeight', active.fontWeight === 'bold' ? 'normal' : 'bold');
    } else if (style === 'italic') {
      active.set('fontStyle', active.fontStyle === 'italic' ? 'normal' : 'italic');
    } else if (style === 'underline') {
      active.set('underline', !active.underline);
    }
    active.initDimensions();
    active.setCoords();
    canvas.renderAll();
    pushHistory();
    if (style === 'bold' || style === 'italic') {
      ensureFontLoaded(active.fontFamily, active);
    }
  };

  const alignObject = (axis) => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!active) return;
    if (axis === 'centerH') canvas.centerObjectH(active);
    if (axis === 'centerV') canvas.centerObjectV(active);
    active.setCoords();
    canvas.renderAll();
    pushHistory();
  };

  const handleDuplicate = async () => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!active) return;
    const cloned = await active.clone();
    cloned.set({ left: (active.left || 0) + 20, top: (active.top || 0) + 20 });
    canvas.add(cloned);
    canvas.setActiveObject(cloned);
    canvas.renderAll();
  };

  const handleDeleteSelected = () => {
    const canvas = fabricRef.current;
    const active = canvas?.getActiveObject();
    if (!active) return;
    canvas.remove(active);
    canvas.discardActiveObject();
    canvas.renderAll();
    setSelectedObj(null);
  };

  const exportDataUrl = (format = 'png') => {
    const canvas = fabricRef.current;
    if (!canvas) return '';
    canvas.discardActiveObject();
    canvas.renderAll();
    return canvas.toDataURL({ format, quality: 0.95, multiplier: 2 });
  };

  const handleDownload = (format = 'png') => {
    const dataUrl = exportDataUrl(format);
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = `${(savedTitle || 'design').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${format}`;
    link.href = dataUrl;
    link.click();
  };

  const handleSave = () => {
    const dataUrl = exportDataUrl('png');
    if (!dataUrl) return;
    onSaveToLibrary?.(savedTitle.trim() || initialTemplate?.title || 'Custom Design', dataUrl);
  };

  const describeLayer = (obj, idx) => {
    if (obj.type === 'i-text') return `Text: ${(obj.text || '').slice(0, 18)}`;
    if (obj.type === 'image') return `Image Layer #${idx + 1}`;
    return `Shape (${obj.type})`;
  };

  return (
    <div className="studio-shell">
      <div className="studio-topbar">
        <div className="studio-topbar-left">
          <button type="button" className="studio-back-btn" onClick={onBack}>
            <ArrowLeft size={14} />
            <span>Back</span>
          </button>

          <input
            type="text"
            className="studio-title-input"
            placeholder="Enter design title..."
            value={savedTitle}
            onChange={(e) => setSavedTitle(e.target.value)}
          />

          <button type="button" className="studio-back-btn" onClick={handleUndo} disabled={!canUndo} title="Undo (Ctrl+Z)">
            <Undo2 size={14} />
          </button>
          <button type="button" className="studio-back-btn" onClick={handleRedo} disabled={!canRedo} title="Redo (Ctrl+Y)">
            <Redo2 size={14} />
          </button>

          <span className="studio-size-badge">
            {canvasSize.width}×{canvasSize.height} px
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline"
            style={{ height: 34, background: '#fff' }}
            onClick={() =>
              window.open(`https://wa.me/?text=${encodeURIComponent(savedTitle)}`, '_blank', 'noopener,noreferrer')
            }
          >
            <Share2 size={14} />
            <span>Share as Image</span>
          </button>
          <button
            type="button"
            className="btn btn-outline"
            style={{ height: 34, background: '#fff' }}
            onClick={() => handleDownload('png')}
          >
            <Download size={14} />
            <span>Download PNG</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ height: 34 }}
            onClick={handleSave}
            disabled={saving}
          >
            <Save size={14} />
            <span>{saving ? 'Saving...' : 'Save to Template Library'}</span>
          </button>
        </div>
      </div>

      <div className="studio-body">
        <div className="studio-rail">
          {[
            { key: 'templates', label: 'Templates', icon: LayoutGrid },
            { key: 'library', label: 'Library', icon: ImageIcon },
            { key: 'text', label: 'Text', icon: Type },
            { key: 'media', label: 'Media', icon: Upload },
            { key: 'tools', label: 'Tools', icon: Wrench },
            { key: 'frames', label: 'Frames', icon: Frame },
            { key: 'layers', label: 'Layers', icon: Layers },
            { key: 'setting', label: 'Setting', icon: Settings },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                className={`studio-rail-btn ${railTab === item.key ? 'active' : ''}`}
                onClick={() => setRailTab(item.key)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="studio-panel">
          {railTab === 'templates' && (
            <>
              <div className="studio-panel-title">Post Media Templates</div>
              <p style={{ fontSize: 11.5, color: '#94a3b8', marginTop: -8, marginBottom: 12 }}>
                Click to load or drag any template onto the canvas.
              </p>
              <div className="studio-tool-grid">
                {templates
                  .filter((t) => t.content_type === 'image')
                  .map((tpl) => {
                    const isBroken = Boolean(brokenThumbs[`tpl-${tpl.id}`]);
                    return (
                      <div
                        key={tpl.id}
                        className="studio-lib-card"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            'application/x-studio-asset',
                            JSON.stringify({ url: tpl.image_path, title: tpl.title })
                          );
                        }}
                        onClick={() => loadTemplateOntoCanvas(tpl)}
                        title="Click to apply or drag onto canvas"
                      >
                        {isBroken ? (
                          <div className="studio-broken-thumb">
                            <ImageIcon size={18} />
                            <span>{tpl.title}</span>
                          </div>
                        ) : (
                          <img
                            src={tpl.image_path}
                            alt={tpl.title}
                            onError={() => setBrokenThumbs((prev) => ({ ...prev, [`tpl-${tpl.id}`]: true }))}
                            style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', display: 'block' }}
                          />
                        )}
                        <div className="studio-lib-caption">{tpl.title}</div>
                      </div>
                    );
                  })}
              </div>
            </>
          )}

          {railTab === 'library' && (
            <>
              <div className="studio-panel-title">
                <span>Your Media Library</span>
                <button
                  type="button"
                  className="studio-back-btn"
                  style={{ padding: '3px 8px', fontSize: 11 }}
                  onClick={() => setRailTab('media')}
                >
                  + Upload
                </button>
              </div>
              {mediaNotice && <div className="studio-toast">{mediaNotice}</div>}
              <p style={{ fontSize: 11.5, color: '#94a3b8', marginTop: -4, marginBottom: 12 }}>
                <strong>Drag onto canvas</strong> at any spot, or click to insert.
              </p>
              {libraryItems.length === 0 ? (
                <p style={{ fontSize: 12, color: '#94a3b8' }}>No media in your library yet. Click <strong>+ Upload</strong> to add images first.</p>
              ) : (
                <div className="studio-tool-grid">
                  {libraryItems.map((item) => {
                    const isBroken = Boolean(brokenThumbs[`lib-${item.id}`]);
                    return (
                      <div
                        key={item.id}
                        className="studio-lib-card"
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            'application/x-studio-asset',
                            JSON.stringify({ url: item.image_path, title: item.title })
                          );
                        }}
                        onClick={() => addImageUrlToCanvas(item.image_path)}
                        title="Drag onto canvas or click to add"
                      >
                        <button
                          type="button"
                          className="studio-lib-remove"
                          title="Remove from Library"
                          onClick={(e) => handleDeleteLibraryItem(item, e)}
                        >
                          <Trash2 size={11} />
                        </button>
                        {isBroken ? (
                          <div className="studio-broken-thumb">
                            <ImageIcon size={18} />
                            <span>{item.title}</span>
                          </div>
                        ) : (
                          <img
                            src={item.image_path}
                            alt={item.title}
                            onError={() => setBrokenThumbs((prev) => ({ ...prev, [`lib-${item.id}`]: true }))}
                            style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', display: 'block' }}
                          />
                        )}
                        <div className="studio-lib-caption">{item.title}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {railTab === 'text' && (
            <>
              <div className="studio-panel-title">Add &amp; Style Text</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => addText('Add a Heading', { fontSize: 34, fontWeight: 'bold' })}
                >
                  + Add Heading
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ background: '#0f141c', color: '#fff', borderColor: '#2d3748' }}
                  onClick={() => addText('Add a Subheading', { fontSize: 22, fontWeight: '600' })}
                >
                  + Add Subheading
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ background: '#0f141c', color: '#cbd5e1', borderColor: '#2d3748' }}
                  onClick={() => addText('Add body text here', { fontSize: 16, fontWeight: 'normal' })}
                >
                  + Add Body Text
                </button>
              </div>
              <p style={{ fontSize: 11.5, color: '#94a3b8', lineHeight: 1.5 }}>
                Shortcuts: Double-click text to edit · <strong>Ctrl+Z</strong> Undo · <strong>Ctrl+D</strong> Duplicate · <strong>Del</strong> Delete.
              </p>
            </>
          )}

          {railTab === 'media' && (
            <>
              <div className="studio-panel-title">Upload to Media Library</div>
              <p style={{ fontSize: 11.5, color: '#94a3b8', marginTop: -6, marginBottom: 12, lineHeight: 1.45 }}>
                Uploaded photos &amp; logos are saved into your <strong>Library</strong> first — then drag or click them onto the canvas anytime.
              </p>
              <label className="studio-upload-zone">
                <Upload size={22} color="#60a5fa" />
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>
                  {uploadingMedia ? 'Uploading to Library...' : 'Click to Upload Image(s)'}
                </span>
                <span style={{ fontSize: 11, color: '#94a3b8' }}>PNG, JPG, WEBP, SVG • Multi-select supported</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploadingMedia}
                  onChange={handleUploadMedia}
                  style={{ display: 'none' }}
                />
              </label>
              <button
                type="button"
                className="btn btn-outline"
                style={{ width: '100%', marginTop: 12, background: '#0f141c', color: '#e2e8f0', borderColor: '#2d3748' }}
                onClick={() => setRailTab('library')}
              >
                <ImageIcon size={14} />
                <span>Open Media Library ({libraryItems.length})</span>
              </button>
            </>
          )}

          {railTab === 'tools' && (
            <>
              <div className="studio-panel-title">Shapes &amp; Contact Bar</div>
              <div className="studio-tool-grid" style={{ marginBottom: 18 }}>
                <button type="button" className="studio-tool-card" onClick={() => addShape('rect')}>
                  <Square size={18} />
                  <span>Rectangle</span>
                </button>
                <button type="button" className="studio-tool-card" onClick={() => addShape('circle')}>
                  <CircleIcon size={18} />
                  <span>Circle</span>
                </button>
                <button type="button" className="studio-tool-card" onClick={() => addShape('triangle')}>
                  <TriangleIcon size={18} />
                  <span>Triangle</span>
                </button>
                <button type="button" className="studio-tool-card" onClick={() => addShape('line')}>
                  <Minus size={18} />
                  <span>Line</span>
                </button>
              </div>

              <div className="studio-panel-title" style={{ marginTop: 18 }}>Quick Promo Badges</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 18 }}>
                <button type="button" className="studio-badge-chip" style={{ background: '#dc2626' }} onClick={() => addPromoBadge('SALE', '#dc2626')}>SALE</button>
                <button type="button" className="studio-badge-chip" style={{ background: '#2563eb' }} onClick={() => addPromoBadge('NEW', '#2563eb')}>NEW</button>
                <button type="button" className="studio-badge-chip" style={{ background: '#d97706' }} onClick={() => addPromoBadge('50% OFF', '#d97706')}>50% OFF</button>
                <button type="button" className="studio-badge-chip" style={{ background: '#059669' }} onClick={() => addPromoBadge('LIMITED', '#059669')}>LIMITED</button>
              </div>

              <div className="studio-panel-title">Selected Object Effects</div>
              <div className="studio-tool-grid" style={{ marginBottom: 18 }}>
                {[
                  { k: 'none', label: 'No Shadow' },
                  { k: 'soft', label: 'Soft Shadow' },
                  { k: 'hard', label: 'Hard Shadow' },
                  { k: 'glow', label: 'Glow Effect' },
                ].map((s) => (
                  <button
                    key={s.k}
                    type="button"
                    className={`studio-tool-card ${objShadow === s.k ? 'active' : ''}`}
                    style={{ padding: '9px 6px', fontSize: 11.5 }}
                    onClick={() => applyObjectShadow(s.k)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div className="studio-panel-title">Add Contact Footer</div>
              <div className="form-group">
                <label className="form-label">Business Name</label>
                <input className="form-input" placeholder="e.g. Sargi Boutique" value={bizName} onChange={(e) => setBizName(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Person</label>
                <input className="form-input" placeholder="e.g. Abhay" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Mobile Number</label>
                <input className="form-input" placeholder="e.g. +91 84399 92660" value={mobileNum} onChange={(e) => setMobileNum(e.target.value)} />
              </div>
              <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={addContactFooter}>
                + Insert Contact Strip
              </button>
            </>
          )}

          {railTab === 'frames' && (
            <>
              <div className="studio-panel-title">Border Frames</div>
              <div className="studio-tool-grid" style={{ marginBottom: 16 }}>
                {[
                  { key: 'none', label: 'None', color: 'transparent', w: 0, r: 0, style: 'solid', preview: '2px dashed #475569' },
                  { key: 'white', label: 'Clean White', color: '#ffffff', w: 16, r: 0, style: 'solid', preview: '5px solid #ffffff' },
                  { key: 'indigo', label: 'Indigo Brand', color: '#5b6be1', w: 14, r: 10, style: 'solid', preview: '5px solid #5b6be1' },
                  { key: 'gold', label: 'Gold Luxury', color: '#d97706', w: 14, r: 0, style: 'double', preview: '5px double #f59e0b' },
                  { key: 'dark', label: 'Dark Classic', color: '#0f172a', w: 18, r: 0, style: 'solid', preview: '5px solid #334155' },
                  { key: 'dashed', label: 'Dashed Promo', color: '#ec4899', w: 8, r: 14, style: 'dashed', preview: '3px dashed #ec4899' },
                  { key: 'emerald', label: 'Emerald Soft', color: '#10b981', w: 12, r: 24, style: 'solid', preview: '4px solid #10b981' },
                  { key: 'double-blue', label: 'Double Navy', color: '#1d4ed8', w: 12, r: 8, style: 'double', preview: '5px double #3b82f6' },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    className={`studio-frame-card ${activeFramePreset === f.key ? 'active' : ''}`}
                    onClick={() => applyFrame(f.color, f.w, f.r, f.style, f.key)}
                  >
                    <span
                      className="studio-frame-preview"
                      style={{
                        border: f.preview,
                        borderRadius: Math.min(10, Math.round(f.r / 2.2)),
                      }}
                    />
                    <span>{f.label}</span>
                  </button>
                ))}
              </div>

              <div className="studio-panel-title" style={{ marginTop: 6 }}>Customize Frame</div>
              <div className="form-group">
                <label className="form-label">Frame Color</label>
                <input
                  type="color"
                  className="form-input"
                  value={frameColor}
                  onChange={(e) => applyFrame(e.target.value, frameWidth || 12, frameRadius, frameStyle, 'custom')}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Thickness: {frameWidth}px</label>
                <input
                  type="range"
                  min="4"
                  max="36"
                  value={frameWidth}
                  onChange={(e) => applyFrame(frameColor, Number(e.target.value), frameRadius, frameStyle, 'custom', true)}
                  onMouseUp={() => pushHistory()}
                  onTouchEnd={() => pushHistory()}
                  style={{ width: '100%' }}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Corner Radius: {frameRadius}px</label>
                <input
                  type="range"
                  min="0"
                  max="48"
                  value={frameRadius}
                  onChange={(e) => applyFrame(frameColor, frameWidth || 12, Number(e.target.value), frameStyle, 'custom', true)}
                  onMouseUp={() => pushHistory()}
                  onTouchEnd={() => pushHistory()}
                  style={{ width: '100%' }}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Line Style</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                  {['solid', 'dashed', 'double'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`studio-tool-card ${frameStyle === st ? 'active' : ''}`}
                      style={{ padding: '7px 4px', fontSize: 11, textTransform: 'capitalize' }}
                      onClick={() => applyFrame(frameColor, frameWidth || 12, frameRadius, st, 'custom')}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {railTab === 'layers' && (
            <>
              <div className="studio-panel-title">Layers ({layers.length})</div>
              {layers.length === 0 ? (
                <p style={{ fontSize: 12, color: '#94a3b8' }}>Canvas is empty.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {layers.map((obj, idx) => (
                    <div
                      key={idx}
                      onClick={() => {
                        fabricRef.current?.setActiveObject(obj);
                        fabricRef.current?.renderAll();
                        setSelectedObj(obj);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                        padding: '8px 10px',
                        borderRadius: 6,
                        background: selectedObj === obj ? 'rgba(91, 107, 225, 0.25)' : '#0f141c',
                        border: `1px solid ${selectedObj === obj ? 'var(--primary)' : '#2a3444'}`,
                        fontSize: 12,
                        cursor: 'pointer',
                      }}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {describeLayer(obj, idx)}
                      </span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            obj.set('visible', !obj.visible);
                            fabricRef.current?.renderAll();
                            syncLayers();
                          }}
                          style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 2 }}
                          title="Toggle Visibility"
                        >
                          {obj.visible === false ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const locked = !obj.lockMovementX;
                            obj.set({
                              lockMovementX: locked,
                              lockMovementY: locked,
                              selectable: !locked,
                            });
                            fabricRef.current?.renderAll();
                            syncLayers();
                          }}
                          style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 2 }}
                          title="Lock / Unlock"
                        >
                          {obj.lockMovementX ? <Lock size={13} /> : <Unlock size={13} />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {railTab === 'setting' && (
            <>
              <div className="studio-panel-title">Canvas &amp; Image Filters</div>
              <div className="form-group">
                <label className="form-label">Canvas Size</label>
                <select
                  className="form-select"
                  value={`${canvasSize.width}x${canvasSize.height}`}
                  onChange={(e) => {
                    const found = CANVAS_PRESETS.find((p) => `${p.width}x${p.height}` === e.target.value);
                    if (found) handleResizeCanvas(found);
                  }}
                >
                  <option value="" disabled>Select canvas size</option>
                  {CANVAS_PRESETS.map((p) => (
                    <option key={p.label} value={`${p.width}x${p.height}`}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Background Color</label>
                <input
                  type="color"
                  className="form-input"
                  value={bgColor}
                  onChange={(e) => {
                    setBgColor(e.target.value);
                    if (fabricRef.current) {
                      fabricRef.current.backgroundColor = e.target.value;
                      fabricRef.current.renderAll();
                      pushHistory();
                    }
                  }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Gradient Backgrounds</label>
                <div className="studio-grad-grid">
                  {[
                    ['#2563eb', '#7c3aed'],
                    ['#0f172a', '#1e3a8a'],
                    ['#f97316', '#ec4899'],
                    ['#059669', '#0d9488'],
                    ['#111827', '#b45309'],
                    ['#eef2ff', '#fce7f3'],
                  ].map(([c1, c2]) => (
                    <button
                      key={`${c1}-${c2}`}
                      type="button"
                      className="studio-grad-swatch"
                      style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}
                      onClick={() => applyBgGradient(c1, c2)}
                      title={`Apply gradient ${c1} → ${c2}`}
                    />
                  ))}
                </div>
              </div>

              <div className="studio-panel-title" style={{ marginTop: 16 }}>Selected Image Filter</div>
              <div className="studio-tool-grid" style={{ marginBottom: 14 }}>
                <button type="button" className="studio-tool-card" onClick={() => applyImageFilter('none')}>Normal</button>
                <button type="button" className="studio-tool-card" onClick={() => applyImageFilter('bright')}>Brighten</button>
                <button type="button" className="studio-tool-card" onClick={() => applyImageFilter('contrast')}>Contrast</button>
                <button type="button" className="studio-tool-card" onClick={() => applyImageFilter('grayscale')}>Grayscale</button>
                <button type="button" className="studio-tool-card" onClick={() => applyImageFilter('sepia')}>Sepia</button>
                <button type="button" className="studio-tool-card" onClick={() => applyImageFilter('invert')}>Invert</button>
                <button type="button" className="studio-tool-card" onClick={() => applyImageFilter('blur')}>Soft Blur</button>
              </div>

              <button
                type="button"
                className="btn btn-outline"
                style={{ width: '100%', marginBottom: 8, background: '#0f141c', color: '#fff', borderColor: '#2d3748' }}
                onClick={() => handleDownload('jpeg')}
              >
                <Download size={14} />
                <span>Export as JPG</span>
              </button>

              <button
                type="button"
                className="btn btn-ghost"
                style={{ width: '100%', background: '#0f141c', color: '#f87171', borderColor: '#3f2229' }}
                onClick={() => {
                  if (fabricRef.current) {
                    fabricRef.current.clear();
                    fabricRef.current.backgroundColor = '#ffffff';
                    fabricRef.current.renderAll();
                    pushHistory();
                  }
                }}
              >
                <RotateCcw size={14} />
                <span>Clear Canvas</span>
              </button>
            </>
          )}
        </div>

        <div className="studio-workspace">
          <div className="studio-object-toolbar">
            {selectedObj ? (
              <>
                {selectedObj.type === 'i-text' && (
                  <>
                    <select
                      className="form-select"
                      style={{ height: 28, width: 158, fontSize: 12, padding: '0 6px' }}
                      value={fontFamily}
                      onChange={(e) => {
                        setFontFamily(e.target.value);
                        updateSelectedProp('fontFamily', e.target.value);
                      }}
                    >
                      <option value="" disabled>Font</option>
                      {FONT_GROUPS.map((group) => (
                        <optgroup key={group.label} label={group.label}>
                          {group.fonts.map((font) => (
                            <option
                              key={font.value}
                              value={font.value}
                              style={{ fontFamily: font.value }}
                            >
                              {font.label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    <input
                      type="number"
                      className="form-input"
                      placeholder="Size"
                      style={{ height: 28, width: 58, fontSize: 12, padding: '0 6px' }}
                      value={fontSize}
                      onChange={(e) => {
                        const sz = Number(e.target.value || 16);
                        setFontSize(sz);
                        updateSelectedProp('fontSize', sz);
                      }}
                    />
                    <button type="button" className="studio-obj-btn" onClick={() => toggleTextStyle('bold')} title="Bold">
                      <Bold size={13} />
                    </button>
                    <button type="button" className="studio-obj-btn" onClick={() => toggleTextStyle('italic')} title="Italic">
                      <Italic size={13} />
                    </button>
                    <button type="button" className="studio-obj-btn" onClick={() => toggleTextStyle('underline')} title="Underline">
                      <Underline size={13} />
                    </button>
                    <button type="button" className="studio-obj-btn" onClick={() => updateSelectedProp('textAlign', 'left')} title="Align Text Left">
                      <AlignLeft size={13} />
                    </button>
                    <button type="button" className="studio-obj-btn" onClick={() => updateSelectedProp('textAlign', 'center')} title="Align Text Center">
                      <AlignCenter size={13} />
                    </button>
                    <button type="button" className="studio-obj-btn" onClick={() => updateSelectedProp('textAlign', 'right')} title="Align Text Right">
                      <AlignRight size={13} />
                    </button>
                  </>
                )}

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                  <span>Color</span>
                  <input
                    type="color"
                    value={objColor}
                    onChange={(e) => {
                      setObjColor(e.target.value);
                      updateSelectedProp('fill', e.target.value);
                    }}
                    style={{ width: 24, height: 24, border: 'none', background: 'none', cursor: 'pointer' }}
                  />
                </label>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                  <span>Opacity</span>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={objOpacity}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setObjOpacity(val);
                      updateSelectedProp('opacity', val);
                    }}
                    style={{ width: 64 }}
                  />
                </label>

                <button type="button" className="studio-obj-btn" onClick={() => alignObject('centerH')} title="Center Horizontally">
                  <AlignHorizontalJustifyCenter size={13} />
                </button>
                <button type="button" className="studio-obj-btn" onClick={() => alignObject('centerV')} title="Center Vertically">
                  <AlignVerticalJustifyCenter size={13} />
                </button>
                <button
                  type="button"
                  className="studio-obj-btn"
                  onClick={() => {
                    const nextAngle = ((selectedObj.angle || 0) + 90) % 360;
                    updateSelectedProp('angle', nextAngle);
                  }}
                  title="Rotate 90°"
                >
                  <RotateCcw size={13} style={{ transform: 'scaleX(-1)' }} />
                </button>
                {selectedObj.type === 'rect' && (
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    <span>R</span>
                    <input
                      type="range"
                      min="0"
                      max="60"
                      value={objRadius}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setObjRadius(val);
                        updateSelectedProp('rx', val);
                        updateSelectedProp('ry', val);
                      }}
                      style={{ width: 48 }}
                      title="Corner Radius"
                    />
                  </label>
                )}
                <button type="button" className="studio-obj-btn" onClick={() => updateSelectedProp('flipX', !selectedObj.flipX)} title="Flip Horizontal">
                  <FlipHorizontal size={13} />
                </button>
                <button type="button" className="studio-obj-btn" onClick={() => updateSelectedProp('flipY', !selectedObj.flipY)} title="Flip Vertical">
                  <FlipVertical size={13} />
                </button>
                <button
                  type="button"
                  className="studio-obj-btn"
                  onClick={() => {
                    fabricRef.current?.bringObjectForward(selectedObj);
                    fabricRef.current?.renderAll();
                    syncLayers();
                  }}
                  title="Bring Forward"
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  className="studio-obj-btn"
                  onClick={() => {
                    fabricRef.current?.sendObjectBackwards(selectedObj);
                    fabricRef.current?.renderAll();
                    syncLayers();
                  }}
                  title="Send Backward"
                >
                  <ArrowDown size={13} />
                </button>
                <button type="button" className="studio-obj-btn" onClick={handleDuplicate} title="Duplicate (Ctrl+D)">
                  <Copy size={13} />
                </button>
                <button type="button" className="studio-obj-btn danger" onClick={handleDeleteSelected} title="Delete">
                  <Trash2 size={13} />
                </button>
              </>
            ) : (
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Click any element on the canvas to move, resize, rotate, flip, align, or double-click text to edit.
              </span>
            )}
          </div>

          <div
            ref={stageRef}
            className={`studio-canvas-stage ${isDragOverCanvas ? 'drag-over' : ''}`}
            onDragOver={handleCanvasDragOver}
            onDragLeave={handleCanvasDragLeave}
            onDrop={handleCanvasDrop}
          >
            {isDragOverCanvas && (
              <div className="studio-drop-overlay">Drop image here to place on canvas</div>
            )}
            <div
              className="studio-canvas-frame"
              style={{
                width: canvasSize.width,
                height: canvasSize.height,
                transform: `scale(${zoom})`,
                marginBottom: zoom > 1 ? Math.round(canvasSize.height * (zoom - 1)) : 0,
              }}
            >
              <canvas ref={canvasElRef} />
            </div>

            <div className="studio-zoom-bar">
              <button
                type="button"
                className="header-icon-btn"
                style={{ width: 24, height: 24 }}
                onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.1).toFixed(2)))}
                title="Zoom Out"
              >
                <ZoomOut size={14} />
              </button>
              <span style={{ minWidth: 38, textAlign: 'center' }}>{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                className="header-icon-btn"
                style={{ width: 24, height: 24 }}
                onClick={() => setZoom((z) => Math.min(1.8, +(z + 0.1).toFixed(2)))}
                title="Zoom In"
              >
                <ZoomIn size={14} />
              </button>
              <button
                type="button"
                className="studio-obj-btn"
                style={{ height: 24, padding: '0 8px', fontSize: 11 }}
                onClick={handleFitCanvas}
                title="Fit canvas to screen"
              >
                Fit
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
