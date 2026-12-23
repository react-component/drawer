import type { PortalProps } from '@rc-component/portal';
import Portal from '@rc-component/portal';
import { useLayoutEffect } from '@rc-component/util';
import * as React from 'react';
import { RefContext } from './context';
import type {
  DrawerPanelAccessibility,
  DrawerPanelEvents,
} from './DrawerPanel';
import type { DrawerPopupProps } from './DrawerPopup';
import DrawerPopup from './DrawerPopup';
import { warnCheck } from './util';
import type { DrawerClassNames, DrawerStyles } from './inter';

export type Placement = 'left' | 'top' | 'right' | 'bottom';

export interface DrawerProps
  extends
    Omit<DrawerPopupProps, 'prefixCls' | 'inline' | 'scrollLocker'>,
    DrawerPanelEvents,
    DrawerPanelAccessibility {
  prefixCls?: string;
  open?: boolean;
  onClose?: (e: React.MouseEvent | React.KeyboardEvent | KeyboardEvent) => void;
  destroyOnHidden?: boolean;
  getContainer?: PortalProps['getContainer'];
  panelRef?: React.Ref<HTMLDivElement>;
  classNames?: DrawerClassNames;
  styles?: DrawerStyles;
  /**
   * @deprecated Use `size` instead. Will be removed in next major version.
   */
  width?: number | string;
  /**
   * @deprecated Use `size` instead. Will be removed in next major version.
   */
  height?: number | string;
  /** Size of the drawer (width for left/right placement, height for top/bottom placement) */
  size?: number | string;
  /** Maximum size of the drawer */
  maxSize?: number;
  /** Default size for uncontrolled resizable drawer */
  defaultSize?: number | string;
  /** Resizable configuration - boolean to enable/disable or object with optional callbacks */
  resizable?:
    | boolean
    | {
        onResize?: (size: number) => void;
        onResizeStart?: (size: number) => void;
        onResizeEnd?: (size: number) => void;
      };
  focusTriggerAfterClose?: boolean;
}

const Drawer: React.FC<DrawerProps> = props => {
  const {
    open = false,
    prefixCls = 'rc-drawer',
    placement = 'right' as Placement,
    autoFocus = true,
    keyboard = true,
    width,
    height,
    size,
    maxSize,
    mask = true,
    maskClosable = true,
    getContainer,
    forceRender,
    afterOpenChange,
    destroyOnHidden,
    onMouseEnter,
    onMouseOver,
    onMouseLeave,
    onClick,
    onKeyDown,
    onKeyUp,
    onClose,
    resizable,
    defaultSize,
    focusTriggerAfterClose,

    // Refs
    panelRef,
  } = props;

  const [animatedVisible, setAnimatedVisible] = React.useState(false);

  // ============================= Warn =============================
  if (process.env.NODE_ENV !== 'production') {
    warnCheck(props);
  }

  // ============================= Open =============================
  const [mounted, setMounted] = React.useState(false);
  const [preloaded, setPreloaded] = React.useState(false);

  useLayoutEffect(() => {
    setMounted(true);
  }, []);

  const mergedOpen = mounted ? open : false;

  // The portal keeps its children mounted with autoDestroy={false}.
  // Only open it once for preloading, so a hidden drawer leaves the Escape stack.
  useLayoutEffect(() => {
    setPreloaded(!!forceRender);
  }, [forceRender]);

  // Mark it as opened as soon as `mergedOpen` turns true. `afterOpenChange` only
  // fires after the whole motion finished, so closing during the enter motion
  // would otherwise unmount the drawer without playing the leave motion.
  // Layout effect so the update is batched together with `setMounted` above.
  useLayoutEffect(() => {
    if (mergedOpen) {
      setAnimatedVisible(true);
    }
  }, [mergedOpen]);

  // ============================ Focus =============================
  const popupRef = React.useRef<HTMLDivElement>(null);

  const lastActiveRef = React.useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (mergedOpen) {
      lastActiveRef.current = document.activeElement as HTMLElement;
    }
  }, [mergedOpen]);

  // ============================= Open =============================
  const internalAfterOpenChange: DrawerProps['afterOpenChange'] =
    nextVisible => {
      setAnimatedVisible(nextVisible);
      afterOpenChange?.(nextVisible);

      if (
        !nextVisible &&
        focusTriggerAfterClose !== false &&
        lastActiveRef.current &&
        !popupRef.current?.contains(lastActiveRef.current)
      ) {
        lastActiveRef.current?.focus({ preventScroll: true });
      }
    };

  // =========================== Context ============================
  const refContext = React.useMemo(() => ({ panel: panelRef }), [panelRef]);

  // ============================ Render ============================
  if (!forceRender && !animatedVisible && !mergedOpen && destroyOnHidden) {
    return null;
  }

  const eventHandlers = {
    onMouseEnter,
    onMouseOver,
    onMouseLeave,
    onClick,
    onKeyDown,
    onKeyUp,
  };

  const drawerPopupProps = {
    ...props,
    open: mergedOpen,
    prefixCls,
    placement,
    autoFocus,
    keyboard,
    width,
    height,
    size,
    maxSize,
    defaultSize,
    mask,
    maskClosable,
    inline: getContainer === false,
    afterOpenChange: internalAfterOpenChange,
    ref: popupRef,
    resizable,
    ...eventHandlers,
  };

  const onEsc: PortalProps['onEsc'] = ({ top, event }) => {
    if (mergedOpen && top && keyboard) {
      event.stopPropagation();
      onClose?.(event);
    }
  };

  return (
    <RefContext.Provider value={refContext}>
      <Portal
        open={mergedOpen || animatedVisible || (forceRender && !preloaded)}
        autoDestroy={false}
        getContainer={getContainer}
        autoLock={mask && (mergedOpen || animatedVisible)}
        onEsc={onEsc}
      >
        <DrawerPopup {...drawerPopupProps} />
      </Portal>
    </RefContext.Provider>
  );
};

if (process.env.NODE_ENV !== 'production') {
  Drawer.displayName = 'Drawer';
}

export default Drawer;
