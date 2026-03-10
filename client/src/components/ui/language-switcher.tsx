import { useState } from 'react';
import { useLanguage } from '@/context/language-context';
import { Globe, ChevronDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';

export function LanguageSwitcher() {
  const { language, setLanguage, languages } = useLanguage();

  const currentLang = languages.find(l => l.code === language) || languages[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 border-primary/30 bg-primary/5 hover:bg-primary/10 hover:border-primary/50 text-foreground" data-testid="button-language-switcher">
          <Globe className="h-4 w-4 text-primary" />
          <span className="text-xs font-semibold uppercase">{currentLang.code}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {languages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => setLanguage(lang.code)}
            className={language === lang.code ? 'bg-primary/10' : ''}
            data-testid={`menu-item-lang-${lang.code}`}
          >
            {lang.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function FloatingLanguageSwitcher() {
  const { language, setLanguage, languages } = useLanguage();
  const [open, setOpen] = useState(false);

  const currentLang = languages.find(l => l.code === language) || languages[0];

  return (
    <div className="fixed top-[81px] left-0 right-0 z-[9999]" dir="ltr">
      <div className="bg-background/95 backdrop-blur-md border-b border-primary/20">
        <div className="container mx-auto px-4">
          <button
            onClick={() => setOpen(!open)}
            className="w-full flex items-center justify-between py-2.5 text-sm"
            data-testid="button-floating-language-switcher"
          >
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-primary" />
              <span className="text-primary font-semibold">{currentLang.name}</span>
              <span className="text-muted-foreground text-xs uppercase">({currentLang.code})</span>
            </div>
            <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>

          {open && (
            <div className="grid grid-cols-3 gap-1 pb-3">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => {
                    setLanguage(lang.code);
                    setOpen(false);
                  }}
                  className={`py-2.5 px-3 rounded-lg text-sm font-medium transition-colors text-center ${
                    language === lang.code
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted/20 text-muted-foreground hover:bg-primary/10 hover:text-primary'
                  }`}
                  data-testid={`floating-menu-item-lang-${lang.code}`}
                >
                  {lang.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
