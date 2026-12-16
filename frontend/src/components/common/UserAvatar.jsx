import { UserRound } from "lucide-react";

const apiOrigin = new URL(
  import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  window.location.origin
).origin;

function UserAvatar({ user, size = "md" }) {
  const dimensions = size === "lg" ? "h-20 w-20" : size === "sm" ? "h-9 w-9" : "h-12 w-12";

  return (
    <div className={`${dimensions} grid shrink-0 place-items-center overflow-hidden rounded-full bg-indigo-100 text-indigo-700`}>
      {user?.avatarUrl ? (
        <img src={`${apiOrigin}${user.avatarUrl}`} alt={`${user.name}'s profile`} className="h-full w-full object-cover" />
      ) : (
        <UserRound size={size === "lg" ? 30 : 20} />
      )}
    </div>
  );
}

export default UserAvatar;
