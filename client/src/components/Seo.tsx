import { useEffect } from "react";

export default function Seo({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  useEffect(() => {
    document.title = title;
    const meta =
      document.querySelector<HTMLMetaElement>('meta[name="description"]') ??
      (() => {
        const el = document.createElement("meta");
        el.name = "description";
        document.head.appendChild(el);
        return el;
      })();

    meta.content = description ?? "";
  }, [title, description]);

  return null;
}
