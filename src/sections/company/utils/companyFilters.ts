import { OptionsStructure } from "sections/shared/interfaces/interfaces";

export const companyPlanFilterOptions: OptionsStructure[] = [
  { id: 1, name: "Básico", value: "Básico" },
  { id: 2, name: "Estándar", value: "Estándar" },
  { id: 3, name: "Premium", value: "Premium" },
  { id: 4, name: "Pendiente", value: "Pendiente" },
];

export const companyStatusFilterOptions: OptionsStructure[] = [
  { id: 1, name: "Activo", value: "Activo" },
  { id: 2, name: "Pausa", value: "Pausa" },
  { id: 3, name: "Inactivo", value: "Inactivo" },
  { id: 4, name: "Pendiente", value: "Pendiente" },
];

export const isCompanyPlanFilter = (value: string): boolean =>
  companyPlanFilterOptions.some((option) => option.value === value);

export const isCompanyStatusFilter = (value: string): boolean =>
  companyStatusFilterOptions.some((option) => option.value === value);
