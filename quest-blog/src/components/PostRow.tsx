import PixelCover from "@/components/PixelCover";
import { formatDate, formatMinutes } from "@/lib/i18n";
import type { PixelArt } from "@/lib/pixel-art";
import { LANG_TAGS, type Lang } from "@/lib/post-format";

/** What a post or a night side entry looks like in a list. */
export default function PostRow({
  lang,
  title,
  summary,
  date,
  readingMinutes,
  isDraft = false,
  art,
}: {
  lang: Lang;
  title: string;
  summary?: string;
  date: string;
  readingMinutes: number;
  isDraft?: boolean;
  art: PixelArt;
}) {
  return (
    <>
      <div className="meta">
        <p>
          <time dateTime={date}>{formatDate(date)}</time>
        </p>
        <p>{formatMinutes(readingMinutes)}</p>
        {isDraft && <p className="draft">Draft</p>}
      </div>
      <div lang={LANG_TAGS[lang]}>
        <h3>{title}</h3>
        {summary && <p className="second">{summary}</p>}
      </div>
      <PixelCover art={art} />
    </>
  );
}
