import React, { useState } from "react";
import { Globe, FileText, FileSpreadsheet } from "lucide-react";
import { extractLeadSourceInfo } from "../lib/leadSource";

/**
 * Visual Logo Component placed right after lead name
 */
export default function LeadSourceLogo({
  lead,
  size = "sm",
  clickable = true,
  className = "",
}) {
  const [imgError, setImgError] = useState(false);
  const info = extractLeadSourceInfo(lead);

  // If no identifiable source or default generic manual, don't show or show subtle badge
  if (!lead || info.type === "unknown") return null;

  const isSmall = size === "sm";
  const iconSizeClass = isSmall ? "w-4 h-4" : "w-5 h-5";
  const badgePadding = isSmall ? "p-0.5" : "p-1";

  // Visual icon renderer
  const renderIcon = () => {
    switch (info.type) {
      case "google-maps":
        return (
          <svg
            viewBox="0 0 24 24"
            className={`${iconSizeClass} shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.15)]`}
            fill="none"
          >
            <path
              d="M12 2C7.58 2 4 5.58 4 10c0 5.25 8 12 8 12s8-6.75 8-12c0-4.42-3.58-8-8-8z"
              fill="#EA4335"
            />
            <circle cx="12" cy="10" r="3.2" fill="#FFFFFF" />
            <circle cx="12" cy="10" r="2.2" fill="#4285F4" />
          </svg>
        );

      case "google":
        return (
          <svg viewBox="0 0 24 24" className={`${iconSizeClass} shrink-0`} fill="none">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              fill="#EA4335"
            />
          </svg>
        );

      case "bbb":
        return (
          <span
            className={`${iconSizeClass} shrink-0 inline-flex items-center justify-center bg-[#005a9c] text-white font-extrabold text-[8px] tracking-tighter rounded-[3px] shadow-2xs select-none`}
            title="Better Business Bureau"
          >
            BBB
          </span>
        );

      case "linkedin":
        return (
          <svg viewBox="0 0 24 24" className={`${iconSizeClass} shrink-0`} fill="#0A66C2">
            <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
          </svg>
        );

      case "facebook":
        return (
          <svg viewBox="0 0 24 24" className={`${iconSizeClass} shrink-0`} fill="#1877F2">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
        );

      case "instagram":
        return (
          <svg viewBox="0 0 24 24" className={`${iconSizeClass} shrink-0`}>
            <defs>
              <radialGradient id="ig-grad" r="150%" cx="30%" cy="107%">
                <stop stopColor="#fdf497" offset="0%" />
                <stop stopColor="#fdf497" offset="5%" />
                <stop stopColor="#fd5949" offset="45%" />
                <stop stopColor="#d6249f" offset="60%" />
                <stop stopColor="#285AEB" offset="90%" />
              </radialGradient>
            </defs>
            <rect width="24" height="24" rx="6" fill="url(#ig-grad)" />
            <path
              fill="#FFFFFF"
              d="M12 7.03c-2.74 0-4.97 2.23-4.97 4.97s2.23 4.97 4.97 4.97 4.97-2.23 4.97-4.97c0-2.74-2.23-4.97-4.97-4.97zm0 8.19a3.22 3.22 0 1 1 0-6.44 3.22 3.22 0 0 1 0 6.44zm6.33-8.37a1.16 1.16 0 1 1-2.32 0 1.16 1.16 0 0 1 2.32 0z"
            />
          </svg>
        );

      case "yelp":
        return (
          <span
            className={`${iconSizeClass} shrink-0 inline-flex items-center justify-center bg-[#d32323] text-white font-black text-[9px] rounded-full shadow-2xs select-none`}
            title="Yelp"
          >
            Y
          </span>
        );

      case "justdial":
        return (
          <span
            className={`${iconSizeClass} shrink-0 inline-flex items-center justify-center bg-[#f97316] text-white font-extrabold text-[8px] rounded-[3px] shadow-2xs select-none`}
            title="JustDial"
          >
            JD
          </span>
        );

      case "twitter":
        return (
          <span
            className={`${iconSizeClass} shrink-0 inline-flex items-center justify-center bg-black text-white font-bold text-[9px] rounded-full select-none`}
            title="X (Twitter)"
          >
            𝕏
          </span>
        );

      case "paragraph":
        return (
          <span
            className={`${iconSizeClass} shrink-0 inline-flex items-center justify-center bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 rounded-full select-none`}
            title={info.tooltip}
          >
            <FileText size={isSmall ? 10 : 12} />
          </span>
        );

      case "csv":
        return (
          <span
            className={`${iconSizeClass} shrink-0 inline-flex items-center justify-center bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 rounded-full select-none`}
            title={info.tooltip}
          >
            <FileSpreadsheet size={isSmall ? 10 : 12} />
          </span>
        );

      case "website":
      default:
        if (info.domain && !imgError) {
          return (
            <img
              src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(
                info.domain
              )}&sz=32`}
              alt={info.domain}
              className={`${iconSizeClass} rounded-full object-contain shrink-0 bg-white/80 dark:bg-slate-800 p-px border border-slate-200/80 dark:border-slate-700 shadow-2xs`}
              onError={() => setImgError(true)}
              loading="lazy"
            />
          );
        }
        return (
          <span
            className={`${iconSizeClass} shrink-0 inline-flex items-center justify-center bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 rounded-full`}
            title={info.tooltip}
          >
            <Globe size={isSmall ? 10 : 12} />
          </span>
        );
    }
  };

  const hasLink = Boolean(info.url && clickable && /^https?:\/\//i.test(info.url));

  const content = (
    <span
      className={`inline-flex items-center justify-center ${badgePadding} rounded-full transition-transform duration-150 hover:scale-110 shrink-0 ${
        hasLink ? "cursor-pointer" : "cursor-default"
      } ${className}`}
      title={info.tooltip}
      aria-label={info.tooltip}
    >
      {renderIcon()}
    </span>
  );

  if (hasLink) {
    return (
      <a
        href={info.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className="inline-flex items-center no-underline align-middle shrink-0 ml-1.5 focus:outline-none"
        title={info.tooltip}
      >
        {content}
      </a>
    );
  }

  return (
    <span className="inline-flex items-center align-middle shrink-0 ml-1.5">
      {content}
    </span>
  );
}
