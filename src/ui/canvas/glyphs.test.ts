import { describe, expect, it } from 'vitest';
import { schema } from '../../data';
import { iconFor } from '../icons';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { glyphFor, pathsFromMarkup } from './glyphs';

describe('pathsFromMarkup', () => {
  it('reads every path d attribute', () => {
    expect(pathsFromMarkup('<svg><path d="M0 0h1"/><path fill="none" d="M2 2"/></svg>')).toEqual(['M0 0h1', 'M2 2']);
  });
  it('returns nothing for markup without a path', () => {
    expect(pathsFromMarkup('<svg><circle r="1"/></svg>')).toEqual([]);
  });
});

describe('icons as paths', () => {
  it('every type has an icon that renders at least one path', () => {
    const empty = schema.types.filter((t) => {
      const Icon = iconFor(t.name);
      return !Icon || pathsFromMarkup(renderToStaticMarkup(createElement(Icon))).length === 0;
    });
    expect(empty.map((t) => t.name)).toEqual([]);
  });
  it('gives no Path2D without a browser canvas, instead of failing', () => {
    expect(glyphFor('Malware')).toEqual([]);
  });
});
