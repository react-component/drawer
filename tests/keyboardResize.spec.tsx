import { fireEvent, render } from '@testing-library/react';
import React from 'react';
import Drawer from '../src';
import type { Placement } from '../src';

const keyboard = { label: 'Tools', step: 12 };

describe('Keyboard resizing', () => {
  it.each([
    ['left', 'ArrowRight', 'vertical'],
    ['right', 'ArrowLeft', 'vertical'],
    ['top', 'ArrowDown', 'horizontal'],
    ['bottom', 'ArrowUp', 'horizontal'],
  ] as const)(
    'moves the %s edge with the matching arrow',
    (placement: Placement, key, orientation) => {
      const events: number[] = [];
      const record = (size: number) => events.push(size);
      const { getByRole } = render(
        <Drawer
          open
          placement={placement}
          defaultSize={200}
          maxSize={210}
          resizable={{
            keyboard,
            onResizeStart: record,
            onResize: record,
            onResizeEnd: record,
          }}
        />,
      );
      const edge = getByRole('separator', { name: 'Tools' });
      expect(edge.getAttribute('aria-orientation')).toBe(orientation);
      expect(edge.getAttribute('aria-controls')).toBe(getByRole('dialog').id);
      expect(edge.getAttribute('aria-valuenow')).toBe('200');
      expect(edge.getAttribute('aria-valuemax')).toBe('210');
      expect(fireEvent.keyDown(edge, { key })).toBe(false);
      expect(events).toEqual([200, 210, 210]);
      expect(edge.getAttribute('aria-valuenow')).toBe('210');
      fireEvent.keyDown(edge, { key });
      expect(events).toHaveLength(3);
    },
  );

  it('leaves controlled sizing to the owner and ignores unrelated keys', () => {
    const onResize = jest.fn();
    const { getByRole } = render(
      <Drawer
        open
        id="panel"
        placement="left"
        size={100}
        maxSize={600}
        resizable={{ keyboard, onResize }}
      />,
    );
    const edge = getByRole('separator');
    expect(edge.getAttribute('aria-controls')).toBe('panel');
    expect(fireEvent.keyDown(edge, { key: 'ArrowUp' })).toBe(true);
    expect(fireEvent.keyDown(edge, { key: 'Tab' })).toBe(true);
    expect(onResize).not.toHaveBeenCalled();
    fireEvent.keyDown(edge, { key: 'ArrowLeft' });
    expect(onResize).toHaveBeenCalledWith(88);
    expect(edge.getAttribute('aria-valuenow')).toBe('100');
  });

  it('leaves modified arrows and active mouse drags alone', () => {
    const onResize = jest.fn();
    const { getByRole } = render(
      <Drawer
        open
        placement="right"
        defaultSize={100}
        maxSize={300}
        resizable={{ keyboard, onResize }}
      />,
    );
    const edge = getByRole('separator');
    const key = 'ArrowLeft';
    for (const modifier of ['ctrlKey', 'altKey', 'metaKey']) {
      expect(fireEvent.keyDown(edge, { key, [modifier]: true })).toBe(true);
    }

    fireEvent.mouseDown(edge, { clientX: 100 });
    expect(fireEvent.keyDown(edge, { key })).toBe(true);
    expect(onResize).not.toHaveBeenCalled();
    fireEvent.mouseUp(document);

    fireEvent.keyDown(edge, { key });
    expect(onResize).toHaveBeenCalledWith(112);
  });

  it('does not shrink an oversized drawer on an expand key', () => {
    const onResize = jest.fn();
    const { getByRole } = render(
      <Drawer
        open
        placement="left"
        defaultSize={500}
        maxSize={300}
        resizable={{ keyboard, onResize }}
      />,
    );
    const edge = getByRole('separator');
    fireEvent.keyDown(edge, { key: 'ArrowRight' });
    expect(onResize).not.toHaveBeenCalled();
    fireEvent.keyDown(edge, { key: 'ArrowLeft' });
    expect(onResize).toHaveBeenCalledWith(488);
    expect(edge.getAttribute('aria-valuemax')).toBe('488');
  });

  it.each([true, false])(
    'reports the committed controlled size (accepted=%s)',
    accept => {
      const end = jest.fn();
      const Controlled = () => {
        const [size, setSize] = React.useState(100);
        return (
          <Drawer
            open
            placement="left"
            size={size}
            maxSize={300}
            resizable={{
              keyboard,
              onResize: next => accept && setSize(next),
              onResizeEnd: end,
            }}
          />
        );
      };
      const { getByRole } = render(<Controlled />);
      const edge = getByRole('separator');
      expect(end).not.toHaveBeenCalled();
      fireEvent.keyDown(edge, { key: 'ArrowRight' });
      expect(end).toHaveBeenCalledTimes(1);
      expect(end).toHaveBeenCalledWith(accept ? 112 : 100);
    },
  );

  it('uses the default step and stops at zero', () => {
    const { getByRole } = render(
      <Drawer
        open
        placement="top"
        defaultSize={15}
        maxSize={300}
        resizable={{ keyboard: { label: 'Height' } }}
      />,
    );
    const edge = getByRole('separator');
    fireEvent.keyDown(edge, { key: 'ArrowUp' });
    expect(edge.getAttribute('aria-valuetext')).toBe('5px');
    fireEvent.keyDown(edge, { key: 'ArrowUp' });
    expect(edge.getAttribute('aria-valuenow')).toBe('0');
    fireEvent.keyDown(edge, { key: 'ArrowDown' });
    expect(edge.getAttribute('aria-valuenow')).toBe('10');
  });

  it('removes keyboard resizing while a drawer stays mounted and closed', () => {
    render(<Drawer forceRender open={false} resizable={{ keyboard }} />);
    const edge = document.querySelector('.rc-drawer-resizable-dragger');
    expect(edge).toBeTruthy();
    expect(edge.getAttribute('tabindex')).toBeNull();
  });

  it('does not add a tab stop to existing mouse-only drawers', () => {
    const { queryByRole } = render(<Drawer open resizable />);
    expect(queryByRole('separator')).toBeNull();
  });
});
