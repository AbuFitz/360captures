'use client';
import { useLayoutEffect } from 'react';
import { usePathname } from 'next/navigation';

/** Phones show each table row as a labelled card (see .tbl rules in admin.css). Copies header text onto cells as data-label. */
export function ResponsiveTables() {
  const path = usePathname();
  useLayoutEffect(() => {
    document.querySelectorAll<HTMLTableElement>('.pt table.tbl').forEach((t) => {
      const heads = [...t.querySelectorAll('thead th')].map((h) => h.textContent?.trim() ?? '');
      t.querySelectorAll('tbody tr').forEach((tr) => [...tr.children].forEach((td, i) => { if (heads[i]) td.setAttribute('data-label', heads[i]); }));
    });
  }, [path]);
  return null;
}
