import Link from "next/link";

import { langLabels, langNames } from "@/lib/i18n";
import { LANGS, LANG_TAGS, type Lang } from "@/lib/post-format";

type LanguageSwitchProps = {
  /** The language being shown. */
  current: Lang;
  /** Where each language lives; leave one out when it has no version. */
  hrefs?: Partial<Record<Lang, string>>;
  /** Switch in place instead of navigating. */
  onSelect?: (lang: Lang) => void;
};

export default function LanguageSwitch({
  current,
  hrefs,
  onSelect,
}: LanguageSwitchProps) {
  return (
    <div className="lang-switch" role="group" aria-label="Article language">
      {LANGS.map((lang) => {
        const label = langLabels[lang];
        const tag = LANG_TAGS[lang];
        if (lang === current) {
          return (
            <span key={lang} lang={tag} aria-current="true">
              {label}
            </span>
          );
        }
        if (onSelect) {
          return (
            <button
              key={lang}
              type="button"
              lang={tag}
              onClick={() => onSelect(lang)}
            >
              {label}
            </button>
          );
        }
        const href = hrefs?.[lang];
        return href ? (
          <Link key={lang} href={href} hrefLang={tag} lang={tag}>
            {label}
          </Link>
        ) : (
          <span
            key={lang}
            lang={tag}
            title={`Not available in ${langNames[lang]} yet`}
            aria-disabled="true"
          >
            {label}
          </span>
        );
      })}
    </div>
  );
}
