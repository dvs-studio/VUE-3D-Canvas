/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * VUE 3D Canvas - Normalized Undo & Redo History Manager
 * Created by Victory Ukpong
 * 
 * Normalized runtime undo/redo stack (up to 30 states) for smooth in-session editing,
 * with strict 3-state ring buffer extraction dedicated specifically for .xblend project saving.
 */

import { Layer, UndoSnapshot } from './types';
import { WasmMemoryEngine } from './wasmMemoryEngine';

export class UndoRingBuffer {
  public static readonly DEFAULT_RUNTIME_STATES = 30; // Default history depth
  public static readonly XBLEND_SAVE_STATES = 3;  // Strict 3-state budget for .xblend saving

  private maxStates = 30;
  private stack: UndoSnapshot[] = [];
  private currentIndex = -1;
  private listeners: (() => void)[] = [];

  constructor(initialMaxStates = 30) {
    this.maxStates = initialMaxStates;
    this.reset();
  }

  public getMaxStates(): number {
    return this.maxStates;
  }

  public setMaxStates(newMax: number) {
    const memory = WasmMemoryEngine.getInstance();
    this.maxStates = Math.max(3, Math.min(120, Math.round(newMax)));

    while (this.stack.length > this.maxStates) {
      const oldest = this.stack.shift();
      if (oldest) {
        oldest.layerData.forEach(ld => {
          memory.unregisterBuffer(ld.imageData.data.byteLength);
        });
      }
      this.currentIndex = Math.max(0, this.currentIndex - 1);
    }
    this.notify();
  }

