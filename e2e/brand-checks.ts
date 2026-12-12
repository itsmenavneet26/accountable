// Brand rules read from the rendered page (the brand skill's checklist).
import type { Page } from '@playwright/test';

export interface Report {
  fonts: string[];
  sizes: string[];
  colors: string[];
  radii: string[];
  uppercase: string[];
  gradients: string[];
  panelBorders: string[];
  forbiddenText: string[];
  moneyWithoutCurrency: string[];
  figuresNotMono: string[];
  primaryButtons: { count: number; inHeader: number };
  panelGaps: string[];
  pagePadding: string;
}

const FILLS = {
  '--primary': '#06D6A0', '--secondary': '#FFC145', '--tertiary': '#F78C6B', '--info': '#118AB2', '--alert': '#EF476F',
  '--destructive': '#C1234B',
};

/** Text on the fills. Allowed as a text color only, so a stray white or Midnight background in dark mode fails. */
const ON_FILL = ['#073B4C', '#FFFFFF'];

/** The brand token colors in each mode, as the spec's tables give them. Fills keep their light values in dark mode. */
export const TOKENS = {
  light: {
    ...FILLS,
    '--bg': '#F0F4F5', '--surface': '#FFFFFF', '--surface-raised': '#FFFFFF', '--surface-sunken': '#E6EDEF', '--ink': '#073B4C',
    '--ink-muted': '#4F6874', '--divider': '#DCE5E8', '--primary-hover': '#05C493', '--primary-ink': '#057A5A',
    '--secondary-ink': '#8A5A00', '--tertiary-ink': '#B4472A', '--info-ink': '#0B6E8F', '--alert-ink': '#C1234B',
    '--inverse': '#073B4C', '--on-inverse': '#FFFFFF',
  },
  dark: {
    ...FILLS,
    '--bg': '#04232E', '--surface': '#000000', '--surface-raised': '#0A2631', '--surface-sunken': '#10303B', '--ink': '#CDD8DB',
    '--ink-muted': '#8FA6AE', '--divider': '#1C3C48', '--primary-hover': '#2EE0B0', '--primary-ink': '#2EE0B0',
    '--secondary-ink': '#FFC145', '--tertiary-ink': '#F99A7C', '--info-ink': '#4DB6DA', '--alert-ink': '#FF7896',
    '--inverse': '#0A2631', '--on-inverse': '#CDD8DB',
  },
};

const SCRIM = { light: 'rgba(7, 59, 76, 0.4)', dark: 'rgba(0, 0, 0, 0.6)' };

export type Mode = keyof typeof TOKENS;

