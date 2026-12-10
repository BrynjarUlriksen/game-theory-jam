"use client";

/** Submit button that asks for confirmation before a destructive action. */
export function DangerButton({ label, confirm }: { label: string; confirm: string }) {
  return (
    <button
      className="btn btn-sm border-2 border-korall text-korall hover:bg-korall hover:text-white"
      formNoValidate
      onClick={(e) => {
        if (!window.confirm(confirm)) e.preventDefault();
      }}
    >
      {label}
    </button>
  );
}
