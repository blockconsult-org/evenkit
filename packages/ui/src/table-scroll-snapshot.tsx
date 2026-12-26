"use client";

import { Component, type ReactNode, type RefObject } from "react";

interface TableScrollSnapshotProps {
  scroll: RefObject<HTMLDivElement | null>;
  enabled: boolean;
  children: ReactNode;
}
interface ScrollPosition {
  top: number;
  anchor: HTMLElement | undefined;
  offset: number;
}

// Replacing virtual rows can temporarily shrink the table during a React
// commit. WebKit clamps scrollTop at that intermediate height. Capture the
// user's current position before DOM mutations, then restore it before paint.
export class TableScrollSnapshot extends Component<TableScrollSnapshotProps> {
  getSnapshotBeforeUpdate(previous: TableScrollSnapshotProps): ScrollPosition | null {
    const node = this.props.scroll.current;
    if (!previous.enabled || !this.props.enabled || !node) return null;
    const bounds = node.getBoundingClientRect();
    const anchor = [...node.querySelectorAll<HTMLElement>("[data-table-record]")].find(row => {
      const rect = row.getBoundingClientRect();
      return rect.bottom > bounds.top && rect.top < bounds.bottom;
    });
    return { top: node.scrollTop, anchor, offset: anchor ? anchor.getBoundingClientRect().top - bounds.top : 0 };
  }

  componentDidUpdate(_previous: TableScrollSnapshotProps, _state: unknown, position: ScrollPosition | null) {
    const node = this.props.scroll.current;
    if (!node || !position) return;
    const top = position.anchor?.isConnected
      ? node.scrollTop + position.anchor.getBoundingClientRect().top - node.getBoundingClientRect().top - position.offset
      : position.top;
    if (node.scrollTop !== top) node.scrollTop = top;
  }

  render() { return this.props.children; }
}