  public subscribe(fn: () => void) {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter(l => l !== fn);
    };
  }

  private notify() {
    this.listeners.forEach(fn => fn());
  }

  public reset() {
    this.stack = [];
    this.currentIndex = -1;
    this.notify();
  }

  /**
   * Pushes a new state onto the normalized undo history stack.
   */
  public pushState(description: string, layers: Layer[]) {
    const memory = WasmMemoryEngine.getInstance();

    // If we branched by undoing earlier, truncate future states
    if (this.currentIndex < this.stack.length - 1) {
      const discarded = this.stack.slice(this.currentIndex + 1);
      discarded.forEach(snap => {
        snap.layerData.forEach(ld => {
          memory.unregisterBuffer(ld.imageData.data.byteLength);
        });
      });
      this.stack = this.stack.slice(0, this.currentIndex + 1);
    }

    // Capture layer snapshots
    const layerData = layers.map(layer => {
      const w = layer.canvas.width;
      const h = layer.canvas.height;
      const originalData = layer.ctx.getImageData(0, 0, w, h);

      // Clone pixel data
      const copyData = layer.ctx.createImageData(w, h);
      copyData.data.set(originalData.data);

      memory.registerBuffer(copyData.data.byteLength);

      return {
        id: layer.id,
        imageData: copyData,
        canvasWidth: w,
        canvasHeight: h,
        visible: layer.visible,
        opacity: layer.opacity,
        blendMode: layer.blendMode,
        locked: layer.locked,
        groupId: layer.groupId,
        isGroup: layer.isGroup,
        collapsed: layer.collapsed,
        uvChannel: layer.uvChannel,
        tearStackDepth: layer.tearStackDepth,
        isBaseLayer: layer.isBaseLayer,
        name: layer.name,
        channel: layer.channel,
        layerRole: layer.layerRole,
        isTextureFill: layer.isTextureFill,
        textureFillConfig: layer.textureFillConfig,
        maskTargetLayerId: layer.maskTargetLayerId,
        maskMode: layer.maskMode,
        pbrSettings: layer.pbrSettings ? { ...layer.pbrSettings, bumpRamp: layer.pbrSettings.bumpRamp?.map(stop => ({ ...stop })) } : undefined,
      };
    });

    const snapshot: UndoSnapshot = {
      id: `state_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: Date.now(),
      description,
      layerRefs: [...layers],
      layerOrder: layers.map(layer => layer.id),
      layerData,
    };

    this.stack.push(snapshot);
    this.currentIndex = this.stack.length - 1;

    // Prune oldest states if exceeding normalized runtime capacity
    if (this.stack.length > this.maxStates) {
      const oldest = this.stack.shift();
      if (oldest) {
        oldest.layerData.forEach(ld => {
          memory.unregisterBuffer(ld.imageData.data.byteLength);
        });
      }
      this.currentIndex--;
    }

    this.notify();
  }

  public canUndo(): boolean {
    return this.currentIndex > 0;
  }

  public canRedo(): boolean {
    return this.currentIndex < this.stack.length - 1;
  }

  public undo(layers: Layer[]): boolean {
    if (!this.canUndo()) return false;

    this.currentIndex--;
    const snapshot = this.stack[this.currentIndex];
    if (!snapshot) return false;

    this.applySnapshotToLayers(snapshot, layers);
    this.notify();
    return true;
  }

  public redo(layers: Layer[]): boolean {
    if (!this.canRedo()) return false;

    this.currentIndex++;
    const snapshot = this.stack[this.currentIndex];
    if (!snapshot) return false;

    this.applySnapshotToLayers(snapshot, layers);
    this.notify();
    return true;
  }

  public jumpToState(index: number, layers: Layer[]): boolean {
    if (index < 0 || index >= this.stack.length || index === this.currentIndex) return false;

    this.currentIndex = index;
    const snapshot = this.stack[this.currentIndex];
    if (!snapshot) return false;

    this.applySnapshotToLayers(snapshot, layers);
    this.notify();
    return true;
  }

  private applySnapshotToLayers(snapshot: UndoSnapshot, layers: Layer[]) {
    // Restore the exact layer instances and order first. This also brings back
    // special layers hidden/replaced by Rasterize, while keeping their canvas
    // references stable for the pixel snapshots below.
    if (snapshot.layerRefs) {
      layers.splice(0, layers.length, ...snapshot.layerRefs);
    } else if (snapshot.layerOrder) {
      const byId = new Map(layers.map(layer => [layer.id, layer]));
      const ordered = snapshot.layerOrder.map(id => byId.get(id)).filter((layer): layer is Layer => !!layer);
      if (ordered.length) layers.splice(0, layers.length, ...ordered);
    }
    snapshot.layerData.forEach(sd => {
      const targetLayer = layers.find(l => l.id === sd.id);
      if (targetLayer) {
        if (sd.canvasWidth !== undefined && targetLayer.canvas.width !== sd.canvasWidth) targetLayer.canvas.width = sd.canvasWidth;
        if (sd.canvasHeight !== undefined && targetLayer.canvas.height !== sd.canvasHeight) targetLayer.canvas.height = sd.canvasHeight;
        targetLayer.ctx = targetLayer.canvas.getContext('2d')!;
        targetLayer.ctx.putImageData(sd.imageData, 0, 0);
        if (sd.visible !== undefined) targetLayer.visible = sd.visible;
        if (sd.opacity !== undefined) targetLayer.opacity = sd.opacity;
        if (sd.blendMode !== undefined) targetLayer.blendMode = sd.blendMode;
        if (sd.locked !== undefined) targetLayer.locked = sd.locked;
        if ('groupId' in sd) targetLayer.groupId = sd.groupId;
        if (sd.isGroup !== undefined) targetLayer.isGroup = sd.isGroup;
        if (sd.collapsed !== undefined) targetLayer.collapsed = sd.collapsed;
        if ('uvChannel' in sd) targetLayer.uvChannel = sd.uvChannel;
        if ('tearStackDepth' in sd) targetLayer.tearStackDepth = sd.tearStackDepth;
        if ('isBaseLayer' in sd) targetLayer.isBaseLayer = sd.isBaseLayer;
        if (sd.name !== undefined) targetLayer.name = sd.name;
        if (sd.channel !== undefined) targetLayer.channel = sd.channel;
        if ('layerRole' in sd) targetLayer.layerRole = sd.layerRole;
        if ('isTextureFill' in sd) targetLayer.isTextureFill = sd.isTextureFill;
        if ('textureFillConfig' in sd) targetLayer.textureFillConfig = sd.textureFillConfig;
        if ('maskTargetLayerId' in sd) targetLayer.maskTargetLayerId = sd.maskTargetLayerId;
        if ('maskMode' in sd) targetLayer.maskMode = sd.maskMode;
        if ('pbrSettings' in sd) targetLayer.pbrSettings = sd.pbrSettings ? { ...sd.pbrSettings } : undefined;
      }
    });
  }

  /**
   * Extracts strictly the last 3 states for saving into the .xblend project format.
   */
  public getSaveStatesForXBlend() {
    if (this.stack.length === 0) return [];
    const endIndex = this.currentIndex >= 0 ? this.currentIndex : this.stack.length - 1;
    const startIndex = Math.max(0, endIndex - 2);
    const chosen = this.stack.slice(startIndex, endIndex + 1);

    return chosen.map((snap, i) => ({
      slotIndex: i,
      id: snap.id,
      timestamp: snap.timestamp,
      description: snap.description,
    }));
  }

  /**
   * Returns metadata for the normalized history UI list.
   */
  public getHistoryList() {
    const saveStates = this.getSaveStatesForXBlend();
    const saveStateIds = new Set(saveStates.map(s => s.id));

    return this.stack.map((snap, index) => ({
      index,
      id: snap.id,
      description: snap.description,
      timestamp: snap.timestamp,
      isActive: index === this.currentIndex,
      isCommittedToXBlend: saveStateIds.has(snap.id),
    }));
  }

  public getCurrentIndex(): number {
    return this.currentIndex;
  }

  public getCount(): number {
    return this.stack.length;
  }
}
