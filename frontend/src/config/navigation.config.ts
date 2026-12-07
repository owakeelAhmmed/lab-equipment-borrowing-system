export type UserRole = "STUDENT" | "STAFF" | "ADMIN";

export interface NavItem {
  title: string;
  href: string;
  icon: string;
}

export const studentNavigation: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: "solar:widget-2-linear" },
  {
    title: "Equipment Catalog",
    href: "/dashboard/equipment",
    icon: "solar:test-tube-linear",
  },
  {
    title: "My Requests",
    href: "/dashboard/requests",
    icon: "solar:clipboard-list-linear",
  },
  {
    title: "Borrowing History",
    href: "/dashboard/history",
    icon: "solar:history-linear",
  },
];

export const staffNavigation: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: "solar:widget-2-linear" },
  {
    title: "Equipment",
    href: "/dashboard/equipment",
    icon: "solar:test-tube-linear",
  },
  {
    title: "Borrow Requests",
    href: "/dashboard/requests",
    icon: "solar:clipboard-check-linear",
  },
  {
    title: "Issuing",
    href: "/dashboard/issuing",
    icon: "solar:box-linear",
  },
  {
    title: "Returns & Overdue",
    href: "/dashboard/returns",
    icon: "solar:restart-linear",
  },
  {
    title: "History",
    href: "/dashboard/history",
    icon: "solar:history-linear",
  },
];

export const adminNavigation: NavItem[] = [
  ...staffNavigation,
  {
    title: "Users & Roles",
    href: "/dashboard/users",
    icon: "solar:users-group-rounded-linear",
  },
];

export function getNavigationForRole(role: UserRole): NavItem[] {
  switch (role) {
    case "ADMIN":
      return adminNavigation;
    case "STAFF":
      return staffNavigation;
    case "STUDENT":
    default:
      return studentNavigation;
  }
}