export function audit(page: Page, mode: Mode = 'light'): Promise<Report> {
  return page.evaluate(({ tokens, scrim, ON_FILL }) => {
    const rgb = (hex: string) => `rgb(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)})`;
    const solid = new Set(Object.values(tokens).map(rgb));
    // The 18% tints, and the dialog scrim
    const tints = new Set(Object.values(tokens).map((h) => rgb(h).replace('rgb', 'rgba').replace(')', ', 0.18)')));
    tints.add(scrim);
    const onFill = new Set(ON_FILL.map(rgb));
    const okColor = (c: string) => c === 'rgba(0, 0, 0, 0)' || c === 'transparent' || c === 'none' || c.startsWith('url(') || solid.has(c) || tints.has(c);
    const SIZES = new Set(['12px', '13px', '14px', '16px', '20px', '28px', '32px']);
    const RADII = new Set(['0px', '8px', '12px', '16px', '999px']);
    const FONTS = ['Instrument Sans', 'Instrument Serif', 'JetBrains Mono'];
    const label = (el: Element) => `${el.tagName.toLowerCase()}.${(el.getAttribute('class') || '').split(' ').join('.')} "${(el.textContent || '').trim().slice(0, 30)}"`;
    const report: any = { fonts: [], sizes: [], colors: [], radii: [], uppercase: [], gradients: [], panelBorders: [], forbiddenText: [], moneyWithoutCurrency: [], figuresNotMono: [] };
    const add = (key: string, value: string) => { if (!report[key].includes(value) && report[key].length < 20) report[key].push(value); };

    for (const el of Array.from(document.querySelectorAll('body *'))) {
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden') continue;
      const box = el.getBoundingClientRect();
      if (box.width === 0 && box.height === 0) continue;
      if (el.closest('.sr-only, script, style')) continue;
      const svg = el.closest('svg');
      const hasText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent!.trim());
      if (hasText) {
        const family = s.fontFamily.split(',')[0].replace(/"/g, '').trim();
        if (!FONTS.includes(family)) add('fonts', `${family}: ${label(el)}`);
        if (!SIZES.has(s.fontSize)) add('sizes', `${s.fontSize}: ${label(el)}`);
        if (!okColor(s.color) && !onFill.has(s.color)) add('colors', `text ${s.color}: ${label(el)}`);
        if (s.textTransform === 'uppercase') add('uppercase', label(el));
      }
      if (!svg) {
        if (!okColor(s.backgroundColor)) add('colors', `background ${s.backgroundColor}: ${label(el)}`);
        for (const r of [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomLeftRadius, s.borderBottomRightRadius]) {
          if (!RADII.has(r) && !(el instanceof HTMLInputElement && ['checkbox', 'radio'].includes(el.type))) add('radii', `${r}: ${label(el)}`);
        }
        if (s.backgroundImage.includes('gradient')) add('gradients', label(el));
      } else if (!['svg', 'stop', 'g', 'defs', 'linearGradient'].includes(el.tagName)) {
        // Lucide icons draw with currentColor; charts use tokens. The area fill's gradient is the one allowed.
        const drawn = [el.getAttribute('fill') !== null || el.tagName === 'text' ? s.fill : 'none', el.getAttribute('stroke') !== null ? s.stroke : 'none'];
        for (const value of drawn) {
          if (!okColor(value) && value !== 'currentcolor' && value !== s.color) add('colors', `svg ${value}: ${label(el)}`);
        }
      }
    }
    for (const panel of Array.from(document.querySelectorAll('.panel, .column, .card'))) {
      const s = getComputedStyle(panel);
      if (['Top', 'Right', 'Bottom', 'Left'].some((side) => (s as any)[`border${side}Width`] !== '0px')) add('panelBorders', label(panel));
    }
    const text = document.body.innerText;
    for (const [pattern, name] of [[/→/, 'arrow'], [/ · /, 'middle dot'], [/\p{Extended_Pictographic}/u, 'emoji'], [/ — /, 'dash label']] as const) {
      if (pattern.test(text)) add('forbiddenText', name);
    }
    // Money: a number with thousands separators or a k/M suffix must carry its $.
    for (const m of text.matchAll(/(^|[^$\d.,-])(\d{1,3}(,\d{3})+|\d+(\.\d)?[kM])\b/g)) add('moneyWithoutCurrency', m[0].trim());
    for (const el of Array.from(document.querySelectorAll('.num, td.numeric, [data-testid]'))) {
      if (!el.closest('svg') && !getComputedStyle(el).fontFamily.includes('JetBrains Mono')) add('figuresNotMono', label(el));
    }
    const primaries = Array.from(document.querySelectorAll('.btn-primary')).filter((b) => !b.closest('[role=dialog]'));
    report.primaryButtons = { count: primaries.length, inHeader: primaries.filter((b) => b.closest('.page-header')).length };
    report.panelGaps = Array.from(document.querySelectorAll('.grid-12, .stack')).map((g) => getComputedStyle(g).gap).filter((g) => g !== '24px');
    report.pagePadding = getComputedStyle(document.querySelector('.main')!).padding;
    return report;
  }, { tokens: TOKENS[mode], scrim: SCRIM[mode], ON_FILL });
}
