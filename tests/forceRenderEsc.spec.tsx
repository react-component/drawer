import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import Drawer from '../src';

// Give siblings distinct IDs for both Portal 2.1's direct import and the util re-export.
jest.mock('@rc-component/util/lib/hooks/useId', () => ({
  ...jest.requireActual('@rc-component/util/lib/hooks/useId'),
  __esModule: true,
  default: jest.requireActual('react').useId,
}));

describe('Escape with forceRender', () => {
  it.each([undefined, true])(
    'closes the child first after both drawers reopen (forceRender=%s)',
    forceRender => {
      const parentClose = jest.fn();
      const childClose = jest.fn();
      const drawers = (parentOpen: boolean, childOpen: boolean) => (
        <Drawer
          open={parentOpen}
          forceRender={forceRender}
          onClose={parentClose}
        >
          <Drawer
            open={childOpen}
            forceRender={forceRender}
            onClose={childClose}
          />
        </Drawer>
      );
      const { rerender } = render(drawers(false, false));
      rerender(drawers(true, true));
      rerender(drawers(false, false));
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(childClose).not.toHaveBeenCalled();
      expect(parentClose).not.toHaveBeenCalled();

      rerender(drawers(true, true));
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(childClose).toHaveBeenCalledTimes(1);
      expect(parentClose).not.toHaveBeenCalled();

      rerender(drawers(true, false));
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(childClose).toHaveBeenCalledTimes(1);
      expect(parentClose).toHaveBeenCalledTimes(1);
    },
  );

  it('does not close a hidden drawer before or after it opens', () => {
    const onClose = jest.fn();
    const drawer = (open: boolean) => (
      <Drawer open={open} forceRender onClose={onClose}>
        <input data-testid="editor" />
      </Drawer>
    );
    const { getByTestId, rerender } = render(drawer(false));
    const editor = getByTestId('editor');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();

    rerender(drawer(true));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    rerender(drawer(false));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(getByTestId('editor')).toBe(editor);
  });

  it('lets a visible drawer handle Escape when its sibling is preloaded later', () => {
    const visibleClose = jest.fn();
    const hiddenClose = jest.fn();
    const drawers = (preload: boolean) => (
      <>
        <Drawer open onClose={visibleClose} />
        <Drawer forceRender={preload} onClose={hiddenClose}>
          Preloaded
        </Drawer>
      </>
    );
    const { rerender, getByText } = render(drawers(false));
    rerender(drawers(true));
    expect(getByText('Preloaded')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(hiddenClose).not.toHaveBeenCalled();
    expect(visibleClose).toHaveBeenCalledTimes(1);
  });

  it('handles Escape in a drawer opened last even when preloaded first', () => {
    const preloadedClose = jest.fn();
    const siblingClose = jest.fn();
    const drawers = (preloadedOpen: boolean, siblingOpen: boolean) => (
      <>
        <Drawer forceRender open={preloadedOpen} onClose={preloadedClose} />
        <Drawer open={siblingOpen} onClose={siblingClose} />
      </>
    );
    const { rerender } = render(drawers(false, false));
    rerender(drawers(false, true));
    rerender(drawers(true, true));

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(preloadedClose).toHaveBeenCalledTimes(1);
    expect(siblingClose).not.toHaveBeenCalled();
  });
});
