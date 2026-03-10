import { useLanguage } from '@/context/language-context';
import { Globe } from 'lucide-react';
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

  const currentLang = languages.find(l => l.code === language) || languages[0];

  return (
    <div className="fixed bottom-6 left-6 z-[9999]" dir="ltr">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className="flex items-center gap-2 px-4 py-3 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 hover:shadow-primary/50 hover:scale-105 transition-all duration-200 min-w-[56px] min-h-[56px] font-bold text-sm"
            data-testid="button-floating-language-switcher"
          >
            <Globe className="h-5 w-5 shrink-0" />
            <span className="uppercase">{currentLang.code}</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="top" className="mb-2 min-w-[160px]">
          {languages.map((lang) => (
            <DropdownMenuItem
              key={lang.code}
              onClick={() => setLanguage(lang.code)}
              className={`text-sm py-2.5 ${language === lang.code ? 'bg-primary/10 font-semibold' : ''}`}
              data-testid={`floating-menu-item-lang-${lang.code}`}
            >
              <span className="uppercase font-mono text-xs text-muted-foreground w-6">{lang.code}</span>
              <span className="ml-2">{lang.name}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
