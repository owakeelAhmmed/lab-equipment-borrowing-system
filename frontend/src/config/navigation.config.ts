export type UserRole = "STUDENT" | "STAFF" | "ADMIN";

export interface NavItem {
  title: string;
  href: string;
  icon: string;
}

export const studentNavigation: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: "withicons-suite:layout-dashboard" },
  {
    title: "Equipment Catalog",
    href: "/dashboard/equipment",
    icon: "withicons-suite:test-tube",
  },
  {
    title: "My Requests",
    href: "/dashboard/requests",
    icon: "withicons-suite:clipboard-list",
  },
  {
    title: "Borrowing History",
    href: "/dashboard/history",
    icon: "withicons-suite:history",
  },
];

export const staffNavigation: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: "withicons-suite:layout-dashboard" },
  {
    title: "Equipment",
    href: "/dashboard/equipment",
    icon: "withicons-suite:test-tube",
  },
  {
    title: "Borrow Requests",
    href: "/dashboard/borrowings",
    icon: "withicons-suite:clipboard-check",
  },
  {
    title: "Issuing",
    href: "/dashboard/issuances",
    icon: "withicons-suite:package",
  },
  {
    title: "Returns & Overdue",
    href: "/dashboard/returns",
    icon: "withicons-suite:rotate-ccw",
  },
  {
    title: "History",
    href: "/dashboard/history",
    icon: "withicons-suite:history",
  },
];

export const adminNavigation: NavItem[] = [
  ...staffNavigation,
  {
    title: "Categories",
    href: "/dashboard/categories",
    icon: "withicons-suite:folder",
  },
  {
    title: "Users & Roles",
    href: "/dashboard/users",
    icon: "withicons-suite:users-round",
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
