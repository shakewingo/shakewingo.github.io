import Link from "next/link";
import { Languages } from "lucide-react";

import { ui } from "@/lib/i18n";
import { LANGS, LANG_TAGS, type Lang } from "@/lib/post-format";

type LanguageSwitchProps = {
  /** The language being shown. */
  current: Lang;
  /** Where each language lives; leave one out when it has no version. */
  hrefs?: Partial<Record<Lang, string>>;
  /** Switch in place instead of navigating (the home page list). */
  onSelect?: (lang: Lang) => void;
};

export default function LanguageSwitch({
  current,
  hrefs,
  onSelect,
}: LanguageSwitchProps) {
  return (
    <div
      className="lang-switch"
      role="group"
      aria-label={`${ui.en.switchLabel} / ${ui.zh.switchLabel}`}
    >
      <Languages size={14} aria-hidden="true" />
      {LANGS.map((lang) => {
        const label = ui[lang].short;
        if (lang === current) {
          return (
            <span
              key={lang}
              className="lang-option active"
              lang={LANG_TAGS[lang]}
              aria-current="true"
            >
              {label}
            </span>
          );
        }
        if (onSelect) {
          return (
            <button
              key={lang}
              type="button"
              className="lang-option"
              lang={LANG_TAGS[lang]}
              onClick={() => onSelect(lang)}
            >
              {label}
            </button>
          );
        }
        const href = hrefs?.[lang];
        if (!href) {
          return (
            <span
              key={lang}
              className="lang-option unavailable"
              lang={LANG_TAGS[lang]}
              title={ui[lang].notTranslated}
              aria-disabled="true"
            >
              {label}
            </span>
          );
        }
        return (
          <Link
            key={lang}
            className="lang-option"
            href={href}
            hrefLang={LANG_TAGS[lang]}
            lang={LANG_TAGS[lang]}
          >
            {label}
          </Link>
        );
      })}
    </div>
  );
}
