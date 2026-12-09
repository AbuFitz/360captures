'use client';
export function AutoSubmitCheck({ done, title }: { done: boolean; title: string }) {
  return <label className="check"><input type="checkbox" name="done" defaultChecked={done} onChange={(e) => e.currentTarget.form?.requestSubmit()} />{title}</label>;
}
