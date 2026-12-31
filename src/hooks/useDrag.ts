import * as React from 'react';
import { clsx } from 'clsx';
import type { Placement } from '../Drawer';
import {
  useEvent,
  useLayoutEffect,
  useLayoutUpdateEffect,
} from '@rc-component/util';

export interface KeyboardResize {
  label: string;
  step?: number;
}

export interface UseDragOptions {
  prefixCls: string;
  direction: Placement;
  className?: string;
  style?: React.CSSProperties;
  maxSize?: number;
  containerRef?: React.RefObject<HTMLElement>;
  currentSize?: number | string;
  keyboard?: KeyboardResize;
  panelId?: string;
  onResize?: (size: number) => void;
  onResizeEnd?: (size: number) => void;
  onResizeStart?: (size: number) => void;
}

export interface UseDragReturn {
  dragElementProps: React.HTMLAttributes<HTMLDivElement> & {
    className: string;
    style: React.CSSProperties;
    onMouseDown: (e: React.MouseEvent) => void;
    ref?: React.Ref<HTMLDivElement>;
  };
  isDragging: boolean;
}

export default function useDrag(options: UseDragOptions): UseDragReturn {
  const {
    keyboard,
    panelId,
    prefixCls,
    direction,
    className,
    style,
    maxSize,
    containerRef,
    currentSize,
    onResize,
    onResizeEnd,
    onResizeStart,
  } = options;

  const [isDragging, setIsDragging] = React.useState<boolean>(false);
  const [startPos, setStartPos] = React.useState<number>(0);
  const [startSize, setStartSize] = React.useState<number>(0);

  const isHorizontal = direction === 'left' || direction === 'right';

  // The motion component can mount the resize edge after the drawer opens.
  const [edge, setEdge] = React.useState<HTMLDivElement | null>(null);
  const [measured, setMeasured] = React.useState(0);
  const [available, setAvailable] = React.useState(0);
  useLayoutEffect(() => {
    const node = containerRef?.current;
    if (!edge || !node) return;

    const parent = node.parentElement;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      setMeasured(isHorizontal ? rect.width : rect.height);
      setAvailable(isHorizontal ? parent?.clientWidth : parent?.clientHeight);
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(node);
      if (parent) observer.observe(parent);
      return () => observer.disconnect();
    }
  }, [edge, containerRef, isHorizontal, currentSize]);

  const size = typeof currentSize === 'number' ? currentSize : measured;
  // An already oversized panel can shrink gradually without an outward
  // key unexpectedly moving its edge in the opposite direction.
  const limit = Math.max(size, maxSize > 0 ? maxSize : available || 0);

  const readSize = useEvent(() => {
    if (typeof currentSize === 'number') return currentSize;
    const rect = containerRef?.current?.getBoundingClientRect();
    return isHorizontal ? rect?.width : rect?.height;
  });

  // A controlled owner can reject or adjust the request. Report its
  // committed size even when the size prop itself did not change.
  const [keyResize, finishKeyResize] = React.useReducer(
    (count: number) => count + 1,
    0,
  );
  useLayoutUpdateEffect(() => {
    onResizeEnd?.(readSize());
  }, [keyResize]);

  const handleKeyDown = useEvent((event: React.KeyboardEvent) => {
    if (
      isDragging ||
      !keyboard ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const negative = isHorizontal ? 'ArrowLeft' : 'ArrowUp';
    const positive = isHorizontal ? 'ArrowRight' : 'ArrowDown';
    if (event.key !== negative && event.key !== positive) return;

    event.preventDefault();
    event.stopPropagation();
    const step =
      Number.isFinite(keyboard.step) && keyboard.step > 0 ? keyboard.step : 10;
    const reverse = direction === 'right' || direction === 'bottom';
    const delta = (event.key === positive) !== reverse ? step : -step;
    const next = Math.max(0, Math.min(size + delta, limit));
    if (next === size) return;

    onResizeStart?.(size);
    onResize?.(next);
    if (onResizeEnd) finishKeyResize();
  });

  const handleMouseDown = useEvent((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setIsDragging(true);

    if (isHorizontal) {
      setStartPos(e.clientX);
    } else {
      setStartPos(e.clientY);
    }

    // Use provided currentSize, or fallback to container size
    const startSize = readSize();

    setStartSize(startSize);
    onResizeStart?.(startSize);
  });

  const handleMouseMove = useEvent((e: MouseEvent) => {
    if (!isDragging) return;

    const currentPos = isHorizontal ? e.clientX : e.clientY;
    let delta = currentPos - startPos;

    // Adjust delta direction based on placement
    if (direction === 'right' || direction === 'bottom') {
      delta = -delta;
    }

    let newSize = startSize + delta;

    // Apply min/max size limits
    if (newSize < 0) {
      newSize = 0;
    }
    // Only apply maxSize if it's a valid positive number
    if (maxSize && newSize > maxSize) {
      newSize = maxSize;
    }

    onResize?.(newSize);
  });

  const handleMouseUp = React.useCallback(() => {
    if (isDragging) {
      setIsDragging(false);

      // Get the final size after resize
      if (containerRef?.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const finalSize = isHorizontal ? rect.width : rect.height;
        onResizeEnd?.(finalSize);
      }
    }
  }, [isDragging, containerRef, onResizeEnd, isHorizontal]);

  React.useEffect(() => {
    if (isDragging) {
      const doc = containerRef?.current?.ownerDocument ?? document;
      doc.addEventListener('mousemove', handleMouseMove);
      doc.addEventListener('mouseup', handleMouseUp);

      return () => {
        doc.removeEventListener('mousemove', handleMouseMove);
        doc.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, containerRef, handleMouseMove, handleMouseUp]);

  const dragElementClassName = clsx(
    `${prefixCls}-dragger`,
    `${prefixCls}-dragger-${direction}`,
    {
      [`${prefixCls}-dragger-dragging`]: isDragging,
      [`${prefixCls}-dragger-horizontal`]: isHorizontal,
      [`${prefixCls}-dragger-vertical`]: !isHorizontal,
    },
    className,
  );

  return {
    dragElementProps: {
      className: dragElementClassName,
      style,
      onMouseDown: handleMouseDown,
      ...(keyboard && {
        ref: setEdge,
        tabIndex: 0,
        role: 'separator',
        'aria-label': keyboard.label,
        'aria-controls': panelId,
        'aria-orientation': isHorizontal
          ? ('vertical' as const)
          : ('horizontal' as const),
        'aria-valuemin': 0,
        'aria-valuemax': limit,
        'aria-valuenow': size,
        'aria-valuetext': `${size}px`,
        onKeyDown: handleKeyDown,
      }),
    },
    isDragging,
  };
}
