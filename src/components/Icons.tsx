import React from "react";

export type IconName = "dashboard" | "list" | "approvals" | "reports" | "admin";

const paths: Record<IconName, React.ReactNode> = {
  dashboard: (
    <>
      <rect x={3} y={3} width={7} height={8} rx={1.5} />
      <rect x={14} y={3} width={7} height={5} rx={1.5} />
      <rect x={14} y={11} width={7} height={10} rx={1.5} />
      <rect x={3} y={14} width={7} height={7} rx={1.5} />
    </>
  ),
  list: (
    <>
      <line x1={8} y1={6} x2={21} y2={6} />
      <line x1={8} y1={12} x2={21} y2={12} />
      <line x1={8} y1={18} x2={21} y2={18} />
      <circle cx={4} cy={6} r={1.3} fill="currentColor" stroke="none" />
      <circle cx={4} cy={12} r={1.3} fill="currentColor" stroke="none" />
      <circle cx={4} cy={18} r={1.3} fill="currentColor" stroke="none" />
    </>
  ),
  approvals: (
    <>
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </>
  ),
  reports: (
    <>
      <line x1={3} y1={21} x2={21} y2={21} />
      <rect x={5} y={11} width={4} height={8} rx={1} />
      <rect x={11} y={6} width={4} height={13} rx={1} />
      <rect x={17} y={14} width={4} height={5} rx={1} />
    </>
  ),
  admin: (
    <>
      <circle cx={12} cy={8} r={4} />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
};

export function Icon({
  name,
  color = "#6A6F77",
  size = 19,
}: {
  name: IconName;
  color?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
