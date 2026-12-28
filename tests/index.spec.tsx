import { cleanup, fireEvent, render, act } from '@testing-library/react';
import { resetWarned } from '@rc-component/util';
import React from 'react';
import type { DrawerProps } from '../src';
import Drawer from '../src';
import useDrag from '../src/hooks/useDrag';

describe('rc-drawer-menu', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    cleanup();
  });

  it('single drawer', () => {
    const { unmount } = render(<Drawer open />);
    const drawer = document.querySelector('.rc-drawer');
    expect(drawer).toBeTruthy();
    expect(document.querySelector('.rc-drawer-open')).toBeTruthy();
    expect(document.body.contains(drawer)).toBeTruthy();
    unmount();
  });

  it('switch open drawer', () => {
    const { rerender } = render(<Drawer />);
    expect(document.querySelector('.rc-drawer')).toBeFalsy();

    rerender(<Drawer open />);
    expect(document.querySelector('.rc-drawer')).toBeTruthy();

    rerender(<Drawer />);
    act(() => {
      jest.runAllTimers();
    });
    expect(
      document.querySelector('.rc-drawer-content-wrapper-hidden'),
    ).toBeTruthy();
  });

  it('default props should work', () => {
    const { container, unmount } = render(
      <Drawer
        open
        placement={undefined}
        width={undefined}
        getContainer={false}
      />,
    );
    expect(container.querySelector('.rc-drawer-right')).toBeTruthy();
    expect(
      container.querySelector<HTMLDivElement>('.rc-drawer-content-wrapper')
        .style.width,
    ).toBe('378px');
    unmount();
  });

  describe('push', () => {
    const placementList: {
      placement: DrawerProps['placement'];
      transform: string;
    }[] = [
      {
        placement: 'left',
        transform: 'translateX(903px)',
      },
      {
        placement: 'right',
        transform: 'translateX(-903px)',
      },
      {
        placement: 'top',
        transform: 'translateY(903px)',
      },
      {
        placement: 'bottom',
        transform: 'translateY(-903px)',
      },
    ];

    placementList.forEach(({ placement, transform }) => {
      it(placement, () => {
        const { unmount } = render(
          <Drawer
            push={{ distance: 903 }}
            rootClassName="outer"
            open
            placement={placement}
          >
            <Drawer open />
          </Drawer>,
        );

        expect(
          document.body
            .querySelector('.outer')
            .querySelector('.rc-drawer-content-wrapper'),
        ).toHaveStyle({
          transform,
        });

        expect(document.body).toHaveStyle({
          overflowY: 'hidden',
        });

        unmount();

        expect(document.body).not.toHaveStyle({
          overflowY: 'hidden',
        });
      });
    });

    it('keeps the parent pushed until the last open child leaves', () => {
      const drawers = (first: boolean, second: boolean) => (
        <Drawer open getContainer={false}>
          <Drawer open={first} forceRender />
          {second && <Drawer open />}
        </Drawer>
      );

      const { container, rerender } = render(drawers(true, true));
      const wrapper = container.querySelector('.rc-drawer-content-wrapper');
      const pushed = { transform: 'translateX(-180px)' };
      expect(wrapper).toHaveStyle(pushed);

      rerender(drawers(false, true));
      expect(wrapper).toHaveStyle(pushed);
      rerender(drawers(true, true));
      rerender(drawers(true, false));
      expect(wrapper).toHaveStyle(pushed);

      rerender(drawers(false, false));
      expect(wrapper).toHaveStyle({ transform: '' });
    });

    it('disable push', () => {
      const { container } = render(
        <Drawer push={false} open getContainer={false}>
          <Drawer open />
        </Drawer>,
      );

      expect(container.querySelector('.rc-drawer-content-wrapper')).toHaveStyle(
        {
          transform: '',
        },
      );
    });

    it('truthy', () => {
      const { container } = render(
        <Drawer push open getContainer={false}>
          <Drawer open />
        </Drawer>,
      );

      expect(container.querySelector('.rc-drawer-content-wrapper')).toHaveStyle(
        {
          transform: 'translateX(-180px)',
        },
      );
    });

    it('string distance with unit', () => {
      const { container: rightContainer } = render(
        <Drawer
          push={{ distance: '100px' }}
          placement="right"
          open
          getContainer={false}
        >
          <Drawer open />
        </Drawer>,
      );

      expect(
        rightContainer.querySelector('.rc-drawer-content-wrapper'),
      ).toHaveStyle({
        transform: 'translateX(-100px)',
      });

      const { container: leftContainer } = render(
        <Drawer
          push={{ distance: '50%' }}
          placement="left"
          open
          getContainer={false}
        >
          <Drawer open />
        </Drawer>,
      );

      expect(
        leftContainer.querySelector('.rc-drawer-content-wrapper'),
      ).toHaveStyle({
        transform: 'translateX(50%)',
      });
    });

    it.each([
      ['1e2', 'right', 'translateX(-100px)'],
      ['.5', 'left', 'translateX(0.5px)'],
      ['+10', 'right', 'translateX(-10px)'],
      ['+10px', 'right', 'translateX(-10px)'],
      ['-10px', 'right', 'translateX(10px)'],
    ])('string distance %s on the %s', (distance, placement, transform) => {
      const { container } = render(
        <Drawer
          push={{ distance }}
          placement={placement as 'left' | 'right'}
          open
          getContainer={false}
        >
          <Drawer open />
        </Drawer>,
      );

      expect(
        container.querySelector<HTMLElement>('.rc-drawer-content-wrapper')!
          .style.transform,
      ).toBe(transform);
    });

    it('string distance with a CSS function', () => {
      const { container } = render(
        <Drawer
          push={{ distance: 'calc(100% - 20px)' }}
          placement="right"
          open
          getContainer={false}
        >
          <Drawer open />
        </Drawer>,
      );

      expect(
        container.querySelector<HTMLElement>('.rc-drawer-content-wrapper')!
          .style.transform,
      ).toBe('translateX(calc(-1 * calc(100% - 20px)))');
    });
  });

  describe('mask', () => {
    it('mask false not lock body scroll', () => {
      const { unmount } = render(<Drawer open mask={false} />);
      const drawer = document.querySelector('.rc-drawer');
      expect(drawer).toBeTruthy();
      expect(document.body.contains(drawer)).toBeTruthy();
      expect(document.body).not.toHaveStyle({
        overflowY: 'hidden',
      });
      unmount();
    });

    it('maskClosable', () => {
      const onClose = jest.fn();
      const { container } = render(
        <Drawer open onClose={onClose} getContainer={false} />,
      );
      fireEvent.click(container.querySelector('.rc-drawer-mask'));
      expect(onClose).toHaveBeenCalled();
    });

    it('maskClosable false', () => {
      const onClose = jest.fn();
      const { container } = render(
        <Drawer
          open
          onClose={onClose}
          getContainer={false}
          maskClosable={false}
        />,
      );
      fireEvent.click(container.querySelector('.rc-drawer-mask'));
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  it('forceRender', () => {
    render(<Drawer forceRender />);
    expect(document.querySelector('.rc-drawer')).toBeTruthy();
  });

  describe('destroyOnHidden', () => {
    it('basic', () => {
      const { rerender } = render(<Drawer destroyOnHidden open />);
      expect(document.querySelector('.rc-drawer')).toBeTruthy();
      rerender(<Drawer destroyOnHidden />);
      expect(document.querySelector('.rc-drawer')).toBeFalsy();
    });

    it('inline', () => {
      const { container, rerender } = render(
        <Drawer destroyOnHidden open getContainer={false} />,
      );
      expect(container.querySelector('.rc-drawer')).toBeTruthy();
      rerender(<Drawer destroyOnHidden getContainer={false} />);
      expect(container.querySelector('.rc-drawer')).toBeFalsy();
    });
  });

  describe('placement', () => {
    (['left', 'right', 'top', 'bottom'] as const).forEach(placement => {
      it(placement, () => {
        render(<Drawer placement={placement} open />);
        expect(document.querySelector(`.rc-drawer-${placement}`)).toBeTruthy();
      });
    });

    it('change placement', () => {
      const { rerender } = render(<Drawer placement="left" open />);
      expect(document.querySelector(`.rc-drawer-left`)).toBeTruthy();

      rerender(<Drawer placement="right" open />);
      expect(document.querySelector(`.rc-drawer-right`)).toBeTruthy();
    });
  });

  describe('getContainer', () => {
    it('element', () => {
      const holder = document.createElement('div');
      render(<Drawer open getContainer={holder} />);
      expect(holder.querySelector('.rc-drawer')).toBeTruthy();
    });

    it('false', () => {
      const { container } = render(
        <div className="holder">
          <Drawer getContainer={false} open />
        </div>,
      );

      expect(
        container.querySelector('.holder').querySelector('.rc-drawer'),
      ).toBeTruthy();
    });

    it('function', () => {
      const holder = document.createElement('div');
      render(<Drawer open getContainer={() => holder} />);
      expect(holder.querySelector('.rc-drawer')).toBeTruthy();
    });
  });

  it('styles.wrapper', () => {
    render(<Drawer styles={{ wrapper: { background: '#f00' } }} open />);

    expect(document.querySelector('.rc-drawer-content-wrapper')).toHaveStyle({
      background: '#f00',
    });
  });

  it('autoFocus', async () => {
    const { container } = render(
      <Drawer autoFocus open getContainer={false} />,
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(container.contains(document.activeElement)).toBeTruthy();
  });

  describe('keyboard', () => {
    it('ESC to exit', () => {
      const onClose = jest.fn();
      render(<Drawer open getContainer={false} onClose={onClose} />);
      fireEvent.keyDown(window, {
        key: 'Escape',
      });
      expect(onClose).toHaveBeenCalled();
    });

    it('disable ESC to exit', () => {
      const onClose = jest.fn();
      render(
        <Drawer open getContainer={false} onClose={onClose} keyboard={false} />,
      );
      fireEvent.keyDown(window, {
        key: 'Escape',
      });
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  it('zIndex', () => {
    const { container } = render(
      <Drawer zIndex={93} open getContainer={false} />,
    );

    expect(container.querySelector('.rc-drawer')).toHaveStyle({
      zIndex: 93,
    });
  });

  it('width on the correct element', () => {
    resetWarned();
    const errSpy = jest.spyOn(console, 'error');
    const { container } = render(
      <Drawer width="93%" open getContainer={false} />,
    );

    expect(container.querySelector('.rc-drawer-content-wrapper')).toHaveStyle({
      width: '93%',
    });

    expect(errSpy).not.toHaveBeenCalled();
    errSpy.mockRestore();
  });

  it('warning for string width', () => {
    resetWarned();
    const errSpy = jest.spyOn(console, 'error');
    const { container } = render(
      <Drawer width="93" open getContainer={false} />,
    );

    expect(container.querySelector('.rc-drawer-content-wrapper')).toHaveStyle({
      width: '93px',
    });

    expect(errSpy).toHaveBeenCalledWith(
      'Warning: Invalid value type of `width` or `height` which should be number type instead.',
    );
    errSpy.mockRestore();
  });

  it('should not convert empty string width or height to 0', () => {
    const { container } = render(<Drawer width="" open getContainer={false} />);

    expect(
      container.querySelector('.rc-drawer-content-wrapper'),
    ).not.toHaveStyle({
      width: '0px',
    });
  });

  it('pass data props to internal div', () => {
    const value = 'bamboo';
    const { unmount } = render(<Drawer open data-attr={value} />);
    expect(
      document.querySelector('.rc-drawer-content-wrapper'),
    ).toHaveAttribute('data-attr', value);
    unmount();
  });

  it('support bodyProps', () => {
    const enter = jest.fn();
    const leave = jest.fn();
    const { baseElement } = render(
      <Drawer width="93" open onMouseEnter={enter} onMouseLeave={leave} />,
    );
    fireEvent.mouseOver(baseElement.querySelector('.rc-drawer-section'));
    expect(enter).toHaveBeenCalled();
    fireEvent.mouseLeave(baseElement.querySelector('.rc-drawer-section'));
    expect(leave).toHaveBeenCalled();
  });

  it('forwards focus events from the drawer panel', () => {
    const onFocus = jest.fn();
    const { getByRole } = render(
      <Drawer open autoFocus={false} mask={false} onFocus={onFocus}>
        <input />
      </Drawer>,
    );

    const input = getByRole('textbox');
    act(() => {
      input.focus();
    });

    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onFocus.mock.calls[0][0].target).toBe(input);
  });

  it('pass id & className props to Panel', () => {
    const { unmount } = render(
      <Drawer className="customer-className" id="customer-id" open />,
    );
    expect(document.querySelector('.rc-drawer-section')).toHaveClass(
      'customer-className',
    );
    expect(document.querySelector('.rc-drawer-section')).toHaveAttribute(
      'id',
      'customer-id',
    );
    unmount();
  });

  it('passes aria-describedby to the Panel', () => {
    const description = 'some meaningful description';
    const { unmount, getByRole } = render(
      <Drawer open aria-describedby={description} />,
    );
    expect(getByRole('dialog')).toHaveAttribute(
      'aria-describedby',
      description,
    );
    unmount();
  });

  it('passes aria-labelledby to the Panel', () => {
    const titleId = 'some-id';
    const { unmount, getByRole } = render(
      <Drawer open aria-labelledby={titleId}>
        <h1 id={titleId}>Some Title</h1>
      </Drawer>,
    );
    expect(getByRole('dialog')).toHaveAttribute('aria-labelledby', titleId);
    expect(
      getByRole('dialog', {
        name: 'Some Title',
      }),
    ).toBeVisible();
    unmount();
  });

  it('should support classNames', () => {
    const { unmount } = render(
      <Drawer
        classNames={{
          wrapper: 'customer-wrapper',
          mask: 'customer-mask',
          section: 'customer-section',
        }}
        open
      />,
    );
    expect(document.querySelector('.rc-drawer-content-wrapper')).toHaveClass(
      'customer-wrapper',
    );
    expect(document.querySelector('.rc-drawer-mask')).toHaveClass(
      'customer-mask',
    );
    expect(document.querySelector('.rc-drawer-section')).toHaveClass(
      'customer-section',
    );
    unmount();
  });
  it('should support styles', () => {
    const { unmount } = render(
      <Drawer
        styles={{
          wrapper: { background: 'red' },
          mask: { background: 'blue' },
          section: { background: 'green' },
        }}
        open
      />,
    );
    expect(document.querySelector('.rc-drawer-content-wrapper')).toHaveStyle(
      'background: red',
    );
    expect(document.querySelector('.rc-drawer-mask')).toHaveStyle(
      'background: blue',
    );
    expect(document.querySelector('.rc-drawer-section')).toHaveStyle(
      'background: green',
    );
    unmount();
  });
  it('should support drawerRender', () => {
    const { unmount } = render(
      <Drawer drawerRender={dom => <div id="test">{dom}</div>} open />,
    );
    expect(document.querySelector('#test')).toBeTruthy();
    unmount();
  });

  it('tracks a resize in the document containing the drawer', () => {
    const frame = document.createElement('iframe');
    document.body.appendChild(frame);
    const doc = frame.contentDocument!;
    const onResize = jest.fn();
    const onResizeEnd = jest.fn();
    const { unmount } = render(
      <Drawer
        open
        getContainer={doc.body}
        placement="right"
        defaultSize={200}
        resizable={{ onResize, onResizeEnd }}
      />,
    );
    try {
      const dragger = doc.querySelector('.rc-drawer-resizable-dragger')!;
      fireEvent.mouseDown(dragger, { clientX: 200 });
      fireEvent.mouseMove(document, { clientX: 250 });
      fireEvent.mouseUp(document);
      expect(onResize).not.toHaveBeenCalled();
      expect(onResizeEnd).not.toHaveBeenCalled();

      fireEvent.mouseMove(doc, { clientX: 225 });
      expect(onResize).toHaveBeenCalledWith(175);
      fireEvent.mouseUp(doc);
      expect(onResizeEnd).toHaveBeenCalledTimes(1);
      fireEvent.mouseMove(doc, { clientX: 240 });
      expect(onResize).toHaveBeenCalledTimes(1);
    } finally {
      unmount();
      frame.remove();
    }
  });

  it('should support resizable horizontal', () => {
    const onResize = jest.fn();
    const onResizeStart = jest.fn((_size: number) => {});
    const onResizeEnd = jest.fn((_size: number) => {});

    const { unmount } = render(
      <div
        id="container"
        style={{ width: '400px', height: '400px', position: 'relative' }}
      >
        <Drawer
          getContainer={false}
          resizable={{
            onResize,
            onResizeStart,
            onResizeEnd,
          }}
          open
          placement="right"
          defaultSize="200px"
        />
      </div>,
    );

    const container = document.querySelector('#container') as HTMLElement;
    const contentWrapper = document.querySelector(
      '.rc-drawer-content-wrapper',
    ) as HTMLElement;

    const mockContainerGetBoundingClientRect = jest.fn(
      () =>
        ({
          width: 400,
          height: 400,
          top: 0,
          left: 0,
          bottom: 400,
          right: 400,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }) as DOMRect,
    );

    const mockWrapperGetBoundingClientRect = jest.fn(
      () =>
        ({
          width: 200,
          height: 400,
          top: 0,
          left: 0,
          bottom: 400,
          right: 200,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }) as DOMRect,
    );

    container.getBoundingClientRect = mockContainerGetBoundingClientRect;
    contentWrapper.getBoundingClientRect = mockWrapperGetBoundingClientRect;

    const dragger = document.querySelector('.rc-drawer-resizable-dragger');
    expect(dragger).toBeTruthy();

    // Verify initial state
    expect(onResizeStart).not.toHaveBeenCalled();
    expect(onResizeEnd).not.toHaveBeenCalled();

    fireEvent.mouseDown(dragger, { clientX: 200 });

    // onResizeStart should be called when mouse down
    expect(onResizeStart).toHaveBeenCalledTimes(1);
    expect(onResizeStart).toHaveBeenCalledWith(200);
    expect(onResizeEnd).not.toHaveBeenCalled();

    fireEvent.mouseMove(document, { clientX: 300, clientY: 0 });
    fireEvent.mouseUp(document, { clientX: 300, clientY: 0 });

    // onResizeEnd should be called when mouse up
    expect(onResizeEnd).toHaveBeenCalledTimes(1);
    expect(onResizeEnd).toHaveBeenCalledWith(200);

    expect(onResize).toHaveBeenCalledWith(100);

    unmount();
  });

  it('should respect minSize and maxSize constraints', () => {
    const setWidth = jest.fn();

    const { unmount } = render(
      <div style={{ width: '500px', height: '400px', position: 'relative' }}>
        <Drawer
          getContainer={false}
          resizable={{
            onResize: setWidth,
          }}
          maxSize={500}
          open
          placement="left"
          defaultSize={200}
        />
      </div>,
    );

    const createMockRect = (width: number): (() => DOMRect) =>
      jest.fn(
        () =>
          ({
            width,
            height: 400,
            top: 0,
            left: 0,
            bottom: 400,
            right: width,
            x: 0,
            y: 0,
            toJSON: () => ({}),
          }) as DOMRect,
      );

    const contentWrapper = document.querySelector(
      '.rc-drawer-content-wrapper',
    ) as HTMLElement;
    const wrapperParent = contentWrapper.parentElement as HTMLElement;

    contentWrapper.getBoundingClientRect = createMockRect(200);
    if (wrapperParent) {
      wrapperParent.getBoundingClientRect = createMockRect(500);
    }

    const dragger = document.querySelector('.rc-drawer-resizable-dragger');
    expect(dragger).toBeTruthy();

    fireEvent.mouseDown(dragger, { clientX: 200 });
    fireEvent.mouseMove(document, { clientX: -100 });
    fireEvent.mouseUp(document, { clientX: -100 });

    expect(document.querySelector('.rc-drawer-content-wrapper')).toHaveStyle({
      width: '0px',
    });

    fireEvent.mouseDown(dragger, { clientX: 200 });
    fireEvent.mouseMove(document, { clientX: 800 });
    fireEvent.mouseUp(document, { clientX: 800 });

    expect(document.querySelector('.rc-drawer-content-wrapper')).toHaveStyle({
      width: '500px',
    });

    unmount();
  });

  it('should support resizable vertical', () => {
    const setHeight = jest.fn();

    const { unmount } = render(
      <Drawer
        resizable={{
          onResize: setHeight,
        }}
        open
        placement="top"
        defaultSize={200}
      />,
    );

    const contentWrapper = document.querySelector(
      '.rc-drawer-content-wrapper',
    ) as HTMLElement;
    const mockGetBoundingClientRect = jest.fn(
      () =>
        ({
          width: 200,
          height: 400,
          top: 0,
          left: 0,
          bottom: 400,
          right: 200,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }) as DOMRect,
    );
    contentWrapper.getBoundingClientRect = mockGetBoundingClientRect;

    const dragger = document.querySelector('.rc-drawer-resizable-dragger');
    expect(dragger).toBeTruthy();

    fireEvent.mouseDown(dragger, { clientY: 200 });
    fireEvent.mouseMove(document, { clientX: 0, clientY: 100 });
    fireEvent.mouseUp(document, { clientX: 0, clientY: 100 });

    expect(document.querySelector('.rc-drawer-content-wrapper')).toHaveStyle({
      height: '100px',
    });
    unmount();
  });

  it('should handle default size fallbacks for both directions', () => {
    // Test horizontal default width (number type)
    const { unmount: unmount1 } = render(
      <Drawer open placement="right" defaultSize={250}>
        <div>Test content</div>
      </Drawer>,
    );
    let contentWrapper = document.querySelector('.rc-drawer-content-wrapper');
    expect(contentWrapper).toHaveStyle({ width: '250px' });
    unmount1();

    // Test vertical default height (number type)
    const { unmount: unmount2 } = render(
      <Drawer open placement="top" defaultSize={150}>
        <div>Test content</div>
      </Drawer>,
    );
    contentWrapper = document.querySelector('.rc-drawer-content-wrapper');
    expect(contentWrapper).toHaveStyle({ height: '150px' });
    unmount2();

    // Test string default width (triggers different code path)
    const { unmount: unmount3 } = render(
      <Drawer open placement="left" defaultSize="300px">
        <div>Test content</div>
      </Drawer>,
    );
    contentWrapper = document.querySelector('.rc-drawer-content-wrapper');
    expect(contentWrapper).toHaveStyle({ width: '300px' });
    unmount3();
  });

  it('should prioritize props over defaults when currentSize is undefined', () => {
    // Test width prop priority over defaultWidth
    const { unmount: unmount1 } = render(
      <Drawer
        open
        placement="left"
        width={280}
        defaultSize="350px" // string to keep currentSize undefined
      >
        <div>Test content</div>
      </Drawer>,
    );
    let contentWrapper = document.querySelector('.rc-drawer-content-wrapper');
    expect(contentWrapper).toHaveStyle({ width: '280px' });
    unmount1();

    // Test height prop priority over defaultHeight
    const { unmount: unmount2 } = render(
      <Drawer
        open
        placement="top"
        height={180}
        defaultSize="250px" // string to keep currentSize undefined
      >
        <div>Test content</div>
      </Drawer>,
    );
    contentWrapper = document.querySelector('.rc-drawer-content-wrapper');
    expect(contentWrapper).toHaveStyle({ height: '180px' });
    unmount2();
  });

  it('should handle controlled mode for both width and height', () => {
    // Test controlled mode for width
    const { rerender: rerender1, unmount: unmount1 } = render(
      <Drawer
        open
        placement="left"
        width={200}
        resizable={{ onResize: () => {} }}
      >
        <div>Test content</div>
      </Drawer>,
    );
    rerender1(
      <Drawer
        open
        placement="left"
        width={300}
        resizable={{ onResize: () => {} }}
      >
        <div>Test content</div>
      </Drawer>,
    );
    let contentWrapper = document.querySelector('.rc-drawer-content-wrapper');
    expect(contentWrapper).toHaveStyle({ width: '300px' });
    unmount1();

    // Test controlled mode for height
    const { rerender: rerender2, unmount: unmount2 } = render(
      <Drawer
        open
        placement="top"
        height={150}
        resizable={{ onResize: () => {} }}
      >
        <div>Test content</div>
      </Drawer>,
    );
    rerender2(
      <Drawer
        open
        placement="top"
        height={250}
        resizable={{ onResize: () => {} }}
      >
        <div>Test content</div>
      </Drawer>,
    );
    contentWrapper = document.querySelector('.rc-drawer-content-wrapper');
    expect(contentWrapper).toHaveStyle({ height: '250px' });
    unmount2();
  });

  it('should fallback to container size when currentSize is undefined', () => {
    const onResizeStart = jest.fn();
    const onResize = jest.fn();
    const onResizeEnd = jest.fn();

    const mockContainer = {
      getBoundingClientRect: jest.fn(() => ({
        width: 350,
        height: 250,
        top: 0,
        left: 0,
        bottom: 250,
        right: 350,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      })),
    } as any;

    const TestComponent = () => {
      const { dragElementProps } = useDrag({
        prefixCls: 'rc-drawer-resizable',
        direction: 'left',
        containerRef: { current: mockContainer },
        currentSize: undefined,
        onResizeStart,
        onResize,
        onResizeEnd,
      });

      return <div {...dragElementProps}>Dragger</div>;
    };

    render(<TestComponent />);

    const dragger = document.querySelector('.rc-drawer-resizable-dragger');
    expect(dragger).toBeTruthy();

    fireEvent.mouseDown(dragger, { clientX: 200 });

    expect(mockContainer.getBoundingClientRect).toHaveBeenCalled();

    expect(onResizeStart).toHaveBeenCalledWith(350);

    fireEvent.mouseMove(document, { clientX: 250 });
    expect(onResize).toHaveBeenCalledWith(400);

    fireEvent.mouseUp(document, { clientX: 250 });
    expect(onResizeEnd).toHaveBeenCalledWith(350);
  });
});
