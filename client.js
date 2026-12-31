window.__ModuleLoader__.load({
  id: 'dsh-plugin-wallpaper',
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;

    const React = require('react');
    const { Button } = require('@deepseek-ai/dsh-client-ui-primitives/client');

    const NS = 'dsh-plugin-wallpaper';
    const BASE = '/dsh-plugin-wallpaper';
    const SOURCE = 'dsh-plugin-wallpaper';
    const STYLE_ID = 'dsh-plugin-wallpaper-style';
    const DEFAULT_OPACITY = 30;
    const MAX_BYTES = 20 * 1024 * 1024;
    const ALLOWED_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);
    const ALLOWED_EXT = new Set(['png', 'jpg', 'jpeg', 'webp']);
    const h = React.createElement;

    const zh = {
      'title': '背景图片',
      'description': '用本地图片替换界面背景',
      'actions.choose': '选择图片',
      'actions.replace': '更换',
      'actions.remove': '移除',
      'actions.saving': '保存中…',
      'actions.removing': '移除中…',
      'opacity.label': '不透明度',
      'opacity.aria': '背景不透明度',
      'opacity.input.aria': '背景不透明度，输入 0 到 100 的整数',
      'error.unsupportedFormat': '不支持的图片格式，仅支持 PNG、JPEG、WebP',
      'error.tooLarge': '图片超过 20 MB 上限',
      'error.forbidden': '当前账号没有修改权限',
      'error.saveFailed': '保存失败，请重试',
      'error.loadFailed': '加载失败，请刷新页面后重试',
    };

    const en = {
      'title': 'Background image',
      'description': 'Use a local image as the interface background',
      'actions.choose': 'Choose image',
      'actions.replace': 'Replace',
      'actions.remove': 'Remove',
      'actions.saving': 'Saving…',
      'actions.removing': 'Removing…',
      'opacity.label': 'Opacity',
      'opacity.aria': 'Background opacity',
      'opacity.input.aria': 'Background opacity, enter a whole number from 0 to 100',
      'error.unsupportedFormat': 'Unsupported image format. Only PNG, JPEG and WebP are supported',
      'error.tooLarge': 'The image is larger than the 20 MB limit',
      'error.forbidden': 'This account cannot change the wallpaper',
      'error.saveFailed': 'Could not save. Please try again',
      'error.loadFailed': 'Could not load the wallpaper. Refresh the page and try again',
    };

    const CSS = `
html[data-dsh-plugin-wallpaper] {
  background-color: transparent !important;
}
html[data-dsh-plugin-wallpaper] body {
  background-color: transparent !important;
  background-image: var(--dsh-plugin-wallpaper-image) !important;
  background-position: center center !important;
  background-size: cover !important;
  background-repeat: no-repeat !important;
  background-attachment: fixed !important;
}
html[data-dsh-plugin-wallpaper] #root {
  background-color: transparent !important;
}
.dsh-plugin-wallpaper-row {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 0;
  border-bottom: .5px solid var(--dsw-alias-border-l2);
  min-width: 0;
  box-sizing: border-box;
}
.dsh-plugin-wallpaper-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  min-width: 0;
}
.dsh-plugin-wallpaper-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.dsh-plugin-wallpaper-title {
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  font-weight: 400;
  line-height: 22px;
}
.dsh-plugin-wallpaper-desc {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
}
.dsh-plugin-wallpaper-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex: none;
}
.dsh-plugin-wallpaper-opacity {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.dsh-plugin-wallpaper-opacity-label {
  flex: none;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.dsh-plugin-wallpaper-opacity-input {
  flex: none;
  box-sizing: border-box;
  width: 44px;
  height: 26px;
  padding: 0 6px;
  border: 0.5px solid var(--dsw-alias-border-l4);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
  text-align: center;
  appearance: none;
}
.dsh-plugin-wallpaper-opacity-input:focus {
  outline: none;
  border-color: var(--dsw-alias-state-business-primary);
  color: var(--dsw-alias-label-primary);
}
.dsh-plugin-wallpaper-opacity-input:disabled {
  opacity: .5;
  cursor: default;
}
@media (hover: hover) {
  .dsh-plugin-wallpaper-opacity-input:hover:not(:focus):not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.dsh-plugin-wallpaper-slider {
  flex: 1 1 auto;
  min-width: 0;
  width: 100%;
  height: 20px;
  margin: 0;
  padding: 0;
  -webkit-appearance: none;
  appearance: none;
  background: transparent;
  cursor: pointer;
  --dsh-plugin-wallpaper-track: color-mix(in srgb, var(--dsw-alias-label-primary) 14%, transparent);
}
.dsh-plugin-wallpaper-slider:focus {
  outline: none;
}
.dsh-plugin-wallpaper-slider:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary));
  outline-offset: 2px;
  border-radius: 6px;
}
.dsh-plugin-wallpaper-slider:disabled {
  cursor: default;
  opacity: .5;
}
.dsh-plugin-wallpaper-slider::-webkit-slider-runnable-track {
  height: 4px;
  border-radius: 999px;
  background: linear-gradient(
    to right,
    var(--dsw-alias-brand-primary) 0%,
    var(--dsw-alias-brand-primary) var(--dsh-plugin-wallpaper-fill, 0%),
    var(--dsh-plugin-wallpaper-track) var(--dsh-plugin-wallpaper-fill, 0%),
    var(--dsh-plugin-wallpaper-track) 100%
  );
}
.dsh-plugin-wallpaper-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 14px;
  height: 14px;
  margin-top: -5px;
  box-sizing: border-box;
  border-radius: 50%;
  background: var(--dsw-alias-brand-primary);
  border: 2px solid var(--dsw-alias-bg-layer-1);
}
.dsh-plugin-wallpaper-slider::-moz-range-track {
  height: 4px;
  border-radius: 999px;
  background: var(--dsh-plugin-wallpaper-track);
}
.dsh-plugin-wallpaper-slider::-moz-range-progress {
  height: 4px;
  border-radius: 999px;
  background: var(--dsw-alias-brand-primary);
}
.dsh-plugin-wallpaper-slider::-moz-range-thumb {
  width: 14px;
  height: 14px;
  box-sizing: border-box;
  border-radius: 50%;
  background: var(--dsw-alias-brand-primary);
  border: 2px solid var(--dsw-alias-bg-layer-1);
}
.dsh-plugin-wallpaper-error {
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
}
.dsh-plugin-wallpaper-actions .dsh-plugin-wallpaper-remove {
  color: var(--dsw-alias-state-error-primary);
}
@media (hover: hover) {
  .dsh-plugin-wallpaper-actions .dsh-plugin-wallpaper-remove:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover-danger);
  }
}
.dsh-plugin-wallpaper-file {
  display: none;
}
`;

    function createInitialState() {
      return {
        status: 'loading',
        image: null,
        opacity: DEFAULT_OPACITY,
        savedOpacity: DEFAULT_OPACITY,
        pending: null,
        savingOpacity: false,
        error: null,
      };
    }

    let state = createInitialState();
    const listeners = new Set();

    function getState() {
      return state;
    }

    function setState(patch) {
      state = { ...state, ...patch };
      for (const listener of [...listeners]) {
        try {
          listener();
        } catch (error) {
          console.error('[dsh-plugin-wallpaper] listener failed', error);
        }
      }
    }

    function subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }

    function normalizeOpacity(value) {
      return Number.isInteger(value) && value >= 0 && value <= 100 ? value : null;
    }

    function parseOpacityDraft(raw) {
      if (typeof raw !== 'string' || !/^[0-9]{1,3}$/.test(raw)) return null;
      return Math.min(100, Number(raw));
    }

    function normalizeImage(raw) {
      if (raw === null || typeof raw !== 'object') return null;
      if (typeof raw.url !== 'string' || !raw.url.startsWith(`${BASE}/api/image`) || typeof raw.mime !== 'string') {
        return null;
      }
      return {
        url: raw.url,
        mime: raw.mime,
        size: typeof raw.size === 'number' && raw.size >= 0 ? raw.size : 0,
      };
    }

    async function readResponse(response) {
      let data = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }
      return { ok: response.ok, status: response.status, data };
    }

    function errorKeyFromResponse(status, data, fallback = 'error.saveFailed') {
      const code = data !== null && typeof data === 'object' ? data.code : undefined;
      if (code === 'unsupported-format') return 'error.unsupportedFormat';
      if (code === 'too-large') return 'error.tooLarge';
      if (code === 'forbidden' || status === 403) return 'error.forbidden';
      return fallback;
    }

    function validateFile(file) {
      const mime = typeof file.type === 'string' ? file.type.toLowerCase() : '';
      const name = typeof file.name === 'string' ? file.name : '';
      const dot = name.lastIndexOf('.');
      const ext = dot >= 0 ? name.slice(dot + 1).toLowerCase() : '';
      if (!ALLOWED_MIME.has(mime) && !ALLOWED_EXT.has(ext)) return 'error.unsupportedFormat';
      if (file.size > MAX_BYTES) return 'error.tooLarge';
      return null;
    }

    let currentRuntime = null;

    function createRuntime(ctx) {
      let disposed = false;
      let styleElement = null;
      let tokenDisposer = null;
      let washedOpacity = null;
      let rafId = null;
      let opacityTimer = null;
      let opacitySaving = false;
      let opacityAgain = false;
      const controllers = new Set();

      function request(url, options) {
        const controller = new AbortController();
        controllers.add(controller);
        return fetch(url, {
          credentials: 'same-origin',
          ...options,
          signal: controller.signal,
        }).finally(() => {
          controllers.delete(controller);
        });
      }

      function applyVisuals() {
        if (disposed) return;
        const snapshot = getState();
        const root = document.documentElement;
        const active = snapshot.status === 'ready' && snapshot.image !== null;
        if (active) {
          const safeUrl = snapshot.image.url.replace(/["\\\r\n]/g, '%22');
          root.setAttribute('data-dsh-plugin-wallpaper', '');
          root.style.setProperty('--dsh-plugin-wallpaper-image', `url("${safeUrl}")`);
          syncWash(true, snapshot.opacity);
        } else {
          root.removeAttribute('data-dsh-plugin-wallpaper');
          root.style.removeProperty('--dsh-plugin-wallpaper-image');
          syncWash(false, 0);
        }
      }

      function scheduleVisuals() {
        if (disposed) return;
        if (typeof requestAnimationFrame !== 'function') {
          applyVisuals();
          return;
        }
        if (rafId !== null) return;
        rafId = requestAnimationFrame(() => {
          rafId = null;
          if (!disposed) applyVisuals();
        });
      }

      function syncWash(enabled, opacity) {
        if (!enabled) {
          washedOpacity = null;
          if (tokenDisposer !== null) {
            const dispose = tokenDisposer;
            tokenDisposer = null;
            try {
              dispose();
            } catch (error) {
              console.error('[dsh-plugin-wallpaper] failed to dispose theme tokens', error);
            }
          }
          return;
        }
        if (tokenDisposer !== null && washedOpacity === opacity) return;
        const alpha = (100 - opacity) / 100;
        const light = `rgba(255, 255, 255, ${alpha})`;
        const dark = `rgba(21, 21, 23, ${alpha})`;
        washedOpacity = opacity;
        try {
          tokenDisposer = ctx.theme.overrideTokens(SOURCE, {
            '--dsw-alias-bg-base': { light, dark },
            '--dsw-specific-sidebar-fill': { light, dark },
          });
        } catch (error) {
          tokenDisposer = null;
          washedOpacity = null;
          console.error('[dsh-plugin-wallpaper] failed to apply theme tokens', error);
        }
      }

      function mountStyle() {
        const existing = document.getElementById(STYLE_ID);
        if (existing !== null) existing.remove();
        styleElement = document.createElement('style');
        styleElement.id = STYLE_ID;
        styleElement.textContent = CSS;
        document.head.appendChild(styleElement);
      }

      function clearOpacityTimer() {
        if (opacityTimer !== null) {
          clearTimeout(opacityTimer);
          opacityTimer = null;
        }
      }

      function previewOpacity(value) {
        if (disposed) return;
        const snapshot = getState();
        if (snapshot.status !== 'ready' || snapshot.image === null || snapshot.pending !== null) return;
        const rounded = Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : snapshot.opacity;
        if (rounded === snapshot.opacity) return;
        const error = snapshot.error !== null && snapshot.error.area === 'opacity' ? null : snapshot.error;
        setState({ opacity: rounded, error });
        scheduleVisuals();
        clearOpacityTimer();
        opacityTimer = setTimeout(() => {
          opacityTimer = null;
          commitOpacity();
        }, 350);
      }

      function commitOpacity() {
        if (disposed) return;
        clearOpacityTimer();
        const snapshot = getState();
        if (snapshot.status !== 'ready' || snapshot.pending !== null) return;
        if (snapshot.opacity === snapshot.savedOpacity) return;
        void persistOpacity();
      }

      async function persistOpacity() {
        if (disposed) return;
        if (opacitySaving) {
          opacityAgain = true;
          return;
        }
        const initial = getState();
        if (initial.pending !== null) return;
        if (initial.opacity === initial.savedOpacity) return;
        opacitySaving = true;
        setState({ savingOpacity: true });
        try {
          while (!disposed) {
            const current = getState();
            if (current.pending !== null) break;
            const target = current.opacity;
            if (target === current.savedOpacity) break;
            opacityAgain = false;
            const response = await request(`${BASE}/api/opacity`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ opacity: target }),
            });
            const { ok, status, data } = await readResponse(response);
            if (disposed) return;
            if (!ok) {
              const latest = getState();
              setState({
                opacity: latest.savedOpacity,
                error: { area: 'opacity', key: errorKeyFromResponse(status, data) },
              });
              scheduleVisuals();
              break;
            }
            const serverOpacity = normalizeOpacity(data !== null ? data.opacity : undefined) ?? target;
            const latest = getState();
            if (latest.opacity === target) {
              setState({ opacity: serverOpacity, savedOpacity: serverOpacity });
              scheduleVisuals();
            } else {
              setState({ savedOpacity: serverOpacity });
            }
            if (!opacityAgain) break;
          }
        } catch (error) {
          if (disposed || (error !== null && error.name === 'AbortError')) return;
          const latest = getState();
          setState({
            opacity: latest.savedOpacity,
            error: { area: 'opacity', key: 'error.saveFailed' },
          });
          scheduleVisuals();
        } finally {
          opacitySaving = false;
          opacityAgain = false;
          if (!disposed) setState({ savingOpacity: false });
        }
      }

      async function upload(file) {
        if (disposed) return;
        const snapshot = getState();
        if (snapshot.status !== 'ready' || snapshot.pending !== null || snapshot.savingOpacity) return;
        if (file === null || typeof file !== 'object' || typeof file.size !== 'number') return;
        const validationError = validateFile(file);
        if (validationError !== null) {
          setState({ error: { area: 'image', key: validationError } });
          return;
        }
        clearOpacityTimer();
        const hadUnsavedOpacity = snapshot.opacity !== snapshot.savedOpacity;
        setState({ pending: 'upload', error: null });
        try {
          const response = await request(`${BASE}/api/image`, {
            method: 'POST',
            headers: { 'Content-Type': typeof file.type === 'string' && file.type.length > 0 ? file.type : 'application/octet-stream' },
            body: file,
          });
          const { ok, status, data } = await readResponse(response);
          if (disposed) return;
          if (!ok) {
            setState({ pending: null, error: { area: 'image', key: errorKeyFromResponse(status, data) } });
            return;
          }
          const image = normalizeImage(data !== null ? data.image : null);
          if (image === null) throw new Error('invalid state response');
          const serverOpacity = normalizeOpacity(data !== null ? data.opacity : undefined) ?? getState().savedOpacity;
          if (hadUnsavedOpacity) {
            setState({ pending: null, image, savedOpacity: serverOpacity, error: null });
            scheduleVisuals();
            void persistOpacity();
          } else {
            setState({ pending: null, image, opacity: serverOpacity, savedOpacity: serverOpacity, error: null });
            scheduleVisuals();
          }
        } catch (error) {
          if (disposed || (error !== null && error.name === 'AbortError')) return;
          setState({ pending: null, error: { area: 'image', key: 'error.saveFailed' } });
        }
      }

      async function remove() {
        if (disposed) return;
        const snapshot = getState();
        if (snapshot.status !== 'ready' || snapshot.image === null || snapshot.pending !== null || snapshot.savingOpacity) return;
        clearOpacityTimer();
        const hadUnsavedOpacity = snapshot.opacity !== snapshot.savedOpacity;
        setState({ pending: 'remove', error: null });
        try {
          const response = await request(`${BASE}/api/image`, { method: 'DELETE' });
          const { ok, status, data } = await readResponse(response);
          if (disposed) return;
          if (!ok) {
            setState({ pending: null, error: { area: 'image', key: errorKeyFromResponse(status, data) } });
            return;
          }
          const serverOpacity = normalizeOpacity(data !== null ? data.opacity : undefined) ?? getState().savedOpacity;
          if (hadUnsavedOpacity) {
            setState({ pending: null, image: null, savedOpacity: serverOpacity, error: null });
            scheduleVisuals();
            void persistOpacity();
          } else {
            setState({ pending: null, image: null, opacity: serverOpacity, savedOpacity: serverOpacity, error: null });
            scheduleVisuals();
          }
        } catch (error) {
          if (disposed || (error !== null && error.name === 'AbortError')) return;
          setState({ pending: null, error: { area: 'image', key: 'error.saveFailed' } });
        }
      }

      async function load() {
        try {
          const response = await request(`${BASE}/api/state`, { headers: { Accept: 'application/json' } });
          const { ok, status, data } = await readResponse(response);
          if (disposed) return;
          if (!ok) {
            setState({
              status: 'error',
              error: { area: 'load', key: errorKeyFromResponse(status, data, 'error.loadFailed') },
            });
            return;
          }
          const opacity = normalizeOpacity(data !== null ? data.opacity : undefined) ?? DEFAULT_OPACITY;
          setState({
            status: 'ready',
            image: normalizeImage(data !== null ? data.image : null),
            opacity,
            savedOpacity: opacity,
            pending: null,
            savingOpacity: false,
            error: null,
          });
          applyVisuals();
        } catch (error) {
          if (disposed || (error !== null && error.name === 'AbortError')) return;
          setState({ status: 'error', error: { area: 'load', key: 'error.loadFailed' } });
        }
      }

      function start() {
        if (disposed) return;
        setState(createInitialState());
        mountStyle();
        void load();
      }

      function dispose() {
        if (disposed) return;
        disposed = true;
        clearOpacityTimer();
        if (rafId !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
        rafId = null;
        for (const controller of controllers) controller.abort();
        controllers.clear();
        syncWash(false, 0);
        const root = document.documentElement;
        root.removeAttribute('data-dsh-plugin-wallpaper');
        root.style.removeProperty('--dsh-plugin-wallpaper-image');
        if (styleElement !== null) {
          styleElement.remove();
          styleElement = null;
        }
      }

      return { start, dispose, previewOpacity, commitOpacity, upload, remove };
    }

    function useSnapshot() {
      const [snapshot, setSnapshot] = React.useState(getState);
      React.useEffect(() => subscribe(() => setSnapshot(getState())), []);
      return snapshot;
    }

    function copy(t, key) {
      try {
        const value = t(key);
        return typeof value === 'string' && value.length > 0 ? value : key;
      } catch {
        return key;
      }
    }

    function WallpaperRow({ t }) {
      const snapshot = useSnapshot();
      const inputRef = React.useRef(null);
      const opacityInputFocusedRef = React.useRef(false);
      const selectAllOnMouseUpRef = React.useRef(false);
      const [opacityDraft, setOpacityDraft] = React.useState(null);
      const tr = (key) => copy(t, key);

      React.useEffect(() => {
        if (snapshot.status !== 'ready' || snapshot.image === null || snapshot.pending !== null) {
          setOpacityDraft(null);
        }
      }, [snapshot.status, snapshot.image, snapshot.pending]);

      const commitOpacityDraft = () => {
        if (opacityDraft === null) return;
        const next = parseOpacityDraft(opacityDraft);
        setOpacityDraft(null);
        if (next === null || currentRuntime === null) return;
        currentRuntime.previewOpacity(next);
        currentRuntime.commitOpacity();
      };

      const title = h('div', { className: 'dsh-plugin-wallpaper-title' }, tr('title'));
      const description = h('div', { className: 'dsh-plugin-wallpaper-desc' }, tr('description'));

      let actions = null;
      if (snapshot.status === 'ready') {
        const hasImage = snapshot.image !== null;
        const pending = snapshot.pending;
        const disabled = pending !== null || snapshot.savingOpacity;
        const openPicker = () => {
          if (inputRef.current !== null) inputRef.current.click();
        };
        if (hasImage) {
          actions = h(
            'div',
            { className: 'dsh-plugin-wallpaper-actions' },
            h(
              Button,
              {
                key: 'replace',
                size: 'sm',
                variant: 'outline',
                disabled,
                onClick: openPicker,
              },
              pending === 'upload' ? tr('actions.saving') : tr('actions.replace'),
            ),
            h(
              Button,
              {
                key: 'remove',
                size: 'sm',
                variant: 'ghost',
                className: 'dsh-plugin-wallpaper-remove',
                disabled,
                onClick: () => {
                  if (currentRuntime !== null) void currentRuntime.remove();
                },
              },
              pending === 'remove' ? tr('actions.removing') : tr('actions.remove'),
            ),
          );
        } else {
          actions = h(
            'div',
            { className: 'dsh-plugin-wallpaper-actions' },
            h(
              Button,
              {
                key: 'choose',
                size: 'sm',
                variant: 'outline',
                disabled,
                onClick: openPicker,
              },
              pending === 'upload' ? tr('actions.saving') : tr('actions.choose'),
            ),
          );
        }
      }

      let opacityRow = null;
      if (snapshot.status === 'ready' && snapshot.image !== null) {
        const disabled = snapshot.pending !== null || snapshot.savingOpacity;
        opacityRow = h(
          'div',
          { className: 'dsh-plugin-wallpaper-opacity' },
          h(
            'label',
            { className: 'dsh-plugin-wallpaper-opacity-label', htmlFor: 'dsh-plugin-wallpaper-opacity' },
            tr('opacity.label'),
          ),
          h('input', {
            id: 'dsh-plugin-wallpaper-opacity',
            type: 'range',
            min: 0,
            max: 100,
            step: 1,
            value: snapshot.opacity,
            disabled,
            className: 'dsh-plugin-wallpaper-slider',
            style: { '--dsh-plugin-wallpaper-fill': `${snapshot.opacity}%` },
            'aria-label': tr('opacity.aria'),
            'aria-valuetext': `${snapshot.opacity}%`,
            onChange: (event) => {
              if (currentRuntime !== null) currentRuntime.previewOpacity(Number(event.target.value));
            },
            onPointerUp: () => {
              if (currentRuntime !== null) currentRuntime.commitOpacity();
            },
            onPointerCancel: () => {
              if (currentRuntime !== null) currentRuntime.commitOpacity();
            },
            onKeyUp: () => {
              if (currentRuntime !== null) currentRuntime.commitOpacity();
            },
            onBlur: () => {
              if (currentRuntime !== null) currentRuntime.commitOpacity();
            },
          }),
          h('input', {
            type: 'text',
            inputMode: 'numeric',
            autoComplete: 'off',
            spellCheck: false,
            className: 'dsh-plugin-wallpaper-opacity-input',
            value: opacityDraft === null ? String(snapshot.opacity) : opacityDraft,
            disabled: snapshot.pending !== null,
            'aria-label': tr('opacity.input.aria'),
            onChange: (event) => {
              setOpacityDraft(event.target.value);
            },
            onFocus: (event) => {
              opacityInputFocusedRef.current = true;
              selectAllOnMouseUpRef.current = true;
              event.currentTarget.select();
            },
            onMouseDown: () => {
              if (opacityInputFocusedRef.current) selectAllOnMouseUpRef.current = false;
            },
            onMouseUp: (event) => {
              if (selectAllOnMouseUpRef.current) {
                selectAllOnMouseUpRef.current = false;
                event.preventDefault();
              }
            },
            onKeyDown: (event) => {
              if (event.nativeEvent !== undefined && event.nativeEvent.isComposing) return;
              if (event.key === 'Enter') {
                event.preventDefault();
                event.stopPropagation();
                commitOpacityDraft();
              } else if (event.key === 'Escape' && opacityDraft !== null) {
                event.preventDefault();
                event.stopPropagation();
                setOpacityDraft(null);
              }
            },
            onBlur: () => {
              opacityInputFocusedRef.current = false;
              selectAllOnMouseUpRef.current = false;
              commitOpacityDraft();
            },
          }),
        );
      }

      const errorRow = snapshot.error !== null
        ? h('div', { className: 'dsh-plugin-wallpaper-error', role: 'alert' }, tr(snapshot.error.key))
        : null;

      return h(
        'div',
        { className: 'dsh-plugin-wallpaper-row' },
        h(
          'div',
          { className: 'dsh-plugin-wallpaper-head' },
          h('div', { className: 'dsh-plugin-wallpaper-text' }, title, description),
          actions,
        ),
        opacityRow,
        errorRow,
        h('input', {
          ref: inputRef,
          type: 'file',
          accept: 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp',
          className: 'dsh-plugin-wallpaper-file',
          tabIndex: -1,
          'aria-hidden': 'true',
          onChange: (event) => {
            const input = event.target;
            const file = input.files !== null && input.files.length > 0 ? input.files[0] : null;
            input.value = '';
            if (file !== null && currentRuntime !== null) void currentRuntime.upload(file);
          },
        }),
      );
    }

    const inject = ['slots', 'locale', 'theme'];

    function apply(ctx) {
      ctx.effect(
        () => ctx.locale.register(NS, { zh, en }),
        'dsh-plugin-wallpaper: dictionaries',
      );

      const runtime = createRuntime(ctx);
      currentRuntime = runtime;
      ctx.effect(() => {
        runtime.start();
        return () => {
          if (currentRuntime === runtime) currentRuntime = null;
          runtime.dispose();
        };
      }, 'dsh-plugin-wallpaper: runtime');

      ctx.slots.inject('settings.general.item', () =>
        ctx.slots.register(
          {
            name: 'settings.general.item',
            id: 'wallpaper',
            order: 40,
            locale: NS,
          },
          WallpaperRow,
        ));
    }

    exports.inject = inject;
    exports.apply = apply;
    return module.exports;
  },
  meta: () => ({ stylesheets: {} }),
});
