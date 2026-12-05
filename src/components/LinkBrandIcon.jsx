import { useState } from "react";
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaWhatsapp, FaYoutube, FaXTwitter, FaTiktok, FaPinterestP, FaAmazon, FaShopify, FaEtsy } from "react-icons/fa6";
import { Link2 } from "lucide-react";
import { SiDiscord, SiFigma, SiGithub, SiGitlab, SiNotion, SiTelegram } from "react-icons/si";

const brands = { "instagram.com": FaInstagram, "facebook.com": FaFacebookF, "linkedin.com": FaLinkedinIn, "wa.me": FaWhatsapp, "whatsapp.com": FaWhatsapp, "youtube.com": FaYoutube, "youtu.be": FaYoutube, "twitter.com": FaXTwitter, "x.com": FaXTwitter, "tiktok.com": FaTiktok, "pinterest.com": FaPinterestP, "amazon.com": FaAmazon, "amazon.in": FaAmazon, "shopify.com": FaShopify, "etsy.com": FaEtsy, "github.com": SiGithub, "gitlab.com": SiGitlab, "notion.so": SiNotion, "notion.site": SiNotion, "discord.com": SiDiscord, "discord.gg": SiDiscord, "figma.com": SiFigma, "telegram.org": SiTelegram, "t.me": SiTelegram };

function SiteIcon({ origin, size, Fallback }) {
  const [attempt, setAttempt] = useState(0);
  const paths = ["/favicon.ico", "/apple-touch-icon.png"];
  return attempt < paths.length ? (
    <img src={`${origin}${paths[attempt]}`} alt="" referrerPolicy="no-referrer"
      width={size} height={size} style={{ objectFit: "contain", flexShrink: 0 }}
      onError={() => setAttempt((value) => value + 1)} />
  ) : <Fallback size={size} />;
}

export default function LinkBrandIcon({ url, fallback: Fallback = Link2, preferSite = true, size = 24 }) {
  let parsed;
  try { parsed = new URL(url); } catch { return <Fallback size={size} />; }
  if (!["https:", "http:"].includes(parsed.protocol)) return <Fallback size={size} />;
  const Brand = Object.entries(brands).find(([host]) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`))?.[1];
  if (Brand) return <Brand size={size} />;
  if (!preferSite) return <Fallback size={size} />;
  return <SiteIcon key={parsed.origin} origin={parsed.origin} size={size} Fallback={Fallback} />;
}
