import { useState } from 'react';
import { Accessibility } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useLanguage } from '@/contexts/LanguageContext';
import { AccessibilityPanel } from './AccessibilityPanel';

export function AccessibilityToggle() {
  const [open, setOpen] = useState(false);
  const { t } = useLanguage();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button className="flex items-center gap-1 rounded-lg p-2 hover:bg-muted" aria-label={t('access.title')}>
          <Accessibility aria-hidden="true" className="h-5 w-5" />
          <span className="hidden xl:inline">{t('access.title')}</span>
        </button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md" aria-describedby={undefined}>
        <SheetTitle className="mb-6">{t('access.title')}</SheetTitle>
        <AccessibilityPanel onClose={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
