import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../config/routes";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Settings, User } from "lucide-react";

export default function ProfileDropdown({ onLogout, onNavigate }) {
  const { user } = useAuth();
  const name = `${user?.firstName || ""} ${user?.lastName || ""}`.trim() || "User";
  const image = user?.profileImage || "";
  const photo = image && !image.startsWith("data:") && !/^https?:\/\//.test(image) ? `${(import.meta.env.VITE_API_URL || "http://localhost:3000/api").replace(/\/api\/?$/, "")}/${image.replace(/^\//, "")}` : image;
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);


  // Automatically close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        className="min-w-[188px] max-[900px]:min-w-0 py-1.5 px-2 gap-[11px] flex items-center border border-transparent rounded-[10px] bg-transparent text-[#111d40] dark:text-[#e8f1ff] text-left cursor-pointer transition-colors duration-200 hover:border-[#e5ebf4] dark:hover:border-[#2c4b69] hover:bg-[#f8faff] dark:hover:bg-[#122a40] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <div className="w-11 h-11 shrink-0 grid place-items-center overflow-hidden rounded-full text-white bg-gradient-to-br from-[#aab6ca] to-[#657590] shadow-[0_4px_10px_rgba(57,77,113,0.2)] text-sm font-bold select-none">
          {photo ? (
            <img src={photo} alt="" className="w-full h-full object-cover" />
          ) : name
            .split(" ")
            .filter(Boolean)
            .map((part) => part[0])
            .slice(0, 2)
            .join("")
            .toUpperCase()}
        </div>

        <div className="flex flex-1 flex-col justify-center max-[900px]:hidden">
          <div className="flex items-center gap-2">
            <strong className="text-[#10204a] dark:text-[#f2f7ff] text-sm font-bold leading-[1.2]">
              {name}
            </strong>
            <ChevronDown
              size={16}
              className={`text-[#314668] dark:text-[#f2f7ff] transition-transform duration-200 ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </div>

          <small className="mt-[3px] text-[#df8909] text-xs leading-none">
            Account
          </small>
        </div>
      </button>

      {isOpen && (
        <div
          className="w-[210px] p-2 absolute top-[calc(100%+12px)] right-0 z-[100] border border-[#e5ebf4] dark:border-[#29455f] rounded-[10px] bg-white dark:bg-[#10263a] shadow-[0_12px_30px_rgba(24,44,82,0.14)] dark:shadow-[0_12px_30px_rgba(0,0,0,0.35)] flex flex-col"
          role="menu"
        >
          <button
            type="button"
            className="w-full py-[11px] px-3 gap-2.5 flex items-center border-0 rounded-[7px] text-[#20345d] dark:text-[#e1ebfa] bg-transparent text-[13px] text-left cursor-pointer transition-colors hover:bg-[#f4f7fc] dark:hover:bg-[#193650] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              onNavigate?.(ROUTES.profile);
            }}
          >
            <User size={17} /> My Profile
          </button>

          <button
            type="button"
            className="w-full py-[11px] px-3 gap-2.5 flex items-center border-0 rounded-[7px] text-[#20345d] dark:text-[#e1ebfa] bg-transparent text-[13px] text-left cursor-pointer transition-colors hover:bg-[#f4f7fc] dark:hover:bg-[#193650] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              onNavigate?.(ROUTES.integrations);
            }}
          >
            <Settings size={17} /> Integrations
          </button>

          <div className="h-px my-[7px] bg-[#e9eef6] dark:bg-[#29455f]" />

          <button
            type="button"
            className="w-full py-[11px] px-3 gap-2.5 flex items-center border-0 rounded-[7px] text-[#df3030] bg-transparent text-[13px] text-left cursor-pointer transition-colors hover:bg-[#fff2f2] dark:hover:bg-[#df3030]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              onLogout?.();
            }}
          >
            <LogOut size={17} /> Logout
          </button>
        </div>
      )}
    </div>
  );
}
