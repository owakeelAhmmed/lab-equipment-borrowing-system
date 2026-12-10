export type EquipmentStatus = "AVAILABLE" | "MAINTENANCE" | "RETIRED";

export interface EquipmentCategory {
  id: string;
  name: string;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
  _count?: {
    equipment: number;
  };
}

export interface EquipmentItem {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  categoryId: string;
  category: {
    id: string;
    name: string;
  };
  totalQuantity: number;
  availableQuantity: number;
  status: EquipmentStatus;
  location?: string | null;
  imageUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    borrowRequests: number;
  };
}

export interface EquipmentListParams {
  search?: string;
  categoryId?: string;
  status?: EquipmentStatus;
  availableOnly?: boolean;
  page?: number;
  limit?: number;
  sortBy?: "name" | "code" | "createdAt" | "availableQuantity" | "totalQuantity";
  sortOrder?: "asc" | "desc";
}
