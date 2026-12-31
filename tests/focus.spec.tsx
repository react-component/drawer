import { cleanup, fireEvent, render, act } from '@testing-library/react';
import React from 'react';
import ReactDOM from 'react-dom';
import Drawer from '../src';

// Nested focus locks need distinct IDs instead of util's shared test ID.
jest.mock('@rc-component/util/lib/hooks/useId', () => ({
  ...jest.requireActual('@rc-component/util/lib/hooks/useId'),
  __esModule: true,
  default: jest.requireActual('react').useId,
}));

// Mock useLockFocus to track calls
jest.mock('@rc-component/util', () => {
  const actual = jest.requireActual('@rc-component/util');

  const useLockFocus = (visible: boolean, ...rest: any[]) => {
    (globalThis as any).__useLockFocusVisible = visible;
    const hooks = actual.useLockFocus(visible, ...rest);
    const hooksArray = Array.isArray(hooks) ? hooks : [hooks];
    const proxyIgnoreElement = (ele: HTMLElement) => {
      (globalThis as any).__ignoredElement = ele;
      hooksArray[0](ele);
    };
    return [proxyIgnoreElement, ...hooksArray.slice(1)] as ReturnType<
      typeof actual.useLockFocus
    >;
  };

  return {
    ...actual,
    // In test mode util uses a passive effect, attaching portals after autoFocus.
    useLayoutEffect: jest.requireActual('react').useLayoutEffect,
    useLockFocus,
  };
});

describe('Drawer.Focus', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    cleanup();
  });

  const Nested = ({
    childAutoFocus,
    childFocusTrap,
  }: {
    childAutoFocus?: boolean;
    childFocusTrap?: boolean;
  }) => {
    const [parentOpen, setParentOpen] = React.useState(false);
    const [childOpen, setChildOpen] = React.useState(false);
    const openBoth = () => {
      setParentOpen(true);
      setChildOpen(true);
    };

    return (
      <>
        <button onClick={openBoth}>Open both</button>
        <button onClick={() => setParentOpen(true)}>Open parent</button>
        <Drawer open={parentOpen}>
          <button onClick={() => setParentOpen(false)}>Close parent</button>
          <button onClick={() => setChildOpen(true)}>Open child</button>
          <Drawer
            open={childOpen}
            autoFocus={childAutoFocus}
            focusTrap={childFocusTrap}
          >
            <button onClick={() => setChildOpen(false)}>Close child</button>
          </Drawer>
        </Drawer>
      </>
    );
  };

  it('keeps focus in the child when both drawers reopen together', () => {
    const { getByText } = render(<Nested />);
    const trigger = getByText('Open both');
    trigger.focus();
    fireEvent.click(trigger);
    const parent = getByText('Close parent');
    const child = getByText('Close child');
    expect(document.activeElement).toContainElement(child);
    expect(document.activeElement).not.toContainElement(parent);

    fireEvent.click(child);
    fireEvent.click(parent);
    expect(trigger).toHaveFocus();
    expect(child).toBeInTheDocument();
    expect(parent).toBeInTheDocument();

    fireEvent.click(trigger);
    expect(document.activeElement).toContainElement(child);
    expect(document.activeElement).not.toContainElement(parent);

    // Give the lock visible targets in jsdom, then simulate tabbing outside.
    Object.defineProperty(child, 'offsetParent', { value: document.body });
    Object.defineProperty(parent, 'offsetParent', { value: document.body });
    child.focus();
    fireEvent.keyDown(child, { key: 'Tab' });
    trigger.focus();
    expect(child).toHaveFocus();
  });

  const reopenWithoutChildAutoFocus = (childFocusTrap: boolean) => {
    const { getByText } = render(
      <Nested childAutoFocus={false} childFocusTrap={childFocusTrap} />,
    );
    const trigger = getByText('Open both');
    fireEvent.click(trigger);
    const child = getByText('Close child');
    const parent = getByText('Close parent');
    fireEvent.click(child);
    fireEvent.click(parent);
    // Make the retained button a focus lock target before the effects run.
    Object.defineProperty(child, 'offsetParent', { value: document.body });
    fireEvent.click(trigger);
    expect(child).toBeVisible();
    return { parent, child };
  };

  it('allows parent autoFocus when child autoFocus and focusTrap are off', () => {
    const { parent, child } = reopenWithoutChildAutoFocus(false);
    expect(document.activeElement).toContainElement(parent);
    expect(document.activeElement).not.toContainElement(child);
  });

  it('traps focus in the child even when its autoFocus is off', () => {
    const { child } = reopenWithoutChildAutoFocus(true);
    expect(child).toHaveFocus();
  });

  it('restores focus to the child trigger when opened separately', () => {
    const { getByText } = render(<Nested />);
    const trigger = getByText('Open parent');
    trigger.focus();
    fireEvent.click(trigger);
    const openChild = getByText('Open child');
    expect(document.activeElement).toContainElement(openChild);
    expect(document.activeElement).not.toContainElement(trigger);

    openChild.focus();
    fireEvent.click(openChild);
    const closeChild = getByText('Close child');
    expect(document.activeElement).toContainElement(closeChild);
    expect(document.activeElement).not.toContainElement(openChild);
    fireEvent.click(closeChild);
    expect(openChild).toHaveFocus();
    fireEvent.click(getByText('Close parent'));
    expect(trigger).toHaveFocus();
  });

  it('should call ignoreElement when input in portal is focused', () => {
    render(
      <Drawer open>
        <input type="text" id="drawer-input" />
        {ReactDOM.createPortal(
          <input type="text" id="portal-input" />,
          document.body,
        )}
      </Drawer>,
    );

    act(() => {
      jest.runAllTimers();
    });

    const input = document.getElementById('portal-input') as HTMLElement;
    act(() => {
      input.focus();
    });

    expect((globalThis as any).__ignoredElement).toBe(input);
  });
});
