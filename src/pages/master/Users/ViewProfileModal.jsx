import {
  Building2,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { createPortal } from "react-dom";

const photoUrl = (path) => {
  if (!path || path.startsWith("data:") || /^https?:\/\//.test(path))
    return path || "";
  return `${(import.meta.env.VITE_API_URL || "http://localhost:3000/api").replace(/\/api\/?$/, "")}/${path.replace(/^\//, "")}`;
};

export function ViewProfileModal({ user, onClose }) {
  if (!user) return null;
  const name =
    user.name || `${user.firstName || ""} ${user.lastName || ""}`.trim();
  return createPortal(
    <div className="profile-view-overlay" onMouseDown={onClose}>
      <section
        className="profile-view-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="profile-view-close" onClick={onClose}>
          <X />
        </button>
        <header>
          <div>
            {user.profileImage ? (
              <img
                src={photoUrl(user.profileImage)}
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            ) : (
              name.slice(0, 2).toUpperCase()
            )}
          </div>
          <span>
            <h2>{name}</h2>
            <b>{user.role}</b>
            <p>{user.active ? "Active Member" : "Inactive Member"}</p>
          </span>
        </header>
        <div className="profile-view-grid">
          <p>
            <Mail />{" "}
            <span>
              Email<strong>{user.email}</strong>
            </span>
          </p>
          <p>
            <Phone />{" "}
            <span>
              Mobile<strong>{user.phone || "Not added"}</strong>
            </span>
          </p>
          <p>
            <UserRound />{" "}
            <span>
              User Code<strong>{user.employerCode || user.code}</strong>
            </span>
          </p>
          <p>
            <Building2 />{" "}
            <span>
              Application<strong>{user.application || "Operations"}</strong>
            </span>
          </p>
        </div>
        <footer>
          <ShieldCheck /> Profile information and access details
        </footer>
      </section>
    </div>,
    document.body,
  );
}
