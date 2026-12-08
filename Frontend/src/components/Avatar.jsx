export default function Avatar({ username }) {
    const initial = username?.trim().charAt(0).toUpperCase() || "?";
  
    return (
      <span
        aria-hidden="true"
        className="grid w-8 h-8 text-xs font-bold text-white rounded-full shrink-0 place-items-center bg-violet-700"
      >
        {initial}
      </span>
    );
  }