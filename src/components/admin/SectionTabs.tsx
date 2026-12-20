'use client';
import { useState, type ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

/**
 * Tabs for sections of ONE form. Every panel stays mounted (hidden when inactive) so all
 * fields still post. If the browser blocks submit because a field in a hidden tab is
 * invalid, that tab opens and the browser message is shown on the field.
 */
export function SectionTabs({ sections }: { sections: { id: string; label: string; content: ReactNode }[] }) {
  const [tab, setTab] = useState(sections[0]?.id ?? '');
  return (
    <Tabs
      value={tab}
      onValueChange={setTab}
      className="gap-4"
      onInvalidCapture={(e) => {
        const el = e.target as HTMLElement;
        const panel = el.closest<HTMLElement>('[data-section]')?.dataset.section;
        if (panel && panel !== tab) {
          setTab(panel);
          setTimeout(() => { (el as HTMLInputElement).reportValidity?.(); el.focus(); }, 0);
        }
      }}
    >
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <TabsList className="h-10">
          {sections.map((s) => <TabsTrigger key={s.id} value={s.id} className="px-3">{s.label}</TabsTrigger>)}
        </TabsList>
      </div>
      {sections.map((s) => (
        <TabsContent key={s.id} value={s.id} forceMount data-section={s.id} className="data-[state=inactive]:hidden">
          {s.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
