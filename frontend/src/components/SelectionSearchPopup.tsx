import { useEffect, useState } from "react";

interface Props {
  searchUrl: string | null;
}

export function SelectionSearchPopup({ searchUrl }: Props) {
  const [popup, setPopup] = useState<{ x: number; y: number; text: string } | null>(null);

  useEffect(() => {
    function handleMouseUp() {
      const selection = window.getSelection();
      const text = selection?.toString().trim() ?? "";
      if (!text || !selection || selection.rangeCount === 0) {
        setPopup(null);
        return;
      }
      const rect = selection.getRangeAt(0).getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        setPopup(null);
        return;
      }
      setPopup({ x: rect.left + rect.width / 2, y: rect.top - 8, text });
    }
    function handleScroll() {
      setPopup(null);
    }
    document.addEventListener("mouseup", handleMouseUp);
    document.addEventListener("scroll", handleScroll, true);
    return () => {
      document.removeEventListener("mouseup", handleMouseUp);
      document.removeEventListener("scroll", handleScroll, true);
    };
  }, []);

  if (!popup || !searchUrl) return null;

  const handleClick = () => {
    const resolved = searchUrl.replace(/\{q\}/gi, encodeURIComponent(popup.text));
    window.open(resolved, "_blank", "noopener,noreferrer");
    setPopup(null);
    window.getSelection()?.removeAllRanges();
  };

  return (
    <button className="selection-popup" style={{ left: popup.x, top: popup.y }} onClick={handleClick}>
      🔍 検索
    </button>
  );
}
